import {
  Battery,
  BatteryLow,
  BatteryMedium,
  Cable,
  ChevronLeft,
  ChevronRight,
  Radio,
  Vibrate,
  Waves,
} from "lucide-react";
import gamesirBlack from "../assets/gamesir-black.png";
import gamesirWhite from "../assets/gamesir-white.png";
import gamesirTextBlack from "../assets/gamesirtext-black.png";
import gamesirTextWhite from "../assets/gamesirtext-white.png";
import { Slider, SliderValue } from "./ui/slider";
import type { BatteryInfo, InputSnapshot, ThemeId } from "../types/nova";
import { isPressed, normalizeAxis, normalizeTrigger, XINPUT_BUTTONS } from "../utils/xinput";

interface ControllerVisualizerProps {
  input: InputSnapshot | null;
  battery?: BatteryInfo | null;
  transportLabel?: string | null;
  isPt?: boolean;
  theme?: ThemeId;
  onPulseMotor?: (left: number, right: number, label: string) => void;
  onSelectVibrationLevel?: (pct: number) => void;
  vibrationPercent?: number;
  connected?: boolean;
}

function StickRadar({
  x,
  y,
  pressed,
}: {
  x: number;
  y: number;
  pressed: boolean;
}) {
  const size = 96;
  const cx = size / 2;
  const cy = size / 2;
  const r = 42;
  const px = cx + x * (r - 5);
  const py = cy - y * (r - 5);

  return (
    <div className="radar-wrap">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="var(--pad-surface)"
          stroke="var(--pad-detail)"
          strokeWidth="1.2"
        />
        <line x1={cx - r} y1={cy} x2={cx + r} y2={cy} stroke="var(--pad-detail)" strokeWidth="0.9" opacity="0.65" />
        <line x1={cx} y1={cy - r} x2={cx} y2={cy + r} stroke="var(--pad-detail)" strokeWidth="0.9" opacity="0.65" />
        <circle
          cx={px}
          cy={py}
          r={pressed ? 4.8 : 3.6}
          fill={pressed ? "var(--stick-dot)" : "var(--controller-accent)"}
        />
      </svg>
      <code className="radar-coords">
        X {x.toFixed(3)} &nbsp;Y {y.toFixed(3)}
      </code>
    </div>
  );
}

