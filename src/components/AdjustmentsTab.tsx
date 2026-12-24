import { useState } from "react";
import {
  Camera,
  ChevronDown,
  Gauge,
  History,
  Repeat2,
  RotateCcw,
  SlidersHorizontal,
  Video,
  Zap,
} from "lucide-react";
import { ButtonGlyph } from "./ButtonGlyph";
import { CircularityTest } from "./CircularityTest";
import { Badge, Button, Card, CardHeader, Switch } from "./ui";
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { Slider, SliderValue } from "./ui/slider";
import type { Language } from "../i18n";
import { TRANSLATIONS } from "../i18n";
import type { ControllerProfile, InputSnapshot, VirtualPadStatus } from "../types/nova";
import { ALL_BUTTON_NAMES, TURBO_CANDIDATES } from "../types/nova";

interface AdjustmentsTabProps {
  lang: Language;
  profile: ControllerProfile;
  input: InputSnapshot | null;
  vpadStatus: VirtualPadStatus;
  screenshotGesturesEnabled: boolean;
  connected: boolean;
  onChange: (updated: ControllerProfile) => void;
  onToggleScreenshotGestures: (enabled: boolean) => void;
  onTestSave30s: () => void;
  onTestToggleRecord: () => void;
  onResetProfile: () => void;
  onToggleVirtualPad: (active: boolean) => void;
}

const REMAP_TARGETS = ["A", "B", "X", "Y", "LB", "RB", "Back", "Start", "L3", "R3"];

