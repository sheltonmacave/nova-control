import { getCurrentWindow } from "@tauri-apps/api/window";
import { Minus, Square, X } from "lucide-react";
import gamesirBlack from "../assets/gamesir-black.png";
import gamesirWhite from "../assets/gamesir-white.png";
import type { ThemeId } from "../types/nova";

interface TitlebarProps {
  theme: ThemeId;
}

export function Titlebar({ theme }: TitlebarProps) {
  const logoSrc = theme === "light" ? gamesirBlack : gamesirWhite;

  const handleMinimize = () => {
    getCurrentWindow().minimize().catch(() => {});
  };

  const handleToggleMaximize = () => {
    getCurrentWindow().toggleMaximize().catch(() => {});
  };

  const handleClose = () => {
    getCurrentWindow().close().catch(() => {});
  };

  return (
    <div className="custom-titlebar" data-tauri-drag-region>
      <div className="titlebar-brand" data-tauri-drag-region>
        <img src={logoSrc} alt="GameSir" className="titlebar-logo" draggable={false} />
        <span className="titlebar-name">Nova Control</span>
      </div>

      <div className="titlebar-drag-spacer" data-tauri-drag-region />

      <div className="titlebar-controls">
        <button
          type="button"
          className="titlebar-btn"
          aria-label="Minimize"
          onClick={handleMinimize}
        >
          <Minus size={14} />
        </button>
        <button
          type="button"
          className="titlebar-btn"
          aria-label="Maximize"
          onClick={handleToggleMaximize}
        >
          <Square size={11} />
        </button>
        <button
          type="button"
          className="titlebar-btn close"
          aria-label="Close"
          onClick={handleClose}
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