export function ControllerVisualizer({
  input,
  battery,
  transportLabel,
  isPt = true,
  theme = "space-purple",
  onPulseMotor,
  onSelectVibrationLevel,
  vibrationPercent = 100,
  connected = false,
}: ControllerVisualizerProps) {
  const logoSrc = theme === "light" ? gamesirBlack : gamesirWhite;
  const textLogoSrc = theme === "light" ? gamesirTextBlack : gamesirTextWhite;
  const mask = input?.buttons ?? 0;
  const lt = input ? normalizeTrigger(input.leftTrigger) : 0;
  const rt = input ? normalizeTrigger(input.rightTrigger) : 0;
  const lx = input ? normalizeAxis(input.thumbLx) : 0;
  const ly = input ? normalizeAxis(input.thumbLy) : 0;
  const rx = input ? normalizeAxis(input.thumbRx) : 0;
  const ry = input ? normalizeAxis(input.thumbRy) : 0;

  const tiles: { label: string; value: number }[] = [
    { label: "A", value: isPressed(mask, XINPUT_BUTTONS.A) ? 1 : 0 },
    { label: "B", value: isPressed(mask, XINPUT_BUTTONS.B) ? 1 : 0 },
    { label: "X", value: isPressed(mask, XINPUT_BUTTONS.X) ? 1 : 0 },
    { label: "Y", value: isPressed(mask, XINPUT_BUTTONS.Y) ? 1 : 0 },
    { label: "LB", value: isPressed(mask, XINPUT_BUTTONS.LEFT_SHOULDER) ? 1 : 0 },
    { label: "RB", value: isPressed(mask, XINPUT_BUTTONS.RIGHT_SHOULDER) ? 1 : 0 },
    { label: "LT", value: lt },
    { label: "RT", value: rt },
    { label: "LS", value: isPressed(mask, XINPUT_BUTTONS.LEFT_THUMB) ? 1 : 0 },
    { label: "RS", value: isPressed(mask, XINPUT_BUTTONS.RIGHT_THUMB) ? 1 : 0 },
    { label: "View", value: isPressed(mask, XINPUT_BUTTONS.BACK) ? 1 : 0 },
    { label: "Menu", value: isPressed(mask, XINPUT_BUTTONS.START) ? 1 : 0 },
    { label: "↑", value: isPressed(mask, XINPUT_BUTTONS.DPAD_UP) ? 1 : 0 },
    { label: "↓", value: isPressed(mask, XINPUT_BUTTONS.DPAD_DOWN) ? 1 : 0 },
    { label: "←", value: isPressed(mask, XINPUT_BUTTONS.DPAD_LEFT) ? 1 : 0 },
    { label: "→", value: isPressed(mask, XINPUT_BUTTONS.DPAD_RIGHT) ? 1 : 0 },
  ];

  const lsPressed = isPressed(mask, XINPUT_BUTTONS.LEFT_THUMB);
  const rsPressed = isPressed(mask, XINPUT_BUTTONS.RIGHT_THUMB);
  const lbPressed = isPressed(mask, XINPUT_BUTTONS.LEFT_SHOULDER);
  const rbPressed = isPressed(mask, XINPUT_BUTTONS.RIGHT_SHOULDER);
  const backPressed = isPressed(mask, XINPUT_BUTTONS.BACK);
  const startPressed = isPressed(mask, XINPUT_BUTTONS.START);
  const dUp = isPressed(mask, XINPUT_BUTTONS.DPAD_UP);
  const dDown = isPressed(mask, XINPUT_BUTTONS.DPAD_DOWN);
  const dLeft = isPressed(mask, XINPUT_BUTTONS.DPAD_LEFT);
  const dRight = isPressed(mask, XINPUT_BUTTONS.DPAD_RIGHT);
  const btnA = isPressed(mask, XINPUT_BUTTONS.A);
  const btnB = isPressed(mask, XINPUT_BUTTONS.B);
  const btnX = isPressed(mask, XINPUT_BUTTONS.X);
  const btnY = isPressed(mask, XINPUT_BUTTONS.Y);

  const batteryLevel = battery?.levelValue ?? null;
  const batteryBars = batteryLevel !== null ? Math.max(0, Math.min(4, batteryLevel + 1)) : 0;
  const motorIntensity = Math.round(65535 * (vibrationPercent / 100));

  const isUsb = transportLabel?.toLowerCase().includes("usb") ?? false;

  return (
    <div className="nh-command-center">
      {/* LEFT: 4x4 Tile Grid + Dual Stick Radars + Inline Vibration */}
      <div className="nh-left-col">
        <div className="nh-tile-grid">
          {tiles.map((tile) => {
            const active = tile.value > 0.01;
            return (
              <div
                key={tile.label}
                className={active ? "nh-tile active" : "nh-tile"}
                style={
                  active && tile.value < 1
                    ? {
                        background: `linear-gradient(90deg, var(--active-surface) ${tile.value * 100}%, var(--surface) ${tile.value * 100}%)`,
                      }
                    : undefined
                }
              >
                <span className="nh-tile-label">{tile.label}</span>
                <span className="nh-tile-val">{tile.value.toFixed(2)}</span>
              </div>
            );
          })}
        </div>

        <div className="nh-radars-row">
          <StickRadar x={lx} y={ly} pressed={lsPressed} />
          <StickRadar x={rx} y={ry} pressed={rsPressed} />
        </div>

        {/* Inline Vibration Controls */}
        <div className="nh-vib-block">
          <div className="nh-vib-head">
            <span>{isPt ? "Vibração" : "Vibration"}</span>
            <SliderValue>{vibrationPercent}%</SliderValue>
          </div>
          <Slider
            ariaLabel={isPt ? "Vibração" : "Vibration"}
            min={0}
            max={100}
            step={25}
            value={vibrationPercent}
            ticks={[0, 25, 50, 75, 100]}
            formatTick={(v) => `${v}%`}
            onValueChange={(val) => onSelectVibrationLevel?.(val)}
          />
          <div className="nh-vib-btns">
            <button
              type="button"
              className="btn-with-icon vib-icon-btn"
              disabled={!connected}
              onClick={() => onPulseMotor?.(motorIntensity, 0, isPt ? "Esquerdo" : "Left")}
            >
              <ChevronLeft size={14} />
              {isPt ? "Esquerdo" : "Left"}
            </button>
            <button
              type="button"
              className="btn-with-icon vib-icon-btn"
              disabled={!connected}
              onClick={() => onPulseMotor?.(0, motorIntensity, isPt ? "Direito" : "Right")}
            >
              <ChevronRight size={14} />
              {isPt ? "Direito" : "Right"}
            </button>
            <button
              type="button"
              className="btn-with-icon vib-icon-btn"
              disabled={!connected}
              onClick={() =>
                onPulseMotor?.(motorIntensity, motorIntensity, isPt ? "Ambos" : "Both")
              }
            >
              <Vibrate size={13} />
              {isPt ? "Ambos" : "Both"}
            </button>
            <button
              type="button"
              className="btn-with-icon vib-icon-btn"
              disabled={!connected}
              onClick={() => onSelectVibrationLevel?.(vibrationPercent)}
            >
              <Waves size={13} />
              {isPt ? "Pulso 3×" : "Pulse 3×"}
            </button>
          </div>
        </div>
      </div>

      {/* RIGHT: Connection & Battery Pills + Minimalist Line-Art Controller SVG */}
      <div className="nh-right-col">
        <div className="nh-status-strip">
          <div className="nh-status-pill">
            <span className="muted">{isPt ? "Conexão:" : "Connection:"}</span>
            <span className="nh-conn-badge">
              {isUsb ? <Cable size={14} /> : <Radio size={14} />}
            </span>
          </div>
          <div className="nh-status-pill">
            <span className="muted">{isPt ? "Bateria:" : "Battery:"}</span>
            <span className="nh-bat-cell-wrap" title={battery?.level ?? "Unknown"}>
              {batteryBars <= 1 ? (
                <BatteryLow size={15} />
              ) : batteryBars === 2 ? (
                <BatteryMedium size={15} />
              ) : (
                <Battery size={15} />
              )}
              <span className="nh-bat-blocks">
                {[1, 2, 3, 4].map((b) => (
                  <span
                    key={b}
                    className={b <= batteryBars ? "nh-bat-block on" : "nh-bat-block"}
                  />
                ))}
              </span>
            </span>
          </div>
        </div>

        <svg
          className="nh-controller-svg"
          viewBox="0 0 560 420"
          role="img"
          aria-label="GameSir T4 Nova Lite"
        >
          <defs>
            <clipPath id="ltClip">
              <path d="M 134,8 C 134,-2 143,-9 154,-9 C 165,-9 174,-2 174,8 C 176,16 177,28 176,36 Q 176,40 172,40 L 136,40 Q 132,40 132,36 C 131,28 132,16 134,8 Z" />
            </clipPath>
            <clipPath id="rtClip">
              <path d="M 386,8 C 386,-2 395,-9 406,-9 C 417,-9 426,-2 426,8 C 428,16 429,28 428,36 Q 428,40 424,40 L 388,40 Q 384,40 384,36 C 383,28 384,16 386,8 Z" />
            </clipPath>
          </defs>

          <g transform="translate(0, 14)">
            {/* Left & Right Analog Triggers (fill bottom-to-top) */}
            <g transform="translate(0, -4)">
              <path
                d="M 134,8 C 134,-2 143,-9 154,-9 C 165,-9 174,-2 174,8 C 176,16 177,28 176,36 Q 176,40 172,40 L 136,40 Q 132,40 132,36 C 131,28 132,16 134,8 Z"
                fill="var(--pad-surface)"
              />
              {lt > 0 && (
                <rect
                  x="130"
                  y={40 - 49 * lt}
                  width="48"
                  height={49 * lt}
                  fill="var(--active)"
                  clipPath="url(#ltClip)"
                />
              )}
              <path
                d="M 134,8 C 134,-2 143,-9 154,-9 C 165,-9 174,-2 174,8 C 176,16 177,28 176,36 Q 176,40 172,40 L 136,40 Q 132,40 132,36 C 131,28 132,16 134,8 Z"
                fill="none"
                stroke="var(--controller-accent)"
                strokeWidth="1.55"
                strokeLinejoin="round"
              />
              <text
                x="154"
                y="24"
                textAnchor="middle"
                className={lt >= 0.55 ? "nh-svg-text ink" : "nh-svg-text"}
                fontSize="13.5"
              >
                LT
              </text>

              <path
                d="M 386,8 C 386,-2 395,-9 406,-9 C 417,-9 426,-2 426,8 C 428,16 429,28 428,36 Q 428,40 424,40 L 388,40 Q 384,40 384,36 C 383,28 384,16 386,8 Z"
                fill="var(--pad-surface)"
              />
              {rt > 0 && (
                <rect
                  x="382"
                  y={40 - 49 * rt}
                  width="48"
                  height={49 * rt}
                  fill="var(--active)"
                  clipPath="url(#rtClip)"
                />
              )}
              <path
                d="M 386,8 C 386,-2 395,-9 406,-9 C 417,-9 426,-2 426,8 C 428,16 429,28 428,36 Q 428,40 424,40 L 388,40 Q 384,40 384,36 C 383,28 384,16 386,8 Z"
                fill="none"
                stroke="var(--controller-accent)"
                strokeWidth="1.55"
                strokeLinejoin="round"
              />
              <text
                x="406"
                y="24"
                textAnchor="middle"
                className={rt >= 0.55 ? "nh-svg-text ink" : "nh-svg-text"}
                fontSize="13.5"
              >
                RT
              </text>

              {/* Bumpers LB / RB */}
              <path
                d="M 135,46 L 173,46 Q 177,46 177,50 C 177,58 174,64 169,66 C 161,68 147,68 139,66 C 134,64 131,58 131,50 Q 131,46 135,46 Z"
                fill={lbPressed ? "var(--active)" : "var(--pad-surface)"}
                stroke="var(--controller-accent)"
                strokeWidth="1.45"
                strokeLinejoin="round"
              />
              <text
                x="154"
                y="59.5"
                textAnchor="middle"
                className={lbPressed ? "nh-svg-text ink" : "nh-svg-text"}
                fontSize="10.5"
              >
                LB
              </text>

              <path
                d="M 387,46 L 425,46 Q 429,46 429,50 C 429,58 426,64 421,66 C 413,68 399,68 391,66 C 386,64 383,58 383,50 Q 383,46 387,46 Z"
                fill={rbPressed ? "var(--active)" : "var(--pad-surface)"}
                stroke="var(--controller-accent)"
                strokeWidth="1.45"
                strokeLinejoin="round"
              />
              <text
                x="406"
                y="59.5"
                textAnchor="middle"
                className={rbPressed ? "nh-svg-text ink" : "nh-svg-text"}
                fontSize="10.5"
              >
                RB
              </text>
            </g>

            {/* Main Line-Art Body Shell (exact NovaHub silhouette!) */}
            <path
              d="M 157,69 C 112,68 90,93 75,135 C 52,188 22,294 37,340 C 43,372 61,396 78,386 C 101,373 126,338 149,320 C 165,309 185,306 210,306 L 350,306 C 375,306 395,309 411,320 C 434,338 459,373 482,386 C 499,396 517,372 523,340 C 538,294 508,188 485,135 C 470,93 448,68 403,69 Z"
              fill="var(--pad-body)"
              stroke="var(--controller-accent)"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />

            {/* Subtle Center Panel Seam */}
            <path
              d="M 185,69 L 215,138 Q 220,160 240,161 L 320,161 Q 340,160 345,138 L 375,69"
              fill="none"
              stroke="var(--pad-detail)"
              strokeWidth="1.35"
              strokeLinejoin="round"
            />

            {/* GAMESIR wordmark */}
            <image
              href={textLogoSrc}
              x="226"
              y="168"
              width="108"
              height="30"
              preserveAspectRatio="xMidYMid meet"
              opacity="0.92"
            />

            {/* View (tilted pill) */}
            <g transform="translate(220, 109) rotate(65)">
              <rect
                x="-20"
                y="-8.5"
                width="40"
                height="17"
                rx="6"
                fill={backPressed ? "var(--active)" : "var(--pad-surface)"}
                stroke="var(--controller-accent)"
                strokeWidth="1.45"
              />
              <rect
                x="-6"
                y="-4"
                width="7"
                height="6"
                fill="none"
                stroke={backPressed ? "var(--active-ink)" : "var(--controller-accent)"}
                strokeWidth="1.15"
              />
              <rect
                x="-1"
                y="-1"
                width="7"
                height="6"
                fill="none"
                stroke={backPressed ? "var(--active-ink)" : "var(--controller-accent)"}
                strokeWidth="1.15"
              />
            </g>

            {/* Menu (tilted pill) */}
            <g transform="translate(340, 109) rotate(-65)">
              <rect
                x="-20"
                y="-8.5"
                width="40"
                height="17"
                rx="6"
                fill={startPressed ? "var(--active)" : "var(--pad-surface)"}
                stroke="var(--controller-accent)"
                strokeWidth="1.45"
              />
              <line
                x1="-6"
                y1="-4"
                x2="6"
                y2="-4"
                stroke={startPressed ? "var(--active-ink)" : "var(--controller-accent)"}
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              <line
                x1="-6"
                y1="0"
                x2="6"
                y2="0"
                stroke={startPressed ? "var(--active-ink)" : "var(--controller-accent)"}
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              <line
                x1="-6"
                y1="4"
                x2="6"
                y2="4"
                stroke={startPressed ? "var(--active-ink)" : "var(--controller-accent)"}
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            </g>

            {/* Home button */}
            <g transform="translate(280, 101)">
              <circle
                r="20"
                fill="var(--pad-surface)"
                stroke="var(--controller-accent)"
                strokeWidth="1.55"
              />
              <image
                href={logoSrc}
                x="-13"
                y="-13"
                width="26"
                height="26"
                preserveAspectRatio="xMidYMid meet"
              />
            </g>

            {/* Screenshot pill */}
            <rect
              x="260"
              y="135.5"
              width="40"
              height="17"
              rx="6"
              fill="var(--pad-surface)"
              stroke="var(--controller-accent)"
              strokeWidth="1.45"
            />
            <circle cx="280" cy="144" r="3" fill="var(--controller-accent)" />

            {/* M button */}
            <rect
              x="260"
              y="277"
              width="40"
              height="17"
              rx="6"
              fill="var(--pad-surface)"
              stroke="var(--controller-accent)"
              strokeWidth="1.45"
            />
            <text x="280" y="289" textAnchor="middle" className="nh-svg-text" fontSize="10">
              M
            </text>

            {/* Left Stick (orange accent ring in Space Purple / Orange!) */}
            <g transform="translate(135, 168)">
              <circle r="38" fill="var(--pad-surface)" stroke="var(--stick-ring)" strokeWidth="2.2" />
              <g transform={`translate(${lx * 14}, ${-ly * 14})`}>
                <circle
                  r="23"
                  fill={lsPressed ? "var(--active)" : "var(--pad-surface)"}
                  stroke="var(--controller-accent)"
                  strokeWidth="1.5"
                />
                <text
                  y="4.5"
                  textAnchor="middle"
                  className={lsPressed ? "nh-svg-text ink" : "nh-svg-text"}
                  fontSize="12.5"
                >
                  LS
                </text>
              </g>
            </g>

            {/* Right Stick */}
            <g transform="translate(351, 250)">
              <circle r="38" fill="var(--pad-surface)" stroke="var(--stick-ring)" strokeWidth="2.2" />
              <g transform={`translate(${rx * 14}, ${-ry * 14})`}>
                <circle
                  r="23"
                  fill={rsPressed ? "var(--active)" : "var(--pad-surface)"}
                  stroke="var(--controller-accent)"
                  strokeWidth="1.5"
                />
                <text
                  y="4.5"
                  textAnchor="middle"
                  className={rsPressed ? "nh-svg-text ink" : "nh-svg-text"}
                  fontSize="12.5"
                >
                  RS
                </text>
              </g>
            </g>

            {/* D-Pad Cross */}
            <g transform="translate(207, 250) scale(0.74)">
              <path
                d="M -12,-45 L 12,-45 Q 18,-45 18,-38 L 18,-18 L 38,-18 Q 45,-18 45,-11 L 45,11 Q 45,18 38,18 L 18,18 L 18,38 Q 18,45 11,45 L -11,45 Q -18,45 -18,38 L -18,18 L -38,18 Q -45,18 -45,11 L -45,-11 Q -45,-18 -38,-18 L -18,-18 L -18,-38 Q -18,-45 -12,-45 Z"
                fill="var(--pad-surface)"
                stroke="var(--controller-accent)"
                strokeWidth="1.8"
              />
              {dUp && (
                <path
                  d="M -17,-18 L 17,-18 L 17,-38 Q 17,-44 11,-44 L -11,-44 Q -17,-44 -17,-38 Z"
                  fill="var(--active)"
                />
              )}
              {dDown && (
                <path
                  d="M -17,18 L 17,18 L 17,38 Q 17,44 11,44 L -11,44 Q -17,44 -17,38 Z"
                  fill="var(--active)"
                />
              )}
              {dLeft && (
                <path
                  d="M -18,-17 L -38,-17 Q -44,-17 -44,-11 L -44,11 Q -44,17 -38,17 L -18,17 Z"
                  fill="var(--active)"
                />
              )}
              {dRight && (
                <path
                  d="M 18,-17 L 38,-17 Q 44,-17 44,-11 L 44,11 Q 44,17 38,17 L 18,17 Z"
                  fill="var(--active)"
                />
              )}
              <polygon
                points="0,-34 -4,-28 4,-28"
                fill={dUp ? "var(--active-ink)" : "var(--controller-accent)"}
              />
              <polygon
                points="0,34 -4,28 4,28"
                fill={dDown ? "var(--active-ink)" : "var(--controller-accent)"}
              />
              <polygon
                points="-34,0 -28,-4 -28,4"
                fill={dLeft ? "var(--active-ink)" : "var(--controller-accent)"}
              />
              <polygon
                points="34,0 28,-4 28,4"
                fill={dRight ? "var(--active-ink)" : "var(--controller-accent)"}
              />
            </g>

            {/* Face Buttons ABXY */}
            <g>
              <circle
                cx="426"
                cy="141"
                r="17"
                fill={btnY ? "var(--active)" : "var(--pad-surface)"}
                stroke="var(--controller-accent)"
                strokeWidth="1.45"
              />
              <text
                x="426"
                y="146"
                textAnchor="middle"
                className={btnY ? "nh-svg-text ink" : "nh-svg-text"}
                fontSize="14.5"
              >
                Y
              </text>

              <circle
                cx="397"
                cy="170"
                r="17"
                fill={btnX ? "var(--active)" : "var(--pad-surface)"}
                stroke="var(--controller-accent)"
                strokeWidth="1.45"
              />
              <text
                x="397"
                y="175"
                textAnchor="middle"
                className={btnX ? "nh-svg-text ink" : "nh-svg-text"}
                fontSize="14.5"
              >
                X
              </text>

              <circle
                cx="455"
                cy="170"
                r="17"
                fill={btnB ? "var(--active)" : "var(--pad-surface)"}
                stroke="var(--controller-accent)"
                strokeWidth="1.45"
              />
              <text
                x="455"
                y="175"
                textAnchor="middle"
                className={btnB ? "nh-svg-text ink" : "nh-svg-text"}
                fontSize="14.5"
              >
                B
              </text>

              <circle
                cx="426"
                cy="199"
                r="17"
                fill={btnA ? "var(--active)" : "var(--pad-surface)"}
                stroke="var(--controller-accent)"
                strokeWidth="1.45"
              />
              <text
                x="426"
                y="204"
                textAnchor="middle"
                className={btnA ? "nh-svg-text ink" : "nh-svg-text"}
                fontSize="14.5"
              >
                A
              </text>
            </g>
          </g>
        </svg>
      </div>
    </div>
  );
}
