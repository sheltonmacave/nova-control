import type { InputSnapshot } from "../types/nova";
import {
  getPressedButtonLabels,
  isPressed,
  normalizeAxis,
  normalizeTrigger,
  XINPUT_BUTTONS,
} from "../utils/xinput";

interface ControllerVisualizerProps {
  input: InputSnapshot | null;
}

function StickPad({
  label,
  x,
  y,
  pressed,
}: {
  label: string;
  x: number;
  y: number;
  pressed: boolean;
}) {
  const nx = normalizeAxis(x);
  const ny = normalizeAxis(y);
  // Invert Y for screen coordinates (up is negative in CSS)
  const dotX = 50 + nx * 38;
  const dotY = 50 - ny * 38;

  return (
    <div className="stick-widget">
      <div className={pressed ? "stick-ring stick-pressed" : "stick-ring"}>
        <div className="stick-crosshair-h" />
        <div className="stick-crosshair-v" />
        <div
          className={pressed ? "stick-dot active" : "stick-dot"}
          style={{ left: `${dotX}%`, top: `${dotY}%` }}
        />
      </div>
      <div className="stick-label">
        <span>{label}</span>
        <code>
          {nx.toFixed(2)}, {ny.toFixed(2)}
        </code>
      </div>
    </div>
  );
}

export function ControllerVisualizer({ input }: ControllerVisualizerProps) {
  const mask = input?.buttons ?? 0;
  const lt = input ? normalizeTrigger(input.leftTrigger) : 0;
  const rt = input ? normalizeTrigger(input.rightTrigger) : 0;
  const pressedLabels = getPressedButtonLabels(mask);

  return (
    <div className="visualizer">
      {/* Triggers & Bumpers */}
      <div className="shoulder-row">
        <div className="shoulder-side">
          <div className="trigger-bar-wrap">
            <span className="mini-label">
              LT <code>{Math.round(lt * 100)}%</code>
            </span>
            <div className="trigger-track">
              <div className="trigger-fill" style={{ width: `${lt * 100}%` }} />
            </div>
          </div>
          <div className={isPressed(mask, XINPUT_BUTTONS.LEFT_SHOULDER) ? "pill-btn active" : "pill-btn"}>
            LB
          </div>
        </div>

        <div className="menu-row">
          <div className={isPressed(mask, XINPUT_BUTTONS.BACK) ? "pill-btn small active" : "pill-btn small"}>
            Back
          </div>
          <div className={isPressed(mask, XINPUT_BUTTONS.START) ? "pill-btn small active" : "pill-btn small"}>
            Start
          </div>
        </div>

        <div className="shoulder-side right">
          <div className="trigger-bar-wrap">
            <span className="mini-label">
              RT <code>{Math.round(rt * 100)}%</code>
            </span>
            <div className="trigger-track">
              <div className="trigger-fill" style={{ width: `${rt * 100}%` }} />
            </div>
          </div>
          <div className={isPressed(mask, XINPUT_BUTTONS.RIGHT_SHOULDER) ? "pill-btn active" : "pill-btn"}>
            RB
          </div>
        </div>
      </div>

      {/* Main controls */}
      <div className="controls-main">
        <StickPad
          label="LS"
          x={input?.thumbLx ?? 0}
          y={input?.thumbLy ?? 0}
          pressed={isPressed(mask, XINPUT_BUTTONS.LEFT_THUMB)}
        />

        <div className="dpad">
          <div className={isPressed(mask, XINPUT_BUTTONS.DPAD_UP) ? "dpad-key up active" : "dpad-key up"}>
            ▲
          </div>
          <div className={isPressed(mask, XINPUT_BUTTONS.DPAD_LEFT) ? "dpad-key left active" : "dpad-key left"}>
            ◀
          </div>
          <div className="dpad-center" />
          <div className={isPressed(mask, XINPUT_BUTTONS.DPAD_RIGHT) ? "dpad-key right active" : "dpad-key right"}>
            ▶
          </div>
          <div className={isPressed(mask, XINPUT_BUTTONS.DPAD_DOWN) ? "dpad-key down active" : "dpad-key down"}>
            ▼
          </div>
        </div>

        <div className="face-buttons">
          <div className={isPressed(mask, XINPUT_BUTTONS.Y) ? "face-key y active" : "face-key y"}>Y</div>
          <div className={isPressed(mask, XINPUT_BUTTONS.X) ? "face-key x active" : "face-key x"}>X</div>
          <div className={isPressed(mask, XINPUT_BUTTONS.B) ? "face-key b active" : "face-key b"}>B</div>
          <div className={isPressed(mask, XINPUT_BUTTONS.A) ? "face-key a active" : "face-key a"}>A</div>
        </div>

        <StickPad
          label="RS"
          x={input?.thumbRx ?? 0}
          y={input?.thumbRy ?? 0}
          pressed={isPressed(mask, XINPUT_BUTTONS.RIGHT_THUMB)}
        />
      </div>

      {/* Active input pills */}
      <div className="active-inputs-bar">
        <span className="mini-label">Active:</span>
        {pressedLabels.length === 0 ? (
          <span className="muted">None</span>
        ) : (
          pressedLabels.map((lbl) => (
            <span key={lbl} className="input-chip">
              {lbl}
            </span>
          ))
        )}
        <code className="packet-code">
          pkt:{input?.packetNumber ?? 0} | 0x{mask.toString(16).padStart(4, "0")}
        </code>
      </div>
    </div>
  );
}
