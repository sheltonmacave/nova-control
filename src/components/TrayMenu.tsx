import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import {
  Check,
  ExternalLink,
  Power,
  Shield,
  Vibrate,
} from "lucide-react";
import gamesirBlack from "../assets/gamesir-black.png";
import gamesirWhite from "../assets/gamesir-white.png";
import type { AppConfig, DeviceInfo, OperatingMode } from "../types/nova";

const VIB_PRESETS = [0, 25, 50, 75, 100];

export function TrayMenu() {
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [connected, setConnected] = useState<boolean>(false);

  const theme = config?.theme ?? "space-purple";
  const isPt = config?.language !== "en";
  const logoSrc = theme === "light" ? gamesirBlack : gamesirWhite;

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.body.classList.add("tray-body");
    return () => {
      document.body.classList.remove("tray-body");
    };
  }, [theme]);

  useEffect(() => {
    const refresh = () => {
      invoke<AppConfig>("load_config").then(setConfig).catch(() => {});
      invoke<DeviceInfo[]>("scan_devices")
        .then((list) => setConnected(list.length > 0))
        .catch(() => {});
    };

    refresh();
    const timer = setInterval(refresh, 1500);
    const unlisten = listen<AppConfig>("nova:config-updated", (ev) => {
      setConfig(ev.payload);
    });

    return () => {
      clearInterval(timer);
      unlisten.then((fn) => fn());
    };
  }, []);

  const activeProfile = config
    ? config.profiles.find((p) => p.id === config.activeProfileId) ?? config.profiles[0]
    : null;
  const vibPct = Math.round((activeProfile?.vibrationScale ?? 1) * 100);

  const setMode = async (mode: OperatingMode) => {
    if (!config) return;
    const next: AppConfig = { ...config, operatingMode: mode };
    setConfig(next);
    if (mode === "virtualActive") {
      await invoke("set_virtual_pad_active", { active: true, slot: 0 }).catch(() => {});
    } else {
      await invoke("set_virtual_pad_active", { active: false, slot: 0 }).catch(() => {});
    }
    await invoke("save_config", { cfg: next }).catch(() => {});
  };

  const setVibration = async (pct: number) => {
    const updated = await invoke<AppConfig>("set_vibration_level", {
      slot: 0,
      levelPercent: pct,
    }).catch(() => null);
    if (updated) setConfig(updated);
  };

  const selectProfile = async (id: string) => {
    if (!config) return;
    const next: AppConfig = { ...config, activeProfileId: id };
    setConfig(next);
    await invoke("save_config", { cfg: next }).catch(() => {});
  };

  return (
    <div className="tray-popup">
      <div className="tray-header">
        <div className="tray-brand">
          <img src={logoSrc} alt="GameSir" className="tray-logo" draggable={false} />
          <span>Nova Control</span>
        </div>
        <span className={connected ? "tray-status on" : "tray-status"}>
          {connected ? (isPt ? "Ligado" : "Online") : "Standby"}
        </span>
      </div>

      <button
        type="button"
        className="tray-action-row"
        onClick={() => invoke("show_main_window").catch(() => {})}
      >
        <ExternalLink size={14} />
        <span>{isPt ? "Abrir Nova Control" : "Open Nova Control"}</span>
      </button>

      <div className="tray-divider" />

      <div className="tray-section">
        <div className="tray-section-label">
          <Shield size={12} />
          {isPt ? "Modo" : "Mode"}
        </div>
        <div className="tray-seg">
          <button
            type="button"
            className={config?.operatingMode === "passive" ? "tray-seg-btn active" : "tray-seg-btn"}
            onClick={() => setMode("passive")}
          >
            {isPt ? "Passivo" : "Passive"}
          </button>
          <button
            type="button"
            className={
              config?.operatingMode === "virtualActive" ? "tray-seg-btn active" : "tray-seg-btn"
            }
            onClick={() => setMode("virtualActive")}
          >
            Virtual
          </button>
        </div>
      </div>

      <div className="tray-section">
        <div className="tray-section-label">
          <Vibrate size={12} />
          {isPt ? "Vibração" : "Vibration"}
          <code className="tray-vib-val">{vibPct}%</code>
        </div>
        <div className="tray-vib-grid">
          {VIB_PRESETS.map((pct) => (
            <button
              key={pct}
              type="button"
              className={vibPct === pct ? "tray-vib-btn active" : "tray-vib-btn"}
              onClick={() => setVibration(pct)}
            >
              {pct}
            </button>
          ))}
        </div>
      </div>

      {config && config.profiles.length > 0 && (
        <div className="tray-section">
          <div className="tray-section-label">{isPt ? "Perfis" : "Profiles"}</div>
          <div className="tray-profiles-list">
            {config.profiles.map((p) => {
              const active = p.id === config.activeProfileId;
              return (
                <button
                  key={p.id}
                  type="button"
                  className={active ? "tray-profile-row active" : "tray-profile-row"}
                  onClick={() => selectProfile(p.id)}
                >
                  <span>{p.name}</span>
                  {active && <Check size={13} />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="tray-divider" />

      <button
        type="button"
        className="tray-action-row danger"
        onClick={() => invoke("quit_app").catch(() => {})}
      >
        <Power size={14} />
        <span>{isPt ? "Sair" : "Quit"}</span>
      </button>
    </div>
  );
}
