<div align="center">
  <img src="./src/assets/gamesir-white.png" alt="Nova Control" width="76" />
  <h1>Nova Control</h1>
  <p>
    A lightweight, modern, open-source Windows companion app for the <strong>GameSir T4 Nova Lite</strong> controller.
  </p>
  <p>
    <img alt="Version" src="https://img.shields.io/badge/version-0.2.0-8b5cf6?style=flat-square" />
    <img alt="Platform" src="https://img.shields.io/badge/Windows-10%20%7C%2011-0078D4?style=flat-square&logo=windows" />
    <img alt="Stack" src="https://img.shields.io/badge/Tauri%202-React%20%2B%20Rust-24C8DB?style=flat-square" />
    <img alt="License" src="https://img.shields.io/badge/license-MIT-22c55e?style=flat-square" />
  </p>
</div>

---

> **Unofficial Notice:** Nova Control is an independent, community-built utility and is not affiliated with or endorsed by GameSir. See [DISCLAIMER.md](./DISCLAIMER.md).

## Features

- **Controller Explorer (`Comando`):**
  - Clean line-art SVG silhouette of the **GameSir T4 Nova Lite** with live ~60 Hz input tracking.
  - 4×4 live input readout tiles (proportional analog trigger fill) and dual stick radar dials.
  - 4-level XInput battery bar (`Empty / Low / Medium / Full`) and connection status badge.
  - Inline vibration slider (**0 / 25 / 50 / 75 / 100%**) with **3× rumble confirmation pulse** and individual Left / Right / Both tests.
  - Quick hardware shortcut cards right on the main screen.
- **Adjustments & Profiles (`Ajustes`):**
  - **Screenshot Button Gestures** (`RWIN + PRINTSCREEN` → Xbox Game Bar) with distinct haptic feedback:
    - **1 press:** Normal screenshot + 1 short pulse.
    - **Double press:** Save last 30 s (`Win + Alt + G`) + 2 short pulses.
    - **Hold (0.65 s):** Start / Stop recording (`Win + Alt + R`) + 1 long pulse.
  - **Game Profiles:** Create, edit, duplicate, delete, and auto-switch profiles by active Windows executable (`.exe`).
  - **Collapsible Advanced Tuning:**
    - Optional **`ViGEmBus` Virtual Controller Layer** (toggle cleanly between safe **Passive** and **Virtual Active** mode).
    - Radial stick deadzones, exponential response curves (`0.7 / 1.0 / 1.6` presets), and trigger deadzone.
    - Button remapping with visual button glyphs (`A↔B`, `X↔Y` presets) and software turbo (`4–25 Hz`).
    - Analog stick circularity test.
- **System & Reference Guide (`Sistema`):**
  - **Bilingual UI:** Switch instantly between **Português (PT)** and **English (EN)**.
  - **4 Themes:** *Space Purple* (with signature orange stick rings), *Orange*, monochromatic *Dark*, and monochromatic *Light*.
  - **Custom frameless titlebar** & **theme-matched System Tray popup** (quick mode, 5-level vibration, profile switching, quit).
  - **Start with Windows** toggle and **Export / Import JSON** profile backup.
  - Complete **official hardware shortcuts guide** (button combos, manual calibration, charging LED battery colors, mode LEDs, auto-sleep, and hardware reset).
- **Zero telemetry & offline-ready:** Fonts (**Plus Jakarta Sans** + **Geist Mono**) and logos are bundled locally; all data stays on your PC.

---

## Screenshots

| Controller Overview | Adjustments & Screenshot Gestures |
| :---: | :---: |
| ![Controller overview](./docs/screenshots/controller-light.png) | ![Adjustments and Screenshot gestures](./docs/screenshots/adjustments-top.png) |

| Advanced Tuning & Profiles | System Preferences & Hardware Info |
| :---: | :---: |
| ![Advanced tuning and profiles](./docs/screenshots/adjustments-profiles.png) | ![System preferences and hardware info](./docs/screenshots/system-settings.png) |

| Official Shortcuts & LED Reference Guide |
| :---: |
| ![Official shortcuts guide](./docs/screenshots/system-guide.png) |

---

## Known Limitations

- **No firmware flashing or proprietary `0xFF7A` writes:** GameSir explicitly warns *not* to use **GameSir Connect** (Windows) with the original T4 Nova Lite because it can brick the device. Nova Control uses only safe, standard Windows APIs (`XInput`, `SetupAPI`, `ViGEmBus`).
- **Battery levels over USB / 2.4 GHz dongle:** Windows XInput only exposes 4 discrete levels (`Empty / Low / Medium / Full`), not an exact 0–100% percentage. Use the controller's charging LEDs or low-battery orange flash (<10%) for exact charge cues.
- **Software-only settings:** Deadzones, curves, remapping, and turbo require Nova Control to run in the background (or minimized to the System Tray) in **Virtual Active** mode.

---

## Development & Building

### Prerequisites
- Windows 10 or Windows 11 (64-bit)
- Node.js & npm
- Rust (`rustup`, `rustc`, `cargo`)
- Visual Studio Build Tools with C++ & Windows 10/11 SDK
- Optional: [ViGEmBus](https://github.com/nefarius/ViGEmBus/releases) driver for **Virtual Active** mode

### Commands

```powershell
# Install frontend dependencies
npm install

# Run in development mode (loads MSVC + Cargo automatically)
.\scripts\dev.ps1

# Run Rust unit tests
cd src-tauri && cargo test --lib

# Build Windows release installers (.exe NSIS & .msi WiX)
.\scripts\build-release.ps1
```

Built installers are output to:
- `src-tauri/target/release/bundle/nsis/Nova Control_0.2.0_x64-setup.exe`
- `src-tauri/target/release/bundle/msi/Nova Control_0.2.0_x64_en-US.msi`

---

## Documentation & Legal

- [Technical Feasibility Report](./docs/TECHNICAL_FEASIBILITY_REPORT.md)
- [Development Roadmap](./docs/ROADMAP.md)
- [Privacy Policy](./PRIVACY.md)
- [Disclaimer & Trademarks](./DISCLAIMER.md)
- [MIT License](./LICENSE)
