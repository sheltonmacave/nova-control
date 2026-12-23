mod automation;
mod commands;
mod config;
mod devices;
mod processing;
mod virtual_pad;

use config::ControllerProfile;
use virtual_pad::VirtualPadManager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(VirtualPadManager::new(ControllerProfile::default()))
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            commands::scan_devices,
            commands::scan_usb_devices,
            commands::read_controller_state,
            commands::preview_processed_state,
            commands::set_vibration,
            commands::get_virtual_pad_status,
            commands::set_virtual_pad_active,
            commands::get_foreground_executable,
            commands::load_config,
            commands::save_config,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
