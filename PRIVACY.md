# Privacy Policy — Nova Control

**Last updated:** December 2026

Nova Control is designed with privacy first. It is a fully local, open-source Windows desktop utility.

## 1. Data Collection
Nova Control **does not** collect, store remotely, sell, or transmit any personal data, usage analytics, crash reports, or telemetry.

## 2. Local Processing Only
- All controller inputs (buttons, triggers, analog sticks, and battery status) are read locally via Windows XInput and USB/HID APIs and are never sent over the internet.
- Settings, themes, language preferences, and game profiles are stored solely on your computer in your local Windows app configuration folder (`%APPDATA%\com.novacontrol.app\config.json`).
- Foreground window detection (when **Auto-Switch** is enabled) runs locally in memory only to match game executables against your saved profiles; no window history is logged or transmitted.
- Screenshot button gesture detection (`RWIN + PRINTSCREEN`) runs locally only to trigger Xbox Game Bar shortcuts (`Win + Alt + G` / `Win + Alt + R`) and vibration feedback; no keystrokes are logged or recorded.

## 3. Third-Party Services & Ads
Nova Control contains **no** advertisements, **no** trackers, **no** third-party analytics SDKs, and **no** mandatory network connections.

## 4. Optional Permissions / Components
- **Start with Windows:** Only adds/removes a standard current-user entry in `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` when toggled on by the user.
- **Virtual Controller (`ViGEmBus`):** Only activated when the user explicitly turns on Virtual Active mode.

## 5. Contact
For questions regarding this policy, please open an issue in the official repository:  
https://github.com/sheltonmacave/nova-control/issues
