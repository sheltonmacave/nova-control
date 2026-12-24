mod automation;
mod autostart;
mod capture;
mod commands;
mod config;
mod devices;
mod processing;
mod virtual_pad;

use capture::CaptureWatcher;
use config::ControllerProfile;
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{Manager, PhysicalPosition, WindowEvent};
use virtual_pad::VirtualPadManager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(VirtualPadManager::new(ControllerProfile::default()))
        .manage(CaptureWatcher::new(true))
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let mut tray_builder = TrayIconBuilder::with_id("main-tray")
                .tooltip("Nova Control — GameSir T4 Nova Lite")
                .show_menu_on_left_click(false)
                .on_tray_icon_event(|tray, event| match event {
                    TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } => {
                        let app = tray.app_handle();
                        if let Some(tray_win) = app.get_webview_window("tray-menu") {
                            let _ = tray_win.hide();
                        }
                        if let Some(win) = app.get_webview_window("main") {
                            let _ = win.show();
                            let _ = win.unminimize();
                            let _ = win.set_focus();
                        }
                    }
                    TrayIconEvent::Click {
                        button: MouseButton::Right,
                        button_state: MouseButtonState::Up,
                        position,
                        ..
                    } => {
                        let app = tray.app_handle();
                        if let Some(tray_win) = app.get_webview_window("tray-menu") {
                            let is_visible = tray_win.is_visible().unwrap_or(false);
                            if is_visible {
                                let _ = tray_win.hide();
                            } else {
                                let size = tray_win.outer_size().unwrap_or(tauri::PhysicalSize {
                                    width: 252,
                                    height: 348,
                                });
                                let x = (position.x - (size.width as f64 / 2.0)).max(8.0) as i32;
                                let y = (position.y - size.height as f64 - 12.0).max(8.0) as i32;
                                let _ = tray_win.set_position(PhysicalPosition::new(x, y));
                                let _ = tray_win.show();
                                let _ = tray_win.set_focus();
                            }
                        }
                    }
                    _ => {}
                });

            if let Some(icon) = app.default_window_icon() {
                tray_builder = tray_builder.icon(icon.clone());
            }

            let _ = tray_builder.build(app)?;
            Ok(())
        })
        .on_window_event(|window, event| {
            let label = window.label();
            if label == "main" {
                if let WindowEvent::CloseRequested { api, .. } = event {
                    let _ = window.hide();
                    api.prevent_close();
                }
            } else if label == "tray-menu" {
                if let WindowEvent::Focused(false) = event {
                    let _ = window.hide();
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            commands::scan_devices,
            commands::scan_usb_devices,
            commands::read_controller_state,
            commands::preview_processed_state,
            commands::set_vibration,
            commands::set_vibration_level,
            commands::get_virtual_pad_status,
            commands::set_virtual_pad_active,
            commands::get_foreground_executable,
            commands::probe_transport,
            commands::get_autostart_enabled,
            commands::set_autostart_enabled,
            commands::trigger_save_last_30s,
            commands::trigger_toggle_record,
            commands::show_main_window,
            commands::hide_tray_menu,
            commands::quit_app,
            commands::load_config,
            commands::save_config,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
