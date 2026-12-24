use crate::automation;
use crate::autostart;
use crate::capture::{self, CaptureWatcher};
use crate::config::{self, AppConfig, ControllerProfile, OperatingMode};
use crate::devices::transport::{self, TransportProbeResult};
use crate::devices::usb_hid::{self, UsbDeviceSummary};
use crate::devices::xinput::{self, XInputBackend};
use crate::devices::{ControllerBackend, ControllerSnapshot, DeviceInfo};
use crate::processing;
use crate::virtual_pad::{VirtualPadManager, VirtualPadStatus};
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, State};

#[tauri::command]
pub fn scan_devices() -> Vec<DeviceInfo> {
    let backend = XInputBackend::new();
    backend.scan_devices()
}

#[tauri::command]
pub fn scan_usb_devices() -> Vec<UsbDeviceSummary> {
    usb_hid::scan_gamesir_usb()
}

#[tauri::command]
pub fn read_controller_state(slot: u32) -> Option<ControllerSnapshot> {
    let backend = XInputBackend::new();
    backend.read_state(slot)
}

#[tauri::command]
pub fn preview_processed_state(
    slot: u32,
    profile: ControllerProfile,
) -> Option<ControllerSnapshot> {
    let backend = XInputBackend::new();
    let snap = backend.read_state(slot)?;
    let elapsed_ms = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0);
    let processed = processing::process_snapshot(&snap.input, &profile, elapsed_ms);
    Some(ControllerSnapshot {
        device: snap.device,
        input: processed,
    })
}

#[tauri::command]
pub fn set_vibration(slot: u32, left: u16, right: u16) -> Result<(), String> {
    let backend = XInputBackend::new();
    backend.set_vibration(slot, left, right)
}

#[tauri::command]
pub fn set_vibration_level(
    app: AppHandle,
    slot: u32,
    level_percent: u8,
    vpad: State<VirtualPadManager>,
    watcher: State<CaptureWatcher>,
) -> Result<AppConfig, String> {
    let pct = level_percent.min(100);
    watcher.set_slot(slot);
    let mut cfg = config::load_config(&app)?;
    let scale = pct as f32 / 100.0;
    let idx = cfg
        .profiles
        .iter()
        .position(|p| p.id == cfg.active_profile_id)
        .unwrap_or(0);
    if let Some(p) = cfg.profiles.get_mut(idx) {
        p.vibration_scale = scale;
    }
    config::save_config(&app, &cfg)?;
    vpad.update_profile(cfg.active_profile());
    use tauri::Emitter;
    let _ = app.emit("nova:config-updated", &cfg);
    xinput::pulse_vibration_3x(slot, pct);
    Ok(cfg)
}

#[tauri::command]
pub fn get_virtual_pad_status(vpad: State<VirtualPadManager>) -> VirtualPadStatus {
    vpad.status()
}

#[tauri::command]
pub fn set_virtual_pad_active(
    active: bool,
    slot: u32,
    vpad: State<VirtualPadManager>,
    watcher: State<CaptureWatcher>,
) -> Result<VirtualPadStatus, String> {
    watcher.set_slot(slot);
    if active {
        vpad.start(slot)
    } else {
        Ok(vpad.stop())
    }
}

#[tauri::command]
pub fn get_foreground_executable() -> Option<String> {
    automation::get_foreground_executable()
}

#[tauri::command]
pub async fn probe_transport(slot: u32) -> TransportProbeResult {
    tauri::async_runtime::spawn_blocking(move || transport::probe_transport(slot, 1400))
        .await
        .unwrap_or(TransportProbeResult {
            transport: "Probe failed".to_string(),
            average_interval_ms: None,
            samples: 0,
            confidence: "low".to_string(),
        })
}

#[tauri::command]
pub fn get_autostart_enabled() -> bool {
    autostart::is_enabled()
}

#[tauri::command]
pub fn set_autostart_enabled(enabled: bool) -> Result<bool, String> {
    autostart::set_enabled(enabled)
}

#[tauri::command]
pub fn trigger_save_last_30s(slot: u32) {
    capture::trigger_save_last_30s(slot);
}

#[tauri::command]
pub fn trigger_toggle_record(slot: u32) {
    capture::trigger_toggle_record(slot);
}

#[tauri::command]
pub fn show_main_window(app: AppHandle) {
    use tauri::Manager;
    if let Some(tray_win) = app.get_webview_window("tray-menu") {
        let _ = tray_win.hide();
    }
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.show();
        let _ = win.unminimize();
        let _ = win.set_focus();
    }
}

#[tauri::command]
pub fn hide_tray_menu(app: AppHandle) {
    use tauri::Manager;
    if let Some(tray_win) = app.get_webview_window("tray-menu") {
        let _ = tray_win.hide();
    }
}

#[tauri::command]
pub fn quit_app(app: AppHandle) {
    app.exit(0);
}

#[tauri::command]
pub fn load_config(
    app: AppHandle,
    vpad: State<VirtualPadManager>,
    watcher: State<CaptureWatcher>,
) -> Result<AppConfig, String> {
    let cfg = config::load_config(&app)?;
    vpad.update_profile(cfg.active_profile());
    watcher.set_enabled(cfg.screenshot_gestures_enabled);
    Ok(cfg)
}

#[tauri::command]
pub fn save_config(
    app: AppHandle,
    cfg: AppConfig,
    vpad: State<VirtualPadManager>,
    watcher: State<CaptureWatcher>,
) -> Result<(), String> {
    config::save_config(&app, &cfg)?;
    vpad.update_profile(cfg.active_profile());
    watcher.set_enabled(cfg.screenshot_gestures_enabled);
    if cfg.operating_mode == OperatingMode::Passive {
        vpad.stop();
    }
    use tauri::Emitter;
    let _ = app.emit("nova:config-updated", &cfg);
    Ok(())
}
