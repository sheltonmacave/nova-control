import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { Gamepad2, Settings, SlidersHorizontal } from "lucide-react";
import { AdjustmentsTab } from "./components/AdjustmentsTab";
import { CombosBar } from "./components/CombosBar";
import { ControllerVisualizer } from "./components/ControllerVisualizer";
import { ProfilesPanel } from "./components/ProfilesPanel";
import { SystemTab } from "./components/SystemTab";
import gamesirTextBlack from "./assets/gamesirtext-black.png";
import gamesirTextWhite from "./assets/gamesirtext-white.png";
import { Titlebar } from "./components/Titlebar";
import { Badge, Card } from "./components/ui";
import { Tabs, TabsList, TabsPanel, TabsTab } from "./components/ui/tabs";
import {
  AnchoredToastProvider,
  ToastProvider,
  toastManager,
  type ToastType,
} from "./components/ui/toast";
import { TRANSLATIONS } from "./i18n";
import type {
  AppConfig,
  ControllerProfile,
  ControllerSnapshot,
  DeviceInfo,
  LanguageId,
  ThemeId,
  TransportProbeResult,
  UsbDeviceSummary,
  VirtualPadStatus,
} from "./types/nova";
import "./App.css";

type ActiveTab = "controller" | "adjustments" | "system";

