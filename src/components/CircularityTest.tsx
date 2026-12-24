import { useEffect, useState } from "react";
import type { InputSnapshot } from "../types/nova";
import { normalizeAxis } from "../utils/xinput";

const SECTORS = 36;

interface CircularityTestProps {
  input: InputSnapshot | null;
}

function emptySectors(): number[] {
  return Array.from({ length: SECTORS }, () => 0);
}

function computeAvgError(sectors: number[]): number | null {
  const filled = sectors.filter((r) => r >= 0.65);
  if (filled.length < 6) return null;
  const errSum = filled.reduce((acc, r) => acc + Math.abs(r - 1.0), 0);
  return (errSum / filled.length) * 100;
}

function buildPolygonPoints(sectors: number[], cx: number, cy: number, radius: number): string {
  return sectors
    .map((r, i) => {
      const angle = (i / SECTORS) * Math.PI * 2;
      const clampedR = Math.min(1.2, r);
      const px = cx + Math.cos(angle) * clampedR * radius;
      const py = cy - Math.sin(angle) * clampedR * radius;
      return `${px.toFixed(1)},${py.toFixed(1)}`;
    })
    .join(" ");
}

function CircularityDial({
  label,
  sectors,
  x,
  y,
}: {
  label: string;
  sectors: number[];
  x: number;
  y: number;
}) {
  const avgErr = computeAvgError(sectors);
  const covered = sectors.filter((r) => r >= 0.65).length;
  const size = 136;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 50;
  const dotX = cx + x * radius;
  const dotY = cy - y * radius;
  const points = buildPolygonPoints(sectors, cx, cy, radius);

  return (
    <div className="circ-dial">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={cx} cy={cy} r={radius} fill="var(--pad-surface)" stroke="var(--pad-detail)" strokeWidth="1.2" />
        <circle
          cx={cx}
          cy={cy}
          r={radius * 0.5}
          fill="none"
          stroke="var(--pad-detail)"
          opacity="0.35"
          strokeDasharray="3 3"
        />
        <line x1={cx - radius} y1={cy} x2={cx + radius} y2={cy} stroke="var(--pad-detail)" opacity="0.5" />
        <line x1={cx} y1={cy - radius} x2={cx} y2={cy + radius} stroke="var(--pad-detail)" opacity="0.5" />
        {covered > 2 && (
          <polygon
            points={points}
            fill="var(--accent-soft)"
            stroke="var(--controller-accent)"
            strokeWidth="1.5"
          />
        )}
        <circle cx={dotX} cy={dotY} r="4" fill="var(--controller-accent)" />
      </svg>
      <div className="circ-meta">
        <strong>{label}</strong>
        <span>
          Avg Error:{" "}
          <code>{avgErr !== null ? `${avgErr.toFixed(1)}%` : "—"}</code>
        </span>
        <span className="mini-label">
          Coverage: {Math.round((covered / SECTORS) * 100)}%
        </span>
      </div>
    </div>
  );
}

export function CircularityTest({ input }: CircularityTestProps) {
  const [recording, setRecording] = useState(false);
  const [leftSectors, setLeftSectors] = useState<number[]>(emptySectors);
  const [rightSectors, setRightSectors] = useState<number[]>(emptySectors);

  const lx = input ? normalizeAxis(input.thumbLx) : 0;
  const ly = input ? normalizeAxis(input.thumbLy) : 0;
  const rx = input ? normalizeAxis(input.thumbRx) : 0;
  const ry = input ? normalizeAxis(input.thumbRy) : 0;

  useEffect(() => {
    if (!recording || !input) return;

    const record = (x: number, y: number, prev: number[]): number[] => {
      const r = Math.hypot(x, y);
      if (r < 0.25) return prev;
      let angle = Math.atan2(y, x);
      if (angle < 0) angle += Math.PI * 2;
      const idx = Math.floor((angle / (Math.PI * 2)) * SECTORS) % SECTORS;
      if (r <= prev[idx]) return prev;
      const next = prev.slice();
      next[idx] = r;
      return next;
    };

    setLeftSectors((prev) => record(lx, ly, prev));
    setRightSectors((prev) => record(rx, ry, prev));
  }, [recording, input, lx, ly, rx, ry]);

  const handleReset = () => {
    setLeftSectors(emptySectors());
    setRightSectors(emptySectors());
  };

  return (
    <div className="card nh-section-card">
      <div className="nh-card-head">
        <h2>Stick Circularity Test</h2>
        <div className="header-right">
          <button
            type="button"
            className={recording ? "nh-state-pill on clickable" : "btn-primary"}
            onClick={() => setRecording((v) => !v)}
          >
            {recording ? "Pause" : "Start Test"}
          </button>
          <button type="button" onClick={handleReset}>
            Reset
          </button>
        </div>
      </div>
      <p className="mini-label circ-hint">
        Click <strong>Start Test</strong> and slowly rotate both analog sticks around their full
        outer edge to measure circularity error.
      </p>
      <div className="circ-row">
        <CircularityDial label="Left Stick" sectors={leftSectors} x={lx} y={ly} />
        <CircularityDial label="Right Stick" sectors={rightSectors} x={rx} y={ry} />
      </div>
    </div>
  );
}
