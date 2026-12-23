use crate::config::ControllerProfile;
use crate::devices::xinput::XInputBackend;
use crate::devices::ControllerBackend;
use crate::processing;
use serde::{Deserialize, Serialize};
use std::sync::atomic::{AtomicBool, AtomicU32, Ordering};
use std::sync::{Arc, Mutex};
use std::thread::{self, JoinHandle};
use std::time::{Duration, Instant};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VirtualPadStatus {
    pub active: bool,
    pub source_slot: u32,
    pub error: Option<String>,
}

pub struct VirtualPadManager {
    running: Arc<AtomicBool>,
    source_slot: Arc<AtomicU32>,
    active_profile: Arc<Mutex<ControllerProfile>>,
    last_error: Arc<Mutex<Option<String>>>,
    worker: Mutex<Option<JoinHandle<()>>>,
}

impl VirtualPadManager {
    pub fn new(initial_profile: ControllerProfile) -> Self {
        Self {
            running: Arc::new(AtomicBool::new(false)),
            source_slot: Arc::new(AtomicU32::new(0)),
            active_profile: Arc::new(Mutex::new(initial_profile)),
            last_error: Arc::new(Mutex::new(None)),
            worker: Mutex::new(None),
        }
    }

    pub fn update_profile(&self, profile: ControllerProfile) {
        if let Ok(mut guard) = self.active_profile.lock() {
            *guard = profile;
        }
    }

    pub fn set_source_slot(&self, slot: u32) {
        self.source_slot.store(slot.min(3), Ordering::Relaxed);
    }

    pub fn status(&self) -> VirtualPadStatus {
        let error = self.last_error.lock().ok().and_then(|g| g.clone());
        VirtualPadStatus {
            active: self.running.load(Ordering::Relaxed),
            source_slot: self.source_slot.load(Ordering::Relaxed),
            error,
        }
    }

    pub fn start(&self, slot: u32) -> Result<VirtualPadStatus, String> {
        self.set_source_slot(slot);
        if self.running.load(Ordering::Relaxed) {
            return Ok(self.status());
        }

        // Clear previous error
        if let Ok(mut err) = self.last_error.lock() {
            *err = None;
        }

        #[cfg(windows)]
        {
            self.running.store(true, Ordering::Relaxed);
            let running = Arc::clone(&self.running);
            let source_slot = Arc::clone(&self.source_slot);
            let profile_arc = Arc::clone(&self.active_profile);
            let last_error = Arc::clone(&self.last_error);

            let handle = thread::spawn(move || {
                let backend = XInputBackend::new();
                let client = match vigem_client::Client::connect() {
                    Ok(c) => c,
                    Err(e) => {
                        if let Ok(mut err) = last_error.lock() {
                            *err = Some(format!("ViGEmBus connect failed: {e:?}"));
                        }
                        running.store(false, Ordering::Relaxed);
                        return;
                    }
                };

                let mut target = vigem_client::Xbox360Wired::new(
                    client,
                    vigem_client::TargetId::XBOX360_WIRED,
                );
                if let Err(e) = target.plugin() {
                    if let Ok(mut err) = last_error.lock() {
                        *err = Some(format!("Virtual pad plugin failed: {e:?}"));
                    }
                    running.store(false, Ordering::Relaxed);
                    return;
                }
                let _ = target.wait_ready();

                let started = Instant::now();
                let mut last_slot = source_slot.load(Ordering::Relaxed);

                while running.load(Ordering::Relaxed) {
                    let slot = source_slot.load(Ordering::Relaxed);
                    if slot != last_slot {
                        let _ = backend.set_vibration(last_slot, 0, 0);
                        last_slot = slot;
                    }

                    if let Some(snap) = backend.read_state(slot) {
                        let profile = profile_arc
                            .lock()
                            .map(|p| p.clone())
                            .unwrap_or_default();
                        let processed = processing::process_snapshot(
                            &snap.input,
                            &profile,
                            started.elapsed().as_millis(),
                        );

                        let gp = vigem_client::XGamepad {
                            buttons: vigem_client::XButtons(processed.buttons),
                            left_trigger: processed.left_trigger,
                            right_trigger: processed.right_trigger,
                            thumb_lx: processed.thumb_lx,
                            thumb_ly: processed.thumb_ly,
                            thumb_rx: processed.thumb_rx,
                            thumb_ry: processed.thumb_ry,
                        };
                        let _ = target.update(&gp);
                    }

                    thread::sleep(Duration::from_millis(8));
                }

                // Clean shutdown: reset rumble and unplug virtual controller
                let _ = backend.set_vibration(last_slot, 0, 0);
                let _ = target.unplug();
            });

            if let Ok(mut w) = self.worker.lock() {
                *w = Some(handle);
            }
            Ok(self.status())
        }

        #[cfg(not(windows))]
        {
            Err("ViGEmBus is only supported on Windows".to_string())
        }
    }

    pub fn stop(&self) -> VirtualPadStatus {
        self.running.store(false, Ordering::Relaxed);
        if let Ok(mut w) = self.worker.lock() {
            if let Some(handle) = w.take() {
                let _ = handle.join();
            }
        }
        self.status()
    }
}

impl Drop for VirtualPadManager {
    fn drop(&mut self) {
        self.running.store(false, Ordering::Relaxed);
        if let Ok(mut w) = self.worker.lock() {
            if let Some(handle) = w.take() {
                let _ = handle.join();
            }
        }
    }
}
