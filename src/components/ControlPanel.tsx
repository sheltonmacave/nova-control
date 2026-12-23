import type { ControllerProfile, VirtualPadStatus } from "../types/nova";
import { ALL_BUTTON_NAMES, TURBO_CANDIDATES } from "../types/nova";

interface ControlPanelProps {
  profile: ControllerProfile;
  vpadStatus: VirtualPadStatus;
  connected: boolean;
  onChange: (updated: ControllerProfile) => void;
  onToggleVirtualPad: (active: boolean) => void;
  onTestVibration: (left: number, right: number, label: string) => void;
  onStopVibration: () => void;
}

const REMAP_TARGETS = ["A", "B", "X", "Y", "LB", "RB", "Back", "Start", "L3", "R3"];

export function ControlPanel({
  profile,
  vpadStatus,
  connected,
  onChange,
  onToggleVirtualPad,
  onTestVibration,
  onStopVibration,
}: ControlPanelProps) {
  const update = (patch: Partial<ControllerProfile>) => {
    onChange({ ...profile, ...patch });
  };

  const leftMotorPreview = Math.round(
    65535 * profile.vibrationScale * profile.leftVibrationScale
  );
  const rightMotorPreview = Math.round(
    65535 * profile.vibrationScale * profile.rightVibrationScale
  );

  const toggleTurboButton = (btn: string) => {
    const exists = profile.turboButtons.includes(btn);
    const next = exists
      ? profile.turboButtons.filter((b) => b !== btn)
      : [...profile.turboButtons, btn];
    update({ turboButtons: next });
  };

  const setRemap = (from: string, to: string) => {
    const next = { ...profile.buttonRemap };
    if (!to || to === from) {
      delete next[from];
    } else {
      next[from] = to;
    }
    update({ buttonRemap: next });
  };

  const applySwap = (a: string, b: string) => {
    const next = { ...profile.buttonRemap };
    const isSwapped = next[a] === b && next[b] === a;
    if (isSwapped) {
      delete next[a];
      delete next[b];
    } else {
      next[a] = b;
      next[b] = a;
    }
    update({ buttonRemap: next });
  };

  return (
    <div className="controls-stack">
      {/* ViGEmBus Virtual Layer Banner */}
      <section className="card vpad-banner">
        <div>
          <h2>Virtual Controller Layer (ViGEmBus)</h2>
          <p className="muted">
            Required for deadzones, curves, remapping, and turbo inside games. Use{" "}
            <strong>Passive</strong> mode for strict online anti-cheat games.
          </p>
          {vpadStatus.error && <p className="error-text">{vpadStatus.error}</p>}
        </div>
        <div className="vpad-actions">
          <span className={vpadStatus.active ? "status-pill online" : "status-pill offline"}>
            {vpadStatus.active ? "Virtual Active" : "Passive"}
          </span>
          <button
            type="button"
            className={vpadStatus.active ? "btn-danger" : "btn-primary"}
            disabled={!connected && !vpadStatus.active}
            onClick={() => onToggleVirtualPad(!vpadStatus.active)}
          >
            {vpadStatus.active ? "Stop Virtual Pad" : "Start Virtual Pad"}
          </button>
        </div>
      </section>

      <div className="grid-2">
        {/* Vibration Control */}
        <section className="card">
          <h2>Vibration Control (0–100%)</h2>
          <div className="slider-group">
            <label>
              <span>Master Intensity</span>
              <code>{Math.round(profile.vibrationScale * 100)}%</code>
            </label>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(profile.vibrationScale * 100)}
              onChange={(e) => update({ vibrationScale: Number(e.target.value) / 100 })}
            />
          </div>

          <div className="slider-group">
            <label>
              <span>Left Motor (Heavy)</span>
              <code>{Math.round(profile.leftVibrationScale * 100)}%</code>
            </label>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(profile.leftVibrationScale * 100)}
              onChange={(e) => update({ leftVibrationScale: Number(e.target.value) / 100 })}
            />
          </div>

          <div className="slider-group">
            <label>
              <span>Right Motor (Light)</span>
              <code>{Math.round(profile.rightVibrationScale * 100)}%</code>
            </label>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(profile.rightVibrationScale * 100)}
              onChange={(e) => update({ rightVibrationScale: Number(e.target.value) / 100 })}
            />
          </div>

          <div className="vib-row">
            <button
              type="button"
              disabled={!connected}
              onClick={() => onTestVibration(leftMotorPreview, 0, "Left Motor")}
            >
              Test Left
            </button>
            <button
              type="button"
              disabled={!connected}
              onClick={() => onTestVibration(0, rightMotorPreview, "Right Motor")}
            >
              Test Right
            </button>
            <button
              type="button"
              disabled={!connected}
              onClick={() => onTestVibration(leftMotorPreview, rightMotorPreview, "Both Motors")}
            >
              Test Both
            </button>
            <button type="button" disabled={!connected} onClick={onStopVibration}>
              Stop
            </button>
          </div>
        </section>

        {/* Deadzones & Response Curves */}
        <section className="card">
          <h2>Deadzones &amp; Response Curves</h2>

          <div className="slider-group">
            <label>
              <span>Left Stick Deadzone</span>
              <code>{Math.round(profile.leftStickDeadzone * 100)}%</code>
            </label>
            <input
              type="range"
              min={0}
              max={40}
              value={Math.round(profile.leftStickDeadzone * 100)}
              onChange={(e) => update({ leftStickDeadzone: Number(e.target.value) / 100 })}
            />
          </div>

          <div className="slider-group">
            <label>
              <span>Left Stick Curve</span>
              <code>{profile.leftStickCurve.toFixed(2)}</code>
            </label>
            <input
              type="range"
              min={50}
              max={250}
              step={5}
              value={Math.round(profile.leftStickCurve * 100)}
              onChange={(e) => update({ leftStickCurve: Number(e.target.value) / 100 })}
            />
          </div>

          <div className="slider-group">
            <label>
              <span>Right Stick Deadzone</span>
              <code>{Math.round(profile.rightStickDeadzone * 100)}%</code>
            </label>
            <input
              type="range"
              min={0}
              max={40}
              value={Math.round(profile.rightStickDeadzone * 100)}
              onChange={(e) => update({ rightStickDeadzone: Number(e.target.value) / 100 })}
            />
          </div>

          <div className="slider-group">
            <label>
              <span>Right Stick Curve</span>
              <code>{profile.rightStickCurve.toFixed(2)}</code>
            </label>
            <input
              type="range"
              min={50}
              max={250}
              step={5}
              value={Math.round(profile.rightStickCurve * 100)}
              onChange={(e) => update({ rightStickCurve: Number(e.target.value) / 100 })}
            />
          </div>

          <div className="slider-group">
            <label>
              <span>Trigger Deadzone (LT/RT)</span>
              <code>{Math.round(profile.triggerDeadzone * 100)}%</code>
            </label>
            <input
              type="range"
              min={0}
              max={30}
              value={Math.round(profile.triggerDeadzone * 100)}
              onChange={(e) => update({ triggerDeadzone: Number(e.target.value) / 100 })}
            />
          </div>

          <div className="preset-row">
            <button
              type="button"
              onClick={() => update({ leftStickCurve: 0.7, rightStickCurve: 0.7 })}
            >
              Aggressive (0.7)
            </button>
            <button
              type="button"
              onClick={() => update({ leftStickCurve: 1.0, rightStickCurve: 1.0 })}
            >
              Linear (1.0)
            </button>
            <button
              type="button"
              onClick={() => update({ leftStickCurve: 1.6, rightStickCurve: 1.6 })}
            >
              Precision (1.6)
            </button>
          </div>
        </section>

        {/* Button Remapping */}
        <section className="card">
          <h2>Button Remapping</h2>
          <div className="preset-row">
            <button type="button" onClick={() => applySwap("A", "B")}>
              Swap A ↔ B
            </button>
            <button type="button" onClick={() => applySwap("X", "Y")}>
              Swap X ↔ Y
            </button>
            <button type="button" onClick={() => update({ buttonRemap: {} })}>
              Reset Remaps
            </button>
          </div>
          <div className="remap-grid">
            {REMAP_TARGETS.map((btn) => (
              <div key={btn} className="remap-item">
                <span>{btn}</span>
                <span className="muted">→</span>
                <select
                  value={profile.buttonRemap[btn] ?? btn}
                  onChange={(e) => setRemap(btn, e.target.value)}
                >
                  {ALL_BUTTON_NAMES.map((target) => (
                    <option key={target} value={target}>
                      {target}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </section>

        {/* Software Turbo */}
        <section className="card">
          <h2>Software Turbo</h2>
          <p className="muted">
            Repeats selected buttons while held down (applied in Virtual Active mode).
          </p>
          <div className="slider-group">
            <label>
              <span>Turbo Frequency</span>
              <code>{Math.round(profile.turboRateHz)} Hz</code>
            </label>
            <input
              type="range"
              min={4}
              max={25}
              value={Math.round(profile.turboRateHz)}
              onChange={(e) => update({ turboRateHz: Number(e.target.value) })}
            />
          </div>
          <div className="turbo-grid">
            {TURBO_CANDIDATES.map((btn) => {
              const active = profile.turboButtons.includes(btn);
              return (
                <button
                  key={btn}
                  type="button"
                  className={active ? "btn-selected" : ""}
                  onClick={() => toggleTurboButton(btn)}
                >
                  {btn} {active ? "ON" : "OFF"}
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
