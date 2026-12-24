import { useId } from "react";

interface SliderProps {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onValueChange: (value: number) => void;
  ariaLabel?: string;
  disabled?: boolean;
  /** Optional tick values rendered under the track (COSS UI scale style). */
  ticks?: number[];
  /** Optional formatter for tick labels. */
  formatTick?: (value: number) => string;
  /** Show tick labels only every Nth tick (default 1 = all). */
  tickLabelStep?: number;
}

export function Slider({
  value,
  min = 0,
  max = 100,
  step = 1,
  onValueChange,
  ariaLabel,
  disabled = false,
  ticks,
  formatTick = (v) => String(v),
  tickLabelStep = 1,
}: SliderProps) {
  const id = useId();
  const range = Math.max(0.0001, max - min);
  const pct = Math.max(0, Math.min(100, ((value - min) / range) * 100));

  return (
    <div className={disabled ? "coss-slider-wrap is-disabled" : "coss-slider-wrap"}>
      <div className="coss-slider-control">
        <div className="coss-slider-track">
          <div className="coss-slider-range" style={{ width: `${pct}%` }} />
        </div>
        <div className="coss-slider-thumb" style={{ left: `${pct}%` }} />
        <input
          id={id}
          type="range"
          className="coss-slider-input"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={disabled}
          aria-label={ariaLabel}
          onChange={(e) => onValueChange(Number(e.target.value))}
        />
      </div>

      {ticks && ticks.length > 0 && (
        <div className="coss-slider-ticks" role="group" aria-label={ariaLabel}>
          {ticks.map((tick, idx) => {
            const showLabel = idx % tickLabelStep === 0;
            return (
              <span key={tick} className="coss-slider-tick">
                <span
                  className={
                    showLabel ? "coss-slider-tick-mark major" : "coss-slider-tick-mark"
                  }
                />
                <span
                  className={
                    showLabel ? "coss-slider-tick-label" : "coss-slider-tick-label hidden"
                  }
                >
                  {formatTick(tick)}
                </span>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function SliderValue({ children }: { children: React.ReactNode }) {
  return <code className="coss-slider-value">{children}</code>;
}
