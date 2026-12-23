# Nova Control (v0.1)

Companion desktop app for the **GameSir T4 Nova Lite** on Windows, built with **Tauri 2 + React + TypeScript + Rust**.

## Features (v0.1)
- **Device Explorer:** Auto-detects `VID_3537` (`0x1040` active via USB / paired 2.4 GHz dongle, `0x2106` dongle standby), checks `0xFF7A` vendor HID presence, and monitors XInput inputs live (~60 Hz) with Raw vs Processed preview.
- **Controls & Tuning:** Independent vibration control (0–100% Master / Left / Right), radial stick deadzones & response curves, trigger deadzone, button remapping (with `Swap A ↔ B` / `Swap X ↔ Y` presets), and software turbo (4–25 Hz).
- **Virtual Controller Layer (`ViGEmBus`):** Cleanly toggles between **Passive Mode** (safe for strict online anti-cheat) and **Virtual Active** (~125 Hz processed Xbox 360 output).
- **Profiles & Automation:** Local JSON profiles with create/edit/duplicate/delete and automatic switching based on the active Windows foreground executable.

## Known Limitations (Documented in Phase 1)
- Exact battery percentage and persistent firmware-level settings are deferred to **P3** because the proprietary `0xFF7A` protocol is not publicly documented for this PID/firmware.
- Over XInput, the GameSir T4 Nova Lite reports `Wired / Full` even on the 2.4 GHz wireless dongle.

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
