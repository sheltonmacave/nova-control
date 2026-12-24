import { BatteryCharging, CircleDot, Compass, Keyboard } from "lucide-react";
import { ButtonComboGlyphs, ButtonGlyph } from "./ButtonGlyph";
import type { Language } from "../i18n";
import { TRANSLATIONS } from "../i18n";

interface ShortcutItem {
  tokens: (string | "+" | "/")[];
  note?: { pt: string; en: string };
  pt: string;
  en: string;
}

const SHORTCUTS: ShortcutItem[] = [
  {
    tokens: ["M", "+", "D-Pad"],
    pt: "Ajustar vibração interna em 5 níveis (Desligado, 25%, 50%, 75%, 100%). Guardado após reiniciar.",
    en: "Adjust built-in vibration intensity (Off, 25%, 50%, 75%, 100%). Saved after restart.",
  },
  {
    tokens: ["M", "+", "A", "/", "B", "/", "X", "/", "Y"],
    note: { pt: "ou LB / RB / LT / RT", en: "or LB / RB / LT / RT" },
    pt: "Ativar/desativar Turbo nativo (20 Hz). O indicador pisca 2× a vermelho ao ativar. Guardado após reiniciar.",
    en: "Toggle native Turbo (20 Hz). Indicator flashes red twice when set. Saved after restart.",
  },
  {
    tokens: ["M", "+", "M"],
    note: { pt: "duplo clique", en: "double click" },
    pt: "Limpar todos os Turbos ativos de uma vez.",
    en: "Clear all active native Turbo assignments.",
  },
  {
    tokens: ["Menu", "+", "View"],
    note: { pt: "segurar 2 s", en: "hold 2 s" },
    pt: "Apenas em modo Dongle/Cabo: alternar entre XInput, NS Pro e Android. (Segurar Home 10 s repõe deteção automática.)",
    en: "Receiver/Wired mode only: switch between XInput, NS Pro, and Android. (Hold Home 10 s to restore auto-detection.)",
  },
  {
    tokens: ["M", "+", "A"],
    note: { pt: "segurar 2 s", en: "hold 2 s" },
    pt: "Trocar disposição A ↔ B e X ↔ Y. Guardado após reiniciar.",
    en: "Swap A ↔ B and X ↔ Y button layout. Saved after restart.",
  },
  {
    tokens: ["M", "+", "L3", "/", "R3"],
    note: { pt: "segurar 2 s", en: "hold 2 s" },
    pt: "Ligar/desligar Deadzone Zero no analógico esquerdo ou direito. Guardado após reiniciar.",
    en: "Toggle Zero Deadzone mode on left or right stick. Saved after restart.",
  },
  {
    tokens: ["Home"],
    note: { pt: "segurar 5 s", en: "hold 5 s" },
    pt: "Desligar o comando manualmente.",
    en: "Power off the controller manually.",
  },
  {
    tokens: ["Home", "+", "X"],
    note: { pt: "desligado", en: "powered off" },
    pt: "Modo recetor 2.4 GHz (LED verde — dongle USB / XInput).",
    en: "2.4 GHz receiver mode (green LED — USB dongle / XInput).",
  },
  {
    tokens: ["Screenshot", "+", "Home"],
    note: { pt: "segurar 3 s", en: "hold 3 s" },
    pt: "Forçar modo de emparelhamento (útil para re-emparelhar com o dongle).",
    en: "Force pairing mode (useful for re-pairing with the dongle).",
  },
  {
    tokens: ["Home", "+", "B", "/", "Y", "/", "A"],
    note: { pt: "desligado", en: "powered off" },
    pt: "Bluetooth: B = DS4 (azul), Y = Switch/NS Pro (vermelho), A = Android (amarelo).",
    en: "Bluetooth: B = DS4 (blue), Y = Switch/NS Pro (red), A = Android (yellow).",
  },
];

const CHARGING_LEDS: { hex: string; range: string }[] = [
  { hex: "#ef4444", range: "0% – 25%" },
  { hex: "#f97316", range: "25% – 50%" },
  { hex: "#eab308", range: "50% – 75%" },
  { hex: "#22c55e", range: "75% – 90%" },
  { hex: "#16a34a", range: "90% – 100%" },
];

const MODE_LEDS: { hex: string; mode: string; platform: string }[] = [
  { hex: "#22c55e", mode: "Receiver (2.4G)", platform: "Windows 7/10+, Android 8.0+" },
  { hex: "#3b82f6", mode: "DS4 (BT)", platform: "Windows 7/10+, iOS 13+" },
  { hex: "#ef4444", mode: "NS Pro (BT)", platform: "Nintendo Switch" },
  { hex: "#eab308", mode: "Android (BT)", platform: "Android 8.0+" },
];

interface ShortcutsGuideProps {
  lang: Language;
}