function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("controller");
  const [devices, setDevices] = useState<DeviceInfo[]>([]);
  const [usbDevices, setUsbDevices] = useState<UsbDeviceSummary[]>([]);
  const [snapshot, setSnapshot] = useState<ControllerSnapshot | null>(null);
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [foregroundExe, setForegroundExe] = useState<string | null>(null);
  const [transportProbe, setTransportProbe] = useState<TransportProbeResult | null>(null);
  const [probingTransport, setProbingTransport] = useState<boolean>(false);
  const [autostartEnabled, setAutostartEnabled] = useState<boolean>(false);
  const [vpadStatus, setVpadStatus] = useState<VirtualPadStatus>({
    active: false,
    sourceSlot: 0,
    error: null,
  });
  const [selectedSlot, setSelectedSlot] = useState<number>(0);

  const notify = (title: string, type: ToastType = "default", id?: string, description?: string) => {
    toastManager.add({ id, title, description, type });
  };

  const lang: LanguageId = config?.language === "en" ? "en" : "pt";
  const theme: ThemeId = config?.theme ?? "space-purple";
  const textLogoSrc = theme === "light" ? gamesirTextBlack : gamesirTextWhite;
  const isPt = lang === "pt";
  const t = TRANSLATIONS[lang];

  const activeProfile: ControllerProfile | null = config
    ? config.profiles.find((p) => p.id === config.activeProfileId) ?? config.profiles[0] ?? null
    : null;

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    invoke<AppConfig>("load_config")
      .then((cfg) => setConfig(cfg))
      .catch((err) => notify(`Config error: ${String(err)}`, "error", "cfg-err"));
    invoke<VirtualPadStatus>("get_virtual_pad_status")
      .then((st) => setVpadStatus(st))
      .catch(() => {});
    invoke<boolean>("get_autostart_enabled")
      .then((enabled) => setAutostartEnabled(enabled))
      .catch(() => {});

    const unlistenPromise = listen<AppConfig>("nova:config-updated", (event) => {
      setConfig(event.payload);
      notify(isPt ? "Sincronizado" : "Synced", "success", "tray-sync");
    });

    return () => {
      unlistenPromise.then((unlisten) => unlisten());
    };
  }, [isPt]);

  const persistConfig = async (updatedCfg: AppConfig, message?: string) => {
    setConfig(updatedCfg);
    try {
      await invoke("save_config", { cfg: updatedCfg });
      if (message) notify(message, "success", "save-status");
    } catch (err) {
      notify(`Save error: ${String(err)}`, "error", "save-status");
    }
  };

  useEffect(() => {
    const scan = async () => {
      try {
        const [xinputList, usbList, vp] = await Promise.all([
          invoke<DeviceInfo[]>("scan_devices"),
          invoke<UsbDeviceSummary[]>("scan_usb_devices"),
          invoke<VirtualPadStatus>("get_virtual_pad_status"),
        ]);
        setDevices(xinputList);
        setUsbDevices(usbList);
        setVpadStatus(vp);
        if (xinputList.length > 0 && !xinputList.some((d) => d.slot === selectedSlot)) {
          setSelectedSlot(xinputList[0].slot);
        }
      } catch (err) {
        notify(`Scan error: ${String(err)}`, "error", "scan-err");
      }
    };

    scan();
    const timer = setInterval(scan, 500);
    return () => clearInterval(timer);
  }, [selectedSlot]);

  useEffect(() => {
    const checkForeground = async () => {
      try {
        const exe = await invoke<string | null>("get_foreground_executable");
        setForegroundExe(exe);

        if (!exe || !config || !config.autoSwitchEnabled || exe === "nova-control.exe") {
          return;
        }

        const matched = config.profiles.find(
          (p) => p.executable && p.executable.trim().toLowerCase() === exe
        );
        if (matched && matched.id !== config.activeProfileId) {
          await persistConfig(
            { ...config, activeProfileId: matched.id },
            `${matched.name}`
          );
        }
      } catch {
        // Ignore transient foreground query errors
      }
    };

    checkForeground();
    const timer = setInterval(checkForeground, 1500);
    return () => clearInterval(timer);
  }, [config]);

  useEffect(() => {
    if (devices.length === 0) {
      setSnapshot(null);
      return;
    }

    let cancelled = false;
    const pollInput = async () => {
      try {
        const snap = await invoke<ControllerSnapshot | null>("read_controller_state", {
          slot: selectedSlot,
        });
        if (!cancelled) {
          setSnapshot(snap);
        }
      } catch {
        if (!cancelled) {
          setSnapshot(null);
        }
      }
    };

    pollInput();
    const timer = setInterval(pollInput, 16);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [devices.length, selectedSlot]);

  const pulseVibration = async (left: number, right: number, label: string) => {
    if (!snapshot) return;
    try {
      await invoke("set_vibration", { slot: snapshot.device.slot, left, right });
      setTimeout(async () => {
        await invoke("set_vibration", { slot: snapshot.device.slot, left: 0, right: 0 });
      }, 240);
      notify(`${isPt ? "Vibração" : "Vibration"}: ${label}`, "default", "vib-status");
    } catch (err) {
      notify(`Vibration error: ${String(err)}`, "error", "vib-status");
    }
  };

  const handleSelectVibrationLevel = async (percent: number) => {
    try {
      const updated = await invoke<AppConfig>("set_vibration_level", {
        slot: selectedSlot,
        levelPercent: percent,
      });
      setConfig(updated);
      notify(`${isPt ? "Vibração" : "Vibration"}: ${percent}%`, "success", "vib-status");
    } catch (err) {
      notify(`Vibration error: ${String(err)}`, "error", "vib-status");
    }
  };

  const handleResetProfile = async () => {
    if (!config || !activeProfile) return;
    const reset: ControllerProfile = {
      ...activeProfile,
      leftStickDeadzone: 0.08,
      rightStickDeadzone: 0.08,
      leftStickCurve: 1.0,
      rightStickCurve: 1.0,
      triggerDeadzone: 0.02,
      vibrationScale: 1.0,
      leftVibrationScale: 1.0,
      rightVibrationScale: 1.0,
      buttonRemap: {},
      turboButtons: [],
      turboRateHz: 15.0,
    };
    await saveProfileChange(reset);
    if (devices.length > 0) {
      await invoke("set_vibration", { slot: selectedSlot, left: 0, right: 0 }).catch(() => {});
    }
    notify(isPt ? "Definições repostas" : "Settings reset", "success", "save-status");
  };

  const saveProfileChange = async (updatedProfile: ControllerProfile) => {
    if (!config) return;
    const updatedProfiles = config.profiles.map((p) =>
      p.id === updatedProfile.id ? updatedProfile : p
    );
    await persistConfig({ ...config, profiles: updatedProfiles });
  };

  const handleToggleVirtualPad = async (active: boolean) => {
    try {
      const vp = await invoke<VirtualPadStatus>("set_virtual_pad_active", {
        active,
        slot: selectedSlot,
      });
      setVpadStatus(vp);
      if (config) {
        await persistConfig(
          { ...config, operatingMode: active ? "virtualActive" : "passive" },
          active ? t.virtualActive : t.passive
        );
      }
    } catch (err) {
      notify(`ViGEm error: ${String(err)}`, "error", "vigem-status");
    }
  };

  const handleSelectProfile = (id: string) => {
    if (!config) return;
    const found = config.profiles.find((p) => p.id === id);
    if (!found) return;
    persistConfig({ ...config, activeProfileId: id }, found.name);
  };

  const handleCreateProfile = (name: string, executable: string | null) => {
    if (!config || !activeProfile) return;
    const id = `profile-${Date.now()}`;
    const created: ControllerProfile = {
      ...activeProfile,
      id,
      name,
      executable,
      buttonRemap: { ...activeProfile.buttonRemap },
      turboButtons: [...activeProfile.turboButtons],
    };
    persistConfig(
      { ...config, activeProfileId: id, profiles: [...config.profiles, created] },
      name
    );
  };

  const handleUpdateProfileMeta = (id: string, name: string, executable: string | null) => {
    if (!config) return;
    const updatedProfiles = config.profiles.map((p) =>
      p.id === id ? { ...p, name, executable } : p
    );
    persistConfig({ ...config, profiles: updatedProfiles }, name);
  };

  const handleDuplicateProfile = (id: string) => {
    if (!config) return;
    const src = config.profiles.find((p) => p.id === id);
    if (!src) return;
    const copyId = `profile-${Date.now()}`;
    const copy: ControllerProfile = {
      ...src,
      id: copyId,
      name: `${src.name} (Copy)`,
      executable: null,
      buttonRemap: { ...src.buttonRemap },
      turboButtons: [...src.turboButtons],
    };
    persistConfig({ ...config, profiles: [...config.profiles, copy] }, copy.name);
  };

  const handleDeleteProfile = (id: string) => {
    if (!config || config.profiles.length <= 1 || id === "default") return;
    const remaining = config.profiles.filter((p) => p.id !== id);
    const nextActiveId =
      config.activeProfileId === id ? remaining[0].id : config.activeProfileId;
    persistConfig({ ...config, activeProfileId: nextActiveId, profiles: remaining });
  };

  const handleToggleAutoSwitch = (enabled: boolean) => {
    if (!config) return;
    persistConfig({ ...config, autoSwitchEnabled: enabled });
  };

  const handleToggleAutostart = async (enabled: boolean) => {
    try {
      const result = await invoke<boolean>("set_autostart_enabled", { enabled });
      setAutostartEnabled(result);
    } catch (err) {
      notify(`Autostart error: ${String(err)}`, "error", "autostart-err");
    }
  };

  const handleExportProfiles = () => {
    if (!config) return;
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "nova-control-profiles.json";
    a.click();
    URL.revokeObjectURL(url);
    notify(isPt ? "Perfis exportados (JSON)" : "Profiles exported (JSON)", "success", "export");
  };

  const handleImportProfiles = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<AppConfig>;
      if (!parsed.profiles || !Array.isArray(parsed.profiles) || parsed.profiles.length === 0) {
        notify("Invalid JSON", "error", "import");
        return;
      }
      const nextCfg: AppConfig = {
        operatingMode: parsed.operatingMode === "virtualActive" ? "virtualActive" : "passive",
        activeProfileId:
          parsed.activeProfileId && parsed.profiles.some((p) => p.id === parsed.activeProfileId)
            ? parsed.activeProfileId
            : parsed.profiles[0].id,
        autoSwitchEnabled:
          typeof parsed.autoSwitchEnabled === "boolean" ? parsed.autoSwitchEnabled : true,
        screenshotGesturesEnabled:
          typeof parsed.screenshotGesturesEnabled === "boolean"
            ? parsed.screenshotGesturesEnabled
            : true,
        language: parsed.language === "en" ? "en" : "pt",
        theme: parsed.theme ?? "space-purple",
        profiles: parsed.profiles,
      };
      await persistConfig(nextCfg, `Imported ${nextCfg.profiles.length}`);
    } catch (err) {
      notify(`Import error: ${String(err)}`, "error", "import");
    }
  };

  const handleToggleScreenshotGestures = (enabled: boolean) => {
    if (!config) return;
    persistConfig({ ...config, screenshotGesturesEnabled: enabled });
  };

  const handleTestSave30s = () => {
    invoke("trigger_save_last_30s", { slot: selectedSlot }).catch(() => {});
    notify(isPt ? "Últimos 30 s enviados" : "Last 30 s triggered", "default", "cap", "Win+Alt+G");
  };

  const handleTestToggleRecord = () => {
    invoke("trigger_toggle_record", { slot: selectedSlot }).catch(() => {});
    notify(isPt ? "Gravação alternada" : "Recording toggled", "default", "cap", "Win+Alt+R");
  };

  const handleProbeTransport = async () => {
    if (!snapshot) return;
    setProbingTransport(true);
    notify(isPt ? "A medir cadência..." : "Measuring cadence...", "default", "probe");
    try {
      const res = await invoke<TransportProbeResult>("probe_transport", {
        slot: snapshot.device.slot,
      });
      setTransportProbe(res);
      notify(res.transport, "success", "probe");
    } catch (err) {
      notify(`Probe error: ${String(err)}`, "error", "probe");
    } finally {
      setProbingTransport(false);
    }
  };

  const primaryUsb =
    usbDevices.find((d) => d.pid.toLowerCase() === "0x1040") ?? usbDevices[0] ?? null;
  const isConnected = devices.length > 0;

  return (
    <ToastProvider position="bottom-right">
      <AnchoredToastProvider>
        <Titlebar theme={theme} />
        <main className="container">
          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as ActiveTab)}
          >
            {/* Ultra-clean COSS UI Top Bar with Underline Tabs */}
            <header className="coss-topbar coss-topbar-underline coss-topbar-compact">
              <TabsList variant="underline">
                <TabsTab value="controller">
                  <Gamepad2 size={14} />
                  {isPt ? "Comando" : "Controller"}
                </TabsTab>
                <TabsTab value="adjustments">
                  <SlidersHorizontal size={14} />
                  {isPt ? "Ajustes" : "Adjustments"}
                </TabsTab>
                <TabsTab value="system">
                  <Settings size={14} />
                  {isPt ? "Sistema" : "System"}
                </TabsTab>
              </TabsList>

              <div className="coss-topbar-right">
                <Badge variant={isConnected ? "success" : "warning"}>
                  {isConnected ? t.connected : primaryUsb ? t.standby : t.disconnected}
                </Badge>
              </div>
            </header>

        <TabsPanel value="controller">
          <div className="coss-stack">
            <Card className="nh-main-panel">
              <div className="nh-panel-topbar">
                <div className="nh-slot-bar">
                  <span className={isConnected ? "nh-slot-tab active" : "nh-slot-tab"}>
                    {isConnected ? (
                      <>
                        {`Slot ${selectedSlot + 1} · `}
                        <img
                          src={textLogoSrc}
                          alt="GameSir"
                          className="inline-wordmark"
                          draggable={false}
                        />
                        {` T4 Nova Lite${activeProfile ? ` · ${activeProfile.name}` : ""}`}
                      </>
                    ) : primaryUsb ? (
                      <>
                        <img
                          src={textLogoSrc}
                          alt="GameSir"
                          className="inline-wordmark"
                          draggable={false}
                        />
                        {` T4 Nova Lite · ${primaryUsb.connectionMode}`}
                      </>
                    ) : (
                      t.noDevice
                    )}
                  </span>
                </div>
              </div>

              <ControllerVisualizer
                input={snapshot?.input ?? null}
                battery={snapshot?.device.battery ?? null}
                transportLabel={transportProbe?.transport ?? primaryUsb?.connectionMode ?? null}
                isPt={isPt}
                theme={theme}
                onPulseMotor={pulseVibration}
                onSelectVibrationLevel={handleSelectVibrationLevel}
                vibrationPercent={Math.round((activeProfile?.vibrationScale ?? 1) * 100)}
                connected={isConnected}
              />
            </Card>

            <CombosBar lang={lang} />
          </div>
        </TabsPanel>

        <TabsPanel value="adjustments">
          {activeProfile && config ? (
            <div className="coss-stack">
              <AdjustmentsTab
                lang={lang}
                profile={activeProfile}
                input={snapshot?.input ?? null}
                vpadStatus={vpadStatus}
                screenshotGesturesEnabled={config.screenshotGesturesEnabled ?? true}
                connected={isConnected}
                onChange={saveProfileChange}
                onToggleScreenshotGestures={handleToggleScreenshotGestures}
                onTestSave30s={handleTestSave30s}
                onTestToggleRecord={handleTestToggleRecord}
                onResetProfile={handleResetProfile}
                onToggleVirtualPad={handleToggleVirtualPad}
              />
              <ProfilesPanel
                config={config}
                foregroundExe={foregroundExe}
                autostartEnabled={autostartEnabled}
                onToggleAutostart={handleToggleAutostart}
                onExportProfiles={handleExportProfiles}
                onImportProfiles={handleImportProfiles}
                onToggleAutoSwitch={handleToggleAutoSwitch}
                onSelectProfile={handleSelectProfile}
                onCreateProfile={handleCreateProfile}
                onUpdateProfileMeta={handleUpdateProfileMeta}
                onDuplicateProfile={handleDuplicateProfile}
                onDeleteProfile={handleDeleteProfile}
              />
            </div>
          ) : (
            <Card>
              <p className="muted">Loading...</p>
            </Card>
          )}
        </TabsPanel>

        <TabsPanel value="system">
          <SystemTab
            lang={lang}
            theme={theme}
            autostartEnabled={autostartEnabled}
            primaryUsb={primaryUsb}
            transportProbe={transportProbe}
            probingTransport={probingTransport}
            connected={isConnected}
            onChangeLanguage={(nextLang) =>
              config && persistConfig({ ...config, language: nextLang })
            }
            onChangeTheme={(nextTheme) =>
              config && persistConfig({ ...config, theme: nextTheme })
            }
            onToggleAutostart={handleToggleAutostart}
            onExportProfiles={handleExportProfiles}
            onImportProfiles={handleImportProfiles}
            onProbeTransport={handleProbeTransport}
          />
        </TabsPanel>
          </Tabs>
        </main>
      </AnchoredToastProvider>
    </ToastProvider>
  );
}

export default App;
