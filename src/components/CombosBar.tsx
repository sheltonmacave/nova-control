import type { Language } from "../i18n";

interface CombosBarProps {
  lang: Language;
}

function Pill({ label, tilt = 0 }: { label: string; tilt?: number }) {
  return (
    <span
      className="combo-pill"
      style={tilt ? { transform: `rotate(${tilt}deg)` } : undefined}
    >
      {label}
    </span>
  );
}

export function CombosBar({ lang }: CombosBarProps) {
  const isPt = lang === "pt";

  return (
    <section className="card combos-card">
      <h2>{isPt ? "Combinações de botões" : "Button combinations"}</h2>
      <div className="combos-grid">
        {/* 1. Vibration */}
        <div className="combo-item">
          <strong>{isPt ? "Intensidade da Vibração" : "Vibration Intensity"}</strong>
          <div className="combo-glyphs">
            <Pill label="M" />
            <span className="combo-plus">+</span>
            <svg width="38" height="38" viewBox="0 0 40 40" className="combo-dpad">
              <path
                d="M15,4 h10 v11 h11 v10 h-11 v11 h-10 v-11 h-11 v-10 h11 z"
                fill="none"
                stroke="var(--controller-accent)"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              <polygon points="20,8 17,12 23,12" fill="var(--controller-accent)" />
              <polygon points="20,32 17,28 23,28" fill="var(--controller-accent)" />
            </svg>
          </div>
          <span className="combo-desc">
            {isPt ? "Aumenta ou reduz o nível." : "Raises or lowers intensity."}
          </span>
        </div>

        {/* 2. Connection Mode */}
        <div className="combo-item">
          <strong>{isPt ? "Modo de Conexão" : "Connection Mode"}</strong>
          <span className="combo-hint">{isPt ? "segure por 2 s" : "hold for 2 s"}</span>
          <div className="combo-glyphs">
            <Pill label="View" tilt={60} />
            <span className="combo-plus">+</span>
            <Pill label="Menu" tilt={-60} />
          </div>
          <span className="combo-desc">
            {isPt ? "Alterna o modo do controle." : "Switches receiver/wired mode."}
          </span>
        </div>

        {/* 3. Zero Deadzone */}
        <div className="combo-item">
          <strong>{isPt ? "Zona Morta dos Sticks" : "Stick Deadzone"}</strong>
          <span className="combo-hint">{isPt ? "segure por 2 s" : "hold for 2 s"}</span>
          <div className="combo-glyphs">
            <Pill label="M" />
            <span className="combo-plus">+</span>
            <span className="combo-circle">LS</span>
            <span className="combo-plus">/</span>
            <span className="combo-circle">RS</span>
          </div>
          <span className="combo-desc">
            {isPt ? "Alterna a zona morta zero." : "Toggles zero deadzone."}
          </span>
        </div>

        {/* 4. ABXY Swap */}
        <div className="combo-item">
          <strong>{isPt ? "Alternar Layout ABXY" : "Swap ABXY Layout"}</strong>
          <span className="combo-hint">{isPt ? "segure por 2 s" : "hold for 2 s"}</span>
          <div className="combo-glyphs">
            <Pill label="M" />
            <span className="combo-plus">+</span>
            <span className="combo-circle">A</span>
          </div>
          <span className="combo-desc">
            {isPt ? "Troca A ↔ B e X ↔ Y." : "Swaps A ↔ B and X ↔ Y."}
          </span>
        </div>

        {/* 5. Turbo */}
        <div className="combo-item">
          <strong>Turbo</strong>
          <div className="combo-glyphs">
            <Pill label="M" />
            <span className="combo-plus">+</span>
            <div className="combo-turbo-cluster">
              <div className="combo-mini-row">
                <span className="combo-tiny">LT</span>
                <span className="combo-tiny">LB</span>
                <span className="combo-tiny">RB</span>
                <span className="combo-tiny">RT</span>
              </div>
              <span className="combo-tiny-sub">A B X Y</span>
            </div>
          </div>
          <span className="combo-desc">
            {isPt ? "Liga ou desliga a repetição." : "Toggles repeat fire (20 Hz)."}
          </span>
        </div>
      </div>
    </section>
  );
}
