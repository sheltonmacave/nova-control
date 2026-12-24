use crate::devices::xinput::XInputBackend;
use crate::devices::ControllerBackend;
use std::sync::atomic::{AtomicBool, AtomicU32, Ordering};
use std::sync::Arc;
use std::thread;
use std::time::{Duration, Instant};

const DOUBLE_CLICK_MS: u64 = 550;
const HOLD_THRESHOLD_MS: u64 = 650;

pub struct CaptureWatcher {
    enabled: Arc<AtomicBool>,
    slot: Arc<AtomicU32>,
}

impl CaptureWatcher {
    pub fn new(initial_enabled: bool) -> Self {
        let enabled = Arc::new(AtomicBool::new(initial_enabled));
        let slot = Arc::new(AtomicU32::new(0));

        #[cfg(windows)]
        {
            let en = Arc::clone(&enabled);
            let sl = Arc::clone(&slot);
            thread::spawn(move || run_watcher(en, sl));
        }

        Self { enabled, slot }
    }

    pub fn set_enabled(&self, enabled: bool) {
        self.enabled.store(enabled, Ordering::Relaxed);
    }

    pub fn set_slot(&self, slot: u32) {
        self.slot.store(slot.min(3), Ordering::Relaxed);
    }
}

pub fn rumble_pattern(slot: u32, pulses: &[(u16, u64, u64)]) {
    let owned: Vec<(u16, u64, u64)> = pulses.to_vec();
    thread::spawn(move || {
        let backend = XInputBackend::new();
        for (intensity, on_ms, off_ms) in owned {
            let _ = backend.set_vibration(slot, intensity, intensity);
            thread::sleep(Duration::from_millis(on_ms));
            let _ = backend.set_vibration(slot, 0, 0);
            if off_ms > 0 {
                thread::sleep(Duration::from_millis(off_ms));
            }
        }
    });
}

#[cfg(windows)]
pub fn send_win_alt_key(vk_letter: u16) {
    use windows_sys::Win32::UI::Input::KeyboardAndMouse::{
        SendInput, INPUT, INPUT_0, INPUT_KEYBOARD, KEYBDINPUT, KEYEVENTF_KEYUP, VK_LWIN, VK_MENU,
    };

    let make_key = |vk: u16, up: bool| INPUT {
        r#type: INPUT_KEYBOARD,
        Anonymous: INPUT_0 {
            ki: KEYBDINPUT {
                wVk: vk,
                wScan: 0,
                dwFlags: if up { KEYEVENTF_KEYUP } else { 0 },
                time: 0,
                dwExtraInfo: 0,
            },
        },
    };

    let inputs = [
        make_key(VK_LWIN, false),
        make_key(VK_MENU, false),
        make_key(vk_letter, false),
        make_key(vk_letter, true),
        make_key(VK_MENU, true),
        make_key(VK_LWIN, true),
    ];

    unsafe {
        SendInput(
            inputs.len() as u32,
            inputs.as_ptr(),
            std::mem::size_of::<INPUT>() as i32,
        );
    }
}

#[cfg(not(windows))]
pub fn send_win_alt_key(_vk_letter: u16) {}

pub fn trigger_save_last_30s(slot: u32) {
    // Win + Alt + G (Xbox Game Bar "Record that" / last 30s)
    send_win_alt_key(0x47);
    rumble_pattern(slot, &[(36000, 100, 80), (36000, 100, 0)]);
}

pub fn trigger_toggle_record(slot: u32) {
    // Win + Alt + R (Xbox Game Bar Start/Stop recording)
    send_win_alt_key(0x52);
    rumble_pattern(slot, &[(42000, 320, 0)]);
}

#[cfg(windows)]
fn is_screenshot_chord_down() -> bool {
    use windows_sys::Win32::UI::Input::KeyboardAndMouse::{
        GetAsyncKeyState, VK_RWIN, VK_SNAPSHOT,
    };
    unsafe {
        let rwin = (GetAsyncKeyState(VK_RWIN as i32) as u16 & 0x8000) != 0;
        let prt = (GetAsyncKeyState(VK_SNAPSHOT as i32) as u16 & 0x8000) != 0;
        rwin && prt
    }
}

#[cfg(windows)]
fn run_watcher(enabled: Arc<AtomicBool>, slot_arc: Arc<AtomicU32>) {
    let mut was_down = false;
    let mut press_start: Option<Instant> = None;
    let mut hold_fired = false;
    let mut pending_single: Option<Instant> = None;

    loop {
        if !enabled.load(Ordering::Relaxed) {
            was_down = false;
            press_start = None;
            hold_fired = false;
            pending_single = None;
            thread::sleep(Duration::from_millis(80));
            continue;
        }

        let down = is_screenshot_chord_down();
        let now = Instant::now();
        let slot = slot_arc.load(Ordering::Relaxed);

        if down && !was_down {
            // Key chord just pressed
            press_start = Some(now);
            hold_fired = false;
        } else if down && was_down {
            // Held down: check hold threshold
            if !hold_fired {
                if let Some(started) = press_start {
                    if now.duration_since(started) >= Duration::from_millis(HOLD_THRESHOLD_MS) {
                        hold_fired = true;
                        pending_single = None;
                        trigger_toggle_record(slot);
                    }
                }
            }
        } else if !down && was_down {
            // Released
            if !hold_fired {
                if let Some(first_time) = pending_single {
                    if now.duration_since(first_time) <= Duration::from_millis(DOUBLE_CLICK_MS) {
                        pending_single = None;
                        trigger_save_last_30s(slot);
                    } else {
                        pending_single = Some(now);
                    }
                } else {
                    pending_single = Some(now);
                }
            }
            press_start = None;
            hold_fired = false;
        }

        // Fire single-click vibration confirmation once double-click window expires
        if let Some(first_time) = pending_single {
            if now.duration_since(first_time) > Duration::from_millis(DOUBLE_CLICK_MS) {
                pending_single = None;
                rumble_pattern(slot, &[(28000, 90, 0)]);
            }
        }

        was_down = down;
        thread::sleep(Duration::from_millis(12));
    }
}
