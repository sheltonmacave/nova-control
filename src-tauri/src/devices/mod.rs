pub mod transport;
pub mod usb_hid;
pub mod xinput;

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DeviceInfo {
    pub id: String,
    pub slot: u32,
    pub name: String,
    pub protocol: String,
    pub connected: bool,
    pub supports_vibration: bool,
    pub battery: BatteryInfo,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BatteryInfo {
    pub battery_type: String,
    pub level: String,
    pub level_value: Option<u8>,
    pub exact_percent_supported: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InputSnapshot {
    pub packet_number: u32,
    pub buttons: u16,
    pub left_trigger: u8,
    pub right_trigger: u8,
    pub thumb_lx: i16,
    pub thumb_ly: i16,
    pub thumb_rx: i16,
    pub thumb_ry: i16,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ControllerSnapshot {
    pub device: DeviceInfo,
    pub input: InputSnapshot,
}

/// Modular backend trait so future protocols (HID / Switch / DInput) can plug in cleanly.
pub trait ControllerBackend {
    fn scan_devices(&self) -> Vec<DeviceInfo>;
    fn read_state(&self, slot: u32) -> Option<ControllerSnapshot>;
    fn set_vibration(&self, slot: u32, left: u16, right: u16) -> Result<(), String>;
}
