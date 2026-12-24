# Nova Control (v0.2)

Companion desktop app for the **GameSir T4 Nova Lite** on Windows, built with **Tauri 2 + React + TypeScript + Rust**.

## Features (v0.2)
- **Device Explorer:** Auto-detects `VID_3537` (`0x1040` active via USB / paired 2.4 GHz dongle, `0x2106` dongle standby), checks `0xFF7A` vendor HID presence, monitors XInput inputs live (~60 Hz) with Raw vs Processed preview, shows a **4-level XInput battery indicator** (`Empty / Low / Medium / Full`), detects **USB Cable vs. 2.4 GHz Dongle** via passive packet cadence, and includes a **Stick Circularity Test**.
- **System Tray:** Minimizes/hides cleanly to the Windows system tray (`Show Nova Control` / `Quit`) so background profile switching and `ViGEmBus` keep running.
- **Controls & Tuning:** Independent vibration control (0–100% Master / Left / Right), radial stick deadzones & response curves, trigger deadzone, button remapping (with `Swap A ↔ B` / `Swap X ↔ Y` presets), and software turbo (4–25 Hz).
- **Virtual Controller Layer (`ViGEmBus`):** Cleanly toggles between **Passive Mode** (safe for strict online anti-cheat) and **Virtual Active** (~125 Hz processed Xbox 360 output).
- **Profiles & Automation:** Local JSON profiles with create/edit/duplicate/delete and automatic switching based on the active Windows foreground executable.

## Known Limitations (Confirmed)
- **GameSir Connect (Windows)** does not support the original GameSir T4 Nova Lite (and GameSir warns against connecting it there). Official firmware updates are mobile-only (Bluetooth).
- Over USB / 2.4 GHz dongle, only the **4 XInput battery levels** (`Empty / Low / Medium / Full`) are exposed reliably; exact 0–100% telemetry is unavailable without private firmware documentation.

## Development & Build
- Run in development:
  ```powershell
  .\scripts\dev.ps1
  ```
- Build Windows release installers:
  ```powershell
  .\scripts\build-release.ps1
  ```

## Documentation
- [Technical Feasibility Report](./docs/TECHNICAL_FEASIBILITY_REPORT.md)
- [Development Roadmap](./docs/ROADMAP.md)