export function AdjustmentsTab({
  lang,
  profile,
  input,
  vpadStatus,
  screenshotGesturesEnabled,
  connected,
  onChange,
  onToggleScreenshotGestures,
  onTestSave30s,
  onTestToggleRecord,
  onResetProfile,
  onToggleVirtualPad,
}: AdjustmentsTabProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const t = TRANSLATIONS[lang];
  const isPt = lang === "pt";

  const update = (patch: Partial<ControllerProfile>) => {
    onChange({ ...profile, ...patch });
  };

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

  const remapCount = Object.keys(profile.buttonRemap ?? {}).length;
  const turboCount = (profile.turboButtons ?? []).length;

  return (
    <div className="coss-stack">
      {/* Screenshot Button Gestures */}
      <Card>
        <CardHeader
          icon={<Camera size={15} />}
          title={t.captureTitle}
          description={t.captureDesc}
          action={
            <Switch
              checked={screenshotGesturesEnabled}
              onChange={onToggleScreenshotGestures}
              label={t.captureTitle}
            />
          }
        />
        <div className="nh-gesture-list">
          <div className="nh-gesture-row">
            <span className="nh-gesture-glyphs">
              <ButtonGlyph name="Screenshot" size="sm" />
            </span>
            <span>
              {isPt ? "1 clique → Screenshot + 1 pulso curto" : "1 press → Screenshot + 1 short pulse"}
            </span>
          </div>
          <div className="nh-gesture-row">
            <span className="nh-gesture-glyphs">
              <ButtonGlyph name="Screenshot" size="sm" />
              <ButtonGlyph name="Screenshot" size="sm" />
            </span>
            <span>
              {isPt
                ? "Duplo clique → Últimos 30 s (Win+Alt+G) + 2 pulsos"
                : "Double press → Last 30 s (Win+Alt+G) + 2 pulses"}
            </span>
          </div>
          <div className="nh-gesture-row">
            <span className="nh-gesture-glyphs">
              <ButtonGlyph name="Screenshot" size="sm" active />
            </span>
            <span>
              {isPt
                ? "Segurar (0,65 s) → Gravar / Parar (Win+Alt+R) + pulso longo"
                : "Hold (0.65 s) → Record / Stop (Win+Alt+R) + long pulse"}
            </span>
          </div>
        </div>
        <div className="coss-row-actions">
          <Button size="sm" onClick={onTestSave30s}>
            <History size={13} />
            {t.captureTest30s}
          </Button>
          <Button size="sm" onClick={onTestToggleRecord}>
            <Video size={13} />
            {t.captureTestRec}
          </Button>
          <Button size="sm" variant="ghost" onClick={onResetProfile} style={{ marginLeft: "auto" }}>
            <RotateCcw size={13} />
            {t.resetController}
          </Button>
        </div>
      </Card>

      {/* Collapsible Advanced Tuning (keeps screen clean for casual use!) */}
      <Card className="coss-accordion-card">
        <button
          type="button"
          className="coss-accordion-trigger"
          onClick={() => setShowAdvanced((v) => !v)}
        >
          <div className="coss-accordion-left">
            <SlidersHorizontal size={15} />
            <span>
              <strong>{isPt ? "Ajustes Avançados" : "Advanced Tuning"}</strong>
              <span className="coss-card-desc" style={{ marginLeft: 8 }}>
                {isPt
                  ? "Deadzones, curvas, remapping, turbo e circularidade"
                  : "Deadzones, curves, remapping, turbo & circularity"}
              </span>
            </span>
          </div>
          <div className="coss-row-actions">
            {vpadStatus.active && <Badge variant="accent">{t.virtualActive}</Badge>}
            {remapCount > 0 && <Badge>{remapCount} remap</Badge>}
            {turboCount > 0 && <Badge>{turboCount} turbo</Badge>}
            <span className={showAdvanced ? "coss-chevron is-open" : "coss-chevron"}>
              <ChevronDown size={16} />
            </span>
          </div>
        </button>

        <div className={showAdvanced ? "coss-accordion-collapse is-open" : "coss-accordion-collapse"}>
          <div className="coss-accordion-inner">
            <div className="coss-accordion-body">
            {/* Virtual Layer Toggle inside Advanced */}
            <div className="coss-inline-setting">
              <div>
                <strong>{t.vpadTitle}</strong>
                <p className="coss-card-desc">{t.vpadDesc}</p>
                {vpadStatus.error && <p className="error-text">{vpadStatus.error}</p>}
              </div>
              <Switch
                checked={vpadStatus.active}
                disabled={!connected && !vpadStatus.active}
                onChange={onToggleVirtualPad}
                label={t.vpadTitle}
              />
            </div>

            <div className="grid-2" style={{ marginTop: 14 }}>
              {/* Deadzones & Curves */}
              <div className="coss-subpanel">
                <div className="nh-card-head">
                  <h2 className="title-with-icon">
                    <Gauge size={14} />
                    {t.deadzonesTitle}
                  </h2>
                  <div className="nh-inline-presets">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => update({ leftStickCurve: 0.7, rightStickCurve: 0.7 })}
                    >
                      0.7
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => update({ leftStickCurve: 1.0, rightStickCurve: 1.0 })}
                    >
                      1.0
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => update({ leftStickCurve: 1.6, rightStickCurve: 1.6 })}
                    >
                      1.6
                    </Button>
                  </div>
                </div>
                <div className="nh-sliders">
                  <div className="slider-group">
                    <label>
                      <span>{t.leftStickDz}</span>
                      <SliderValue>{Math.round(profile.leftStickDeadzone * 100)}%</SliderValue>
                    </label>
                    <Slider
                      ariaLabel={t.leftStickDz}
                      min={0}
                      max={40}
                      step={1}
                      value={Math.round(profile.leftStickDeadzone * 100)}
                      ticks={[0, 10, 20, 30, 40]}
                      formatTick={(v) => `${v}%`}
                      onValueChange={(val) => update({ leftStickDeadzone: val / 100 })}
                    />
                  </div>
                  <div className="slider-group">
                    <label>
                      <span>{t.leftStickCurve}</span>
                      <SliderValue>{profile.leftStickCurve.toFixed(2)}</SliderValue>
                    </label>
                    <Slider
                      ariaLabel={t.leftStickCurve}
                      min={50}
                      max={250}
                      step={5}
                      value={Math.round(profile.leftStickCurve * 100)}
                      ticks={[50, 100, 150, 200, 250]}
                      formatTick={(v) => (v / 100).toFixed(1)}
                      onValueChange={(val) => update({ leftStickCurve: val / 100 })}
                    />
                  </div>
                  <div className="slider-group">
                    <label>
                      <span>{t.rightStickDz}</span>
                      <SliderValue>{Math.round(profile.rightStickDeadzone * 100)}%</SliderValue>
                    </label>
                    <Slider
                      ariaLabel={t.rightStickDz}
                      min={0}
                      max={40}
                      step={1}
                      value={Math.round(profile.rightStickDeadzone * 100)}
                      ticks={[0, 10, 20, 30, 40]}
                      formatTick={(v) => `${v}%`}
                      onValueChange={(val) => update({ rightStickDeadzone: val / 100 })}
                    />
                  </div>
                  <div className="slider-group">
                    <label>
                      <span>{t.rightStickCurve}</span>
                      <SliderValue>{profile.rightStickCurve.toFixed(2)}</SliderValue>
                    </label>
                    <Slider
                      ariaLabel={t.rightStickCurve}
                      min={50}
                      max={250}
                      step={5}
                      value={Math.round(profile.rightStickCurve * 100)}
                      ticks={[50, 100, 150, 200, 250]}
                      formatTick={(v) => (v / 100).toFixed(1)}
                      onValueChange={(val) => update({ rightStickCurve: val / 100 })}
                    />
                  </div>
                  <div className="slider-group" style={{ marginBottom: 0 }}>
                    <label>
                      <span>{t.triggerDz}</span>
                      <SliderValue>{Math.round(profile.triggerDeadzone * 100)}%</SliderValue>
                    </label>
                    <Slider
                      ariaLabel={t.triggerDz}
                      min={0}
                      max={30}
                      step={1}
                      value={Math.round(profile.triggerDeadzone * 100)}
                      ticks={[0, 10, 20, 30]}
                      formatTick={(v) => `${v}%`}
                      onValueChange={(val) => update({ triggerDeadzone: val / 100 })}
                    />
                  </div>
                </div>
              </div>

              {/* Remapping + Turbo */}
              <div className="coss-stack">
                <div className="coss-subpanel">
                  <div className="nh-card-head">
                    <h2 className="title-with-icon">
                      <Repeat2 size={14} />
                      {t.remapTitle}
                    </h2>
                    <div className="nh-inline-presets">
                      <Button size="sm" variant="ghost" onClick={() => applySwap("A", "B")}>
                        <ButtonGlyph name="A" size="sm" />↔<ButtonGlyph name="B" size="sm" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => applySwap("X", "Y")}>
                        <ButtonGlyph name="X" size="sm" />↔<ButtonGlyph name="Y" size="sm" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => update({ buttonRemap: {} })}
                      >
                        Reset
                      </Button>
                    </div>
                  </div>
                  <div className="remap-grid">
                    {REMAP_TARGETS.map((btn) => {
                      const currentTarget = profile.buttonRemap[btn] ?? btn;
                      return (
                        <div key={btn} className="remap-item">
                          <ButtonGlyph name={btn} size="sm" />
                          <span className="muted">→</span>
                          <Select
                            value={currentTarget}
                            onValueChange={(val) => setRemap(btn, val)}
                          >
                            <SelectTrigger className="remap-select-trigger">
                              <SelectValue>
                                <ButtonGlyph name={currentTarget} size="sm" />
                              </SelectValue>
                            </SelectTrigger>
                            <SelectPopup align="right" className="remap-select-popup">
                              {ALL_BUTTON_NAMES.map((target) => (
                                <SelectItem key={target} value={target}>
                                  <span className="btn-with-icon">
                                    <ButtonGlyph name={target} size="sm" />
                                    {target}
                                  </span>
                                </SelectItem>
                              ))}
                            </SelectPopup>
                          </Select>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="coss-subpanel">
                  <div className="nh-card-head">
                    <h2 className="title-with-icon">
                      <Zap size={14} />
                      {t.turboTitle}
                    </h2>
                    <code className="nh-mono-tag">{Math.round(profile.turboRateHz)} Hz</code>
                  </div>
                  <div className="slider-group">
                    <Slider
                      ariaLabel={t.turboFreq}
                      min={4}
                      max={25}
                      step={1}
                      value={Math.round(profile.turboRateHz)}
                      ticks={[4, 10, 15, 20, 25]}
                      formatTick={(v) => `${v}`}
                      onValueChange={(val) => update({ turboRateHz: val })}
                    />
                  </div>
                  <div className="nh-seg-bar turbo-bar">
                    {TURBO_CANDIDATES.map((btn) => {
                      const active = profile.turboButtons.includes(btn);
                      return (
                        <button
                          key={btn}
                          type="button"
                          className={
                            active ? "nh-seg-btn active nh-glyph-btn" : "nh-seg-btn nh-glyph-btn"
                          }
                          onClick={() => toggleTurboButton(btn)}
                        >
                          <ButtonGlyph name={btn} size="sm" active={active} />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            <div style={{ marginTop: 14 }}>
              <CircularityTest input={input} />
            </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