export function ShortcutsGuide({ lang }: ShortcutsGuideProps) {
  const t = TRANSLATIONS[lang];
  const isPt = lang === "pt";

  return (
    <div className="nh-stack">
      <section className="card nh-section-card">
        <div className="nh-card-head">
          <h2 className="title-with-icon">
            <Keyboard size={15} />
            {t.shortcutsTitle}
          </h2>
        </div>
        <p className="muted" style={{ marginTop: 0, fontSize: "0.82rem" }}>
          {t.shortcutsSubtitle}
        </p>
        <div className="shortcuts-table">
          <div className="shortcuts-row shortcuts-head">
            <span>{t.shortcutColCombo}</span>
            <span>{t.shortcutColAction}</span>
          </div>
          {SHORTCUTS.map((item, idx) => (
            <div key={idx} className="shortcuts-row">
              <div className="shortcut-glyph-cell">
                <ButtonComboGlyphs tokens={item.tokens} />
                {item.note && (
                  <span className="combo-hint" style={{ marginTop: 2 }}>
                    {isPt ? item.note.pt : item.note.en}
                  </span>
                )}
              </div>
              <span>{isPt ? item.pt : item.en}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="grid-2">
        <section className="card nh-section-card">
          <div className="nh-card-head">
            <h2 className="title-with-icon">
              <Compass size={15} />
              {isPt ? "Calibração Manual & Reset" : "Manual Calibration & Reset"}
            </h2>
          </div>
          <ol className="guide-steps">
            <li className="guide-step-inline">
              <span>{isPt ? "Segura" : "Hold"}</span>
              <ButtonComboGlyphs tokens={["View", "+", "Home", "+", "Menu"]} />
              <span>
                {isPt
                  ? "até piscar devagar a branco."
                  : "until Home blinks white slowly."}
              </span>
            </li>
            <li className="guide-step-inline">
              <span>{isPt ? "Prime" : "Press"}</span>
              <ButtonGlyph name="LT" size="sm" />
              <ButtonGlyph name="RT" size="sm" />
              <span>
                {isPt
                  ? "até ao fim 3× e roda os analógicos 3×."
                  : "fully 3× and rotate both sticks 3×."}
              </span>
            </li>
            <li className="guide-step-inline">
              <span>{isPt ? "Carrega em" : "Press"}</span>
              <ButtonGlyph name="A" size="sm" />
              <span>
                {isPt ? "para concluir (branco fixo)." : "to finish (solid white)."}
              </span>
            </li>
          </ol>
          <p className="muted" style={{ marginBottom: 0, fontSize: "0.82rem" }}>
            <strong>{isPt ? "Reset de hardware:" : "Hardware reset:"}</strong>{" "}
            {isPt
              ? "Usa um clipe no pequeno furo circular na traseira do comando para forçar o desligamento caso deixe de responder."
              : "Use a paperclip inside the small round hole on the back of the controller to force power off if unresponsive."}
          </p>
        </section>

        <section className="card nh-section-card">
          <div className="nh-card-head">
            <h2 className="title-with-icon">
              <BatteryCharging size={15} />
              {isPt ? "Bateria (LED) & Auto-Sleep" : "Battery (LED) & Auto-Sleep"}
            </h2>
          </div>
          <p className="mini-label" style={{ marginTop: 0 }}>
            {isPt
              ? "Cores do botão Home ao carregar (desligado):"
              : "Home LED colors while charging (powered off):"}
          </p>
          <div className="led-list">
            {CHARGING_LEDS.map((l) => (
              <div key={l.range} className="led-item">
                <span className="led-dot" style={{ background: l.hex }} />
                <span>{l.range}</span>
              </div>
            ))}
          </div>
          <p className="muted" style={{ marginTop: 12, marginBottom: 4, fontSize: "0.82rem" }}>
            <strong>{isPt ? "Alerta bateria baixa:" : "Low battery warning:"}</strong>{" "}
            {isPt
              ? "abaixo de 10%, o LED pisca a laranja 2× por segundo."
              : "below 10%, the Home LED flashes orange twice per second."}
          </p>
          <p className="muted" style={{ margin: 0, fontSize: "0.82rem" }}>
            <strong>Auto-sleep:</strong>{" "}
            {isPt
              ? "10 min inativo (ligado) · 1 min (emparelhamento) · 3 min (reconexão sem ligação)."
              : "10 min idle (connected) · 1 min (pairing) · 3 min (reconnecting)."}
          </p>
        </section>
      </div>

      <section className="card nh-section-card">
        <div className="nh-card-head">
          <h2 className="title-with-icon">
            <CircleDot size={15} />
            {isPt ? "Cores do LED Home por Modo" : "Home Button LED by Mode"}
          </h2>
        </div>
        <div className="led-grid">
          {MODE_LEDS.map((m) => (
            <div key={m.mode} className="led-card">
              <span className="led-dot" style={{ background: m.hex }} />
              <div>
                <strong>{m.mode}</strong>
                <div className="mini-label">{m.platform}</div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
