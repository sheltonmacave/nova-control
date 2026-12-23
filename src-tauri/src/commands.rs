use crate::automation;
use crate::config::{self, AppConfig, ControllerProfile, OperatingMode};
use crate::devices::usb_hid::{self, UsbDeviceSummary};
use crate::devices::xinput::XInputBackend;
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
pub fn get_virtual_pad_status(vpad: State<VirtualPadManager>) -> VirtualPadStatus {
    vpad.status()
}

#[tauri::command]
pub fn set_virtual_pad_active(
    active: bool,
    slot: u32,
    vpad: State<VirtualPadManager>,
) -> Result<VirtualPadStatus, String> {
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
pub fn load_config(app: AppHandle, vpad: State<VirtualPadManager>) -> Result<AppConfig, String> {
    let cfg = config::load_config(&app)?;
    vpad.update_profile(cfg.active_profile());
    Ok(cfg)
}

#[tauri::command]
pub fn save_config(
    app: AppHandle,
    cfg: AppConfig,
    vpad: State<VirtualPadManager>,
) -> Result<(), String> {
    config::save_config(&app, &cfg)?;
    vpad.update_profile(cfg.active_profile());
    if cfg.operating_mode == OperatingMode::Passive {
        vpad.stop();
    }
    Ok(())
}
