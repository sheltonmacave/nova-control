import gamesirBlack from "../assets/gamesir-black.png";
import gamesirWhite from "../assets/gamesir-white.png";

interface ButtonGlyphProps {
  name: string;
  size?: "sm" | "md";
  active?: boolean;
}

/**
 * Minimalist line-art button glyph matching the Explorer SVG controller style.
 */
export function ButtonGlyph({ name, size = "md", active = false }: ButtonGlyphProps) {
  const key = name.trim().toLowerCase();
  const cls = `btn-glyph btn-glyph-${size}${active ? " active" : ""}`;

  // View / Back (overlapping squares)
  if (key === "view" || key === "back") {
    return (
      <span className={`${cls} glyph-pill`} title="View">
        <svg width="14" height="12" viewBox="0 0 16 14" fill="none">
          <rect x="2" y="2" width="7" height="6" stroke="currentColor" strokeWidth="1.4" />
          <rect x="7" y="6" width="7" height="6" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      </span>
    );
  }

  // Menu / Start (3 horizontal lines)
  if (key === "menu" || key === "start") {
    return (
      <span className={`${cls} glyph-pill`} title="Menu">
        <svg width="14" height="12" viewBox="0 0 16 14" fill="none">
          <line x1="2.5" y1="3" x2="13.5" y2="3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="2.5" y1="7" x2="13.5" y2="7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="2.5" y1="11" x2="13.5" y2="11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </span>
    );
  }

  // Home button (GameSir logo matching active theme)
  if (key === "home") {
    const isLight =
      typeof document !== "undefined" &&
      document.documentElement.getAttribute("data-theme") === "light";
    return (
      <span className={`${cls} glyph-circle`} title="Home">
        <img
          src={isLight ? gamesirBlack : gamesirWhite}
          alt="Home"
          className="glyph-home-img"
          draggable={false}
        />
      </span>
    );
  }

  // Screenshot button (pill with dot)
  if (key === "screenshot") {
    return (
      <span className={`${cls} glyph-pill`} title="Screenshot">
        <svg width="14" height="10" viewBox="0 0 16 10" fill="none">
          <circle cx="8" cy="5" r="2.2" fill="currentColor" />
        </svg>
      </span>
    );
  }

  // D-Pad cross
  if (key === "d-pad" || key === "dpad") {
    return (
      <span className={`${cls} glyph-dpad`} title="D-Pad">
        <svg width="18" height="18" viewBox="0 0 40 40">
          <path
            d="M15,4 h10 v11 h11 v10 h-11 v11 h-10 v-11 h-11 v-10 h11 z"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <polygon points="20,8 16.5,13 23.5,13" fill="currentColor" />
          <polygon points="20,32 16.5,27 23.5,27" fill="currentColor" />
        </svg>
      </span>
    );
  }

  // Directional arrows
  if (key === "up" || key === "▲") {
    return <span className={`${cls} glyph-circle`}>▲</span>;
  }
  if (key === "down" || key === "▼") {
    return <span className={`${cls} glyph-circle`}>▼</span>;
  }
  if (key === "left" || key === "◀") {
    return <span className={`${cls} glyph-circle`}>◀</span>;
  }
  if (key === "right" || key === "▶") {
    return <span className={`${cls} glyph-circle`}>▶</span>;
  }

  // Analog stick click (concentric double ring)
  if (key === "ls" || key === "rs" || key === "l3" || key === "r3") {
    return <span className={`${cls} glyph-stick`}>{name.toUpperCase()}</span>;
  }

  // Face buttons A/B/X/Y
  if (key === "a" || key === "b" || key === "x" || key === "y") {
    return <span className={`${cls} glyph-circle`}>{name.toUpperCase()}</span>;
  }

  // Bumpers / Triggers / M
  if (key === "lt" || key === "rt") {
    return <span className={`${cls} glyph-trigger`}>{name.toUpperCase()}</span>;
  }
  if (key === "lb" || key === "rb" || key === "m") {
    return <span className={`${cls} glyph-pill`}>{name.toUpperCase()}</span>;
  }

  return <span className={`${cls} glyph-pill`}>{name}</span>;
}

/** Renders a sequence of button tokens separated by `+` or `/`. */
export function ButtonComboGlyphs({ tokens }: { tokens: (string | "+" | "/")[] }) {
  return (
    <span className="combo-glyph-seq">
      {tokens.map((tok, idx) =>
        tok === "+" || tok === "/" ? (
          <span key={idx} className="combo-plus">
            {tok}
          </span>
        ) : (
          <ButtonGlyph key={idx} name={tok} size="sm" />
        )
      )}
    </span>
  );
}
