use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum OperatingMode {
    Passive,
    VirtualActive,
}

fn default_curve() -> f32 {
    1.0
}

fn default_trigger_deadzone() -> f32 {
    0.02
}

fn default_one() -> f32 {
    1.0
}

fn default_turbo_hz() -> f32 {
    15.0
}

fn default_true() -> bool {
    true
}

fn default_language() -> String {
    "pt".to_string()
}

fn default_theme() -> String {
    "space-purple".to_string()
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ControllerProfile {
    pub id: String,
    pub name: String,
    pub executable: Option<String>,
    pub left_stick_deadzone: f32,
    pub right_stick_deadzone: f32,
    #[serde(default = "default_curve")]
    pub left_stick_curve: f32,
    #[serde(default = "default_curve")]
    pub right_stick_curve: f32,
    #[serde(default = "default_trigger_deadzone")]
    pub trigger_deadzone: f32,
    pub vibration_scale: f32,
    #[serde(default = "default_one")]
    pub left_vibration_scale: f32,
    #[serde(default = "default_one")]
    pub right_vibration_scale: f32,
    #[serde(default)]
    pub button_remap: BTreeMap<String, String>,
    #[serde(default)]
    pub turbo_buttons: Vec<String>,
    #[serde(default = "default_turbo_hz")]
    pub turbo_rate_hz: f32,
}

impl Default for ControllerProfile {
    fn default() -> Self {
        Self {
            id: "default".to_string(),
            name: "Default".to_string(),
            executable: None,
            left_stick_deadzone: 0.08,
            right_stick_deadzone: 0.08,
            left_stick_curve: 1.0,
            right_stick_curve: 1.0,
            trigger_deadzone: 0.02,
            vibration_scale: 1.0,
            left_vibration_scale: 1.0,
            right_vibration_scale: 1.0,
            button_remap: BTreeMap::new(),
            turbo_buttons: Vec::new(),
            turbo_rate_hz: 15.0,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppConfig {
    pub operating_mode: OperatingMode,
    pub active_profile_id: String,
    #[serde(default = "default_true")]
    pub auto_switch_enabled: bool,
    #[serde(default = "default_true")]
    pub screenshot_gestures_enabled: bool,
    #[serde(default = "default_language")]
    pub language: String,
    #[serde(default = "default_theme")]
    pub theme: String,
    pub profiles: Vec<ControllerProfile>,
}

impl Default for AppConfig {
    fn default() -> Self {
        Self {
            operating_mode: OperatingMode::Passive,
            active_profile_id: "default".to_string(),
            auto_switch_enabled: true,
            screenshot_gestures_enabled: true,
            language: default_language(),
            theme: default_theme(),
            profiles: vec![ControllerProfile::default()],
        }
    }
}

impl AppConfig {
    pub fn active_profile(&self) -> ControllerProfile {
        self.profiles
            .iter()
            .find(|p| p.id == self.active_profile_id)
            .or_else(|| self.profiles.first())
            .cloned()
            .unwrap_or_default()
    }
}

fn config_file_path(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_config_dir()
        .map_err(|e| format!("Failed to resolve app_config_dir: {e}"))?;
    fs::create_dir_all(&dir).map_err(|e| format!("Failed to create config dir: {e}"))?;
    Ok(dir.join("config.json"))
}

pub fn load_config(app: &AppHandle) -> Result<AppConfig, String> {
    let path = config_file_path(app)?;
    if !path.exists() {
        let default_cfg = AppConfig::default();
        save_config(app, &default_cfg)?;
        return Ok(default_cfg);
    }
    let raw = fs::read_to_string(&path).map_err(|e| format!("Failed to read config: {e}"))?;
    serde_json::from_str(&raw).map_err(|e| format!("Failed to parse config JSON: {e}"))
}

pub fn save_config(app: &AppHandle, config: &AppConfig) -> Result<(), String> {
    let path = config_file_path(app)?;
    let json = serde_json::to_string_pretty(config)
        .map_err(|e| format!("Failed to serialize config: {e}"))?;
    fs::write(&path, json).map_err(|e| format!("Failed to write config: {e}"))
}
