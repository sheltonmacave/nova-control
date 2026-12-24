use super::{BatteryInfo, ControllerBackend, ControllerSnapshot, DeviceInfo, InputSnapshot};

#[cfg(windows)]
use windows_sys::Win32::Foundation::ERROR_SUCCESS;
#[cfg(windows)]
use windows_sys::Win32::UI::Input::XboxController::{
    BATTERY_DEVTYPE_GAMEPAD, BATTERY_LEVEL_EMPTY, BATTERY_LEVEL_FULL, BATTERY_LEVEL_LOW,
    BATTERY_LEVEL_MEDIUM, BATTERY_TYPE_ALKALINE, BATTERY_TYPE_DISCONNECTED, BATTERY_TYPE_NIMH,
    BATTERY_TYPE_WIRED, XINPUT_BATTERY_INFORMATION, XINPUT_CAPABILITIES, XINPUT_FLAG_GAMEPAD,
    XINPUT_STATE, XINPUT_VIBRATION, XInputGetBatteryInformation, XInputGetCapabilities,
    XInputGetState, XInputSetState,
};

pub struct XInputBackend;

impl XInputBackend {
    pub fn new() -> Self {
        Self
    }
}

#[cfg(windows)]
fn map_battery_type(raw: u8) -> String {
    match raw {
        BATTERY_TYPE_DISCONNECTED => "Disconnected".to_string(),
        BATTERY_TYPE_WIRED => "Wired".to_string(),
        BATTERY_TYPE_ALKALINE => "Alkaline".to_string(),
        BATTERY_TYPE_NIMH => "NiMH".to_string(),
        _ => "Unknown".to_string(),
    }
}

#[cfg(windows)]
fn map_battery_level(raw: u8) -> String {
    match raw {
        BATTERY_LEVEL_EMPTY => "Empty".to_string(),
        BATTERY_LEVEL_LOW => "Low".to_string(),
        BATTERY_LEVEL_MEDIUM => "Medium".to_string(),
        BATTERY_LEVEL_FULL => "Full".to_string(),
        _ => "Unknown".to_string(),
    }
}

#[cfg(windows)]
fn read_device_info(slot: u32) -> Option<DeviceInfo> {
    let mut state: XINPUT_STATE = unsafe { std::mem::zeroed() };
    let res = unsafe { XInputGetState(slot, &mut state) };
    if res != ERROR_SUCCESS {
        return None;
    }

    let mut caps: XINPUT_CAPABILITIES = unsafe { std::mem::zeroed() };
    let caps_res = unsafe { XInputGetCapabilities(slot, XINPUT_FLAG_GAMEPAD, &mut caps) };
    let supports_vibration = caps_res == ERROR_SUCCESS
        && (caps.Vibration.wLeftMotorSpeed > 0 || caps.Vibration.wRightMotorSpeed > 0);

    let mut bat: XINPUT_BATTERY_INFORMATION = unsafe { std::mem::zeroed() };
    let bat_res = unsafe { XInputGetBatteryInformation(slot, BATTERY_DEVTYPE_GAMEPAD, &mut bat) };
    let battery = if bat_res == ERROR_SUCCESS {
        let level_value = if bat.BatteryLevel <= 3 {
            Some(bat.BatteryLevel)
        } else {
            None
        };
        BatteryInfo {
            battery_type: map_battery_type(bat.BatteryType),
            level: map_battery_level(bat.BatteryLevel),
            level_value,
            exact_percent_supported: false,
        }
    } else {
        BatteryInfo {
            battery_type: "Unknown".to_string(),
            level: "Unknown".to_string(),
            level_value: None,
            exact_percent_supported: false,
        }
    };

    Some(DeviceInfo {
        id: format!("xinput-slot-{slot}"),
        slot,
        name: format!("XInput Controller (Slot {})", slot + 1),
        protocol: "XInput".to_string(),
        connected: true,
        supports_vibration,
        battery,
    })
}

impl ControllerBackend for XInputBackend {
    fn scan_devices(&self) -> Vec<DeviceInfo> {
        #[cfg(windows)]
        {
            (0..4).filter_map(read_device_info).collect()
        }
        #[cfg(not(windows))]
        {
            Vec::new()
        }
    }

    fn read_state(&self, slot: u32) -> Option<ControllerSnapshot> {
        #[cfg(windows)]
        {
            if slot >= 4 {
                return None;
            }
            let mut state: XINPUT_STATE = unsafe { std::mem::zeroed() };
            let res = unsafe { XInputGetState(slot, &mut state) };
            if res != ERROR_SUCCESS {
                return None;
            }
            let device = read_device_info(slot)?;
            let gp = state.Gamepad;
            Some(ControllerSnapshot {
                device,
                input: InputSnapshot {
                    packet_number: state.dwPacketNumber,
                    buttons: gp.wButtons,
                    left_trigger: gp.bLeftTrigger,
                    right_trigger: gp.bRightTrigger,
                    thumb_lx: gp.sThumbLX,
                    thumb_ly: gp.sThumbLY,
                    thumb_rx: gp.sThumbRX,
                    thumb_ry: gp.sThumbRY,
                },
            })
        }
        #[cfg(not(windows))]
        {
            let _ = slot;
            None
        }
    }

    fn set_vibration(&self, slot: u32, left: u16, right: u16) -> Result<(), String> {
        #[cfg(windows)]
        {
            if slot >= 4 {
                return Err("Invalid XInput slot (must be 0..3)".to_string());
            }
            let vib = XINPUT_VIBRATION {
                wLeftMotorSpeed: left,
                wRightMotorSpeed: right,
            };
            let res = unsafe { XInputSetState(slot, &vib) };
            if res == ERROR_SUCCESS {
                Ok(())
            } else {
                Err(format!("XInputSetState failed with Win32 code {res}"))
            }
        }
        #[cfg(not(windows))]
        {
            let _ = (slot, left, right);
            Err("XInput is only supported on Windows".to_string())
        }
    }
}

/// Pulses both motors 3 times at the requested percentage (0..=100) without blocking the caller.
pub fn pulse_vibration_3x(slot: u32, level_percent: u8) {
    let pct = level_percent.min(100);
    std::thread::spawn(move || {
        let backend = XInputBackend::new();
        if pct == 0 {
            let _ = backend.set_vibration(slot, 0, 0);
            return;
        }
        let intensity = ((u16::MAX as f32) * (pct as f32 / 100.0)).round() as u16;
        for i in 0..3 {
            let _ = backend.set_vibration(slot, intensity, intensity);
            std::thread::sleep(std::time::Duration::from_millis(110));
            let _ = backend.set_vibration(slot, 0, 0);
            if i < 2 {
                std::thread::sleep(std::time::Duration::from_millis(90));
            }
        }
    });
}
