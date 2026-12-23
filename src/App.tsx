import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { ControlPanel } from "./components/ControlPanel";
import { ControllerVisualizer } from "./components/ControllerVisualizer";
import { ProfilesPanel } from "./components/ProfilesPanel";
import type {
  AppConfig,
  ControllerProfile,
  ControllerSnapshot,
  DeviceInfo,
  UsbDeviceSummary,
  VirtualPadStatus,
} from "./types/nova";
import "./App.css";

type ActiveTab = "explorer" | "controls" | "profiles";

function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("explorer");
  const [devices, setDevices] = useState<DeviceInfo[]>([]);
  const [usbDevices, setUsbDevices] = useState<UsbDeviceSummary[]>([]);
  const [snapshot, setSnapshot] = useState<ControllerSnapshot | null>(null);
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [foregroundExe, setForegroundExe] = useState<string | null>(null);
  const [vpadStatus, setVpadStatus] = useState<VirtualPadStatus>({
    active: false,
    sourceSlot: 0,
    error: null,
  });
  const [showProcessed, setShowProcessed] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<string>("Ready");
  const [selectedSlot, setSelectedSlot] = useState<number>(0);

  const activeProfile: ControllerProfile | null = config
    ? config.profiles.find((p) => p.id === config.activeProfileId) ?? config.profiles[0] ?? null
    : null;

  useEffect(() => {
    invoke<AppConfig>("load_config")
      .then((cfg) => setConfig(cfg))
      .catch((err) => setStatusMsg(`Config error: ${String(err)}`));
    invoke<VirtualPadStatus>("get_virtual_pad_status")
      .then((st) => setVpadStatus(st))
      .catch(() => {});
  }, []);

  const persistConfig = async (updatedCfg: AppConfig, message?: string) => {
    setConfig(updatedCfg);
    try {
      await invoke("save_config", { cfg: updatedCfg });
      if (message) setStatusMsg(message);
    } catch (err) {
      setStatusMsg(`Save error: ${String(err)}`);
    }
  };

  // Poll USB/HID, XInput presence & virtual pad status every 500 ms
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
        setStatusMsg(`Scan error: ${String(err)}`);
      }
    };

    scan();
    const timer = setInterval(scan, 500);
    return () => clearInterval(timer);
  }, [selectedSlot]);

  // Poll foreground executable for automatic profile switching (~1.5 s)
  useEffect(() => {
    const checkForeground = async () => {
      try {
        const exe = await invoke<string | null>("get_foreground_executable");
        setForegroundExe(exe);

        if (
          !exe ||
          !config ||
          !config.autoSwitchEnabled ||
          exe === "nova-control.exe"
        ) {
          return;
        }

        const matched = config.profiles.find(
          (p) => p.executable && p.executable.trim().toLowerCase() === exe
        );
        if (matched && matched.id !== config.activeProfileId) {
          await persistConfig(
            { ...config, activeProfileId: matched.id },
            `Auto-switched: ${matched.name}`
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

  // Fast 60 Hz polling for live inputs when an XInput device is connected
  useEffect(() => {
    if (devices.length === 0) {
      setSnapshot(null);
      return;
    }

    let cancelled = false;
    const pollInput = async () => {
      try {
        const snap =
          showProcessed && activeProfile
            ? await invoke<ControllerSnapshot | null>("preview_processed_state", {
                slot: selectedSlot,
                profile: activeProfile,
              })
            : await invoke<ControllerSnapshot | null>("read_controller_state", {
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
  }, [devices.length, selectedSlot, showProcessed, activeProfile]);

  const pulseVibration = async (left: number, right: number, label: string) => {
    if (!snapshot) return;
    try {
      setStatusMsg(`Testing ${label}...`);
      await invoke("set_vibration", { slot: snapshot.device.slot, left, right });
      setTimeout(async () => {
        await invoke("set_vibration", { slot: snapshot.device.slot, left: 0, right: 0 });
        setStatusMsg(`${label} OK`);
      }, 240);
    } catch (err) {
      setStatusMsg(`Vibration error: ${String(err)}`);
    }
  };

  const stopVibration = async () => {
    if (!snapshot) return;
    try {
      await invoke("set_vibration", { slot: snapshot.device.slot, left: 0, right: 0 });
      setStatusMsg("Vibration stopped");
    } catch (err) {
      setStatusMsg(`Stop error: ${String(err)}`);
    }
  };

  const saveProfileChange = async (updatedProfile: ControllerProfile) => {
    if (!config) return;
    const updatedProfiles = config.profiles.map((p) =>
      p.id === updatedProfile.id ? updatedProfile : p
    );
    await persistConfig({ ...config, profiles: updatedProfiles }, "Profile saved");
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
          active ? "Virtual pad started" : "Virtual pad stopped"
        );
      }
    } catch (err) {
      setStatusMsg(`Virtual pad error: ${String(err)}`);
    }
  };

  const handleSelectProfile = (id: string) => {
    if (!config) return;
    const found = config.profiles.find((p) => p.id === id);
    if (!found) return;
    persistConfig({ ...config, activeProfileId: id }, `Active: ${found.name}`);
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
      {
        ...config,
        activeProfileId: id,
        profiles: [...config.profiles, created],
      },
      `Created: ${name}`
    );
  };

  const handleUpdateProfileMeta = (id: string, name: string, executable: string | null) => {
    if (!config) return;
    const updatedProfiles = config.profiles.map((p) =>
      p.id === id ? { ...p, name, executable } : p
    );
    persistConfig({ ...config, profiles: updatedProfiles }, `Updated: ${name}`);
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
    persistConfig(
      { ...config, profiles: [...config.profiles, copy] },
      `Duplicated: ${src.name}`
    );
  };

  const handleDeleteProfile = (id: string) => {
    if (!config || config.profiles.length <= 1 || id === "default") return;
    const remaining = config.profiles.filter((p) => p.id !== id);
    const nextActiveId =
      config.activeProfileId === id ? remaining[0].id : config.activeProfileId;
    persistConfig(
      { ...config, activeProfileId: nextActiveId, profiles: remaining },
      "Profile deleted"
    );
  };

  const handleToggleAutoSwitch = (enabled: boolean) => {
    if (!config) return;
    persistConfig(
      { ...config, autoSwitchEnabled: enabled },
      enabled ? "Auto-switch enabled" : "Auto-switch disabled"
    );
  };

  const primaryUsb = usbDevices[0] ?? null;
  const isConnected = devices.length > 0;

  return (
    <main className="container">
      <header className="header">
        <div>
          <h1>Nova Control</h1>
          <p className="subtitle">GameSir T4 Nova Lite Companion</p>
        </div>
        <div className="header-right">
          <span className={isConnected ? "status-pill online" : "status-pill offline"}>
            {isConnected ? "Controller Connected" : primaryUsb ? "Dongle Standby" : "Disconnected"}
          </span>
          {activeProfile && <span className="status-pill online">{activeProfile.name}</span>}
          {vpadStatus.active && <span className="status-pill online">ViGEm Active</span>}
          <span className="badge">{statusMsg}</span>
        </div>
      </header>

      <nav className="tabs">
        <button
          type="button"
          className={activeTab === "explorer" ? "tab active" : "tab"}
          onClick={() => setActiveTab("explorer")}
        >
          Device Explorer
        </button>
        <button
          type="button"
          className={activeTab === "controls" ? "tab active" : "tab"}
          onClick={() => setActiveTab("controls")}
        >
          Controls &amp; Tuning
        </button>
        <button
          type="button"
          className={activeTab === "profiles" ? "tab active" : "tab"}
          onClick={() => setActiveTab("profiles")}
        >
          Profiles &amp; Automation
        </button>
      </nav>

      {activeTab === "explorer" ? (
        <>
          <section className="card monitor-card">
            <div className="card-header">
              <h2>Live Input Monitor</h2>
              <div className="header-right">
                <button
                  type="button"
                  className={showProcessed ? "btn-selected" : ""}
                  onClick={() => setShowProcessed((v) => !v)}
                >
                  {showProcessed ? "Showing: Processed" : "Showing: Raw"}
                </button>
                {isConnected && (
                  <span className="mini-label">Slot {selectedSlot + 1} · ~60 Hz</span>
                )}
              </div>
            </div>
            <ControllerVisualizer input={snapshot?.input ?? null} />
          </section>

          <section className="grid">
            <div className="card">
              <h2>Hardware Identity</h2>
              {primaryUsb ? (
                <dl className="info-list">
                  <div>
                    <dt>Model</dt>
                    <dd>{primaryUsb.modelName}</dd>
                  </div>
                  <div>
                    <dt>VID : PID</dt>
                    <dd>
                      <code>
                        {primaryUsb.vid}:{primaryUsb.pid}
                      </code>
                    </dd>
                  </div>
                  <div>
                    <dt>Mode</dt>
                    <dd>{primaryUsb.connectionMode}</dd>
                  </div>
                  <div>
                    <dt>Vendor HID (0xFF7A)</dt>
                    <dd>{primaryUsb.vendorHidPresent ? "Detected" : "Not present"}</dd>
                  </div>
                  <div>
                    <dt>HID Interfaces</dt>
                    <dd>{primaryUsb.interfaceCount}</dd>
                  </div>
                </dl>
              ) : (
                <p className="muted">No GameSir (VID_3537) device detected.</p>
              )}
            </div>

            <div className="card">
              <h2>XInput Status</h2>
              {snapshot ? (
                <dl className="info-list">
                  <div>
                    <dt>Slot</dt>
                    <dd>Player {snapshot.device.slot + 1}</dd>
                  </div>
                  <div>
                    <dt>Protocol</dt>
                    <dd>{snapshot.device.protocol}</dd>
                  </div>
                  <div>
                    <dt>Vibration</dt>
                    <dd>{snapshot.device.supportsVibration ? "Supported (L/R)" : "Not reported"}</dd>
                  </div>
                  <div>
                    <dt>Battery (XInput)</dt>
                    <dd>
                      {snapshot.device.battery.batteryType} / {snapshot.device.battery.level}
                    </dd>
                  </div>
                  <div>
                    <dt>Exact %</dt>
                    <dd className="muted">Unavailable via XInput (P3)</dd>
                  </div>
                </dl>
              ) : (
                <p className="muted">Connect or wake the controller to view live XInput status.</p>
              )}
              {devices.length > 1 && (
                <div className="slot-switcher">
                  {devices.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      className={d.slot === selectedSlot ? "btn-selected" : ""}
                      onClick={() => setSelectedSlot(d.slot)}
                    >
                      Slot {d.slot + 1}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>
        </>
      ) : activeTab === "controls" ? (
        activeProfile ? (
          <ControlPanel
            profile={activeProfile}
            vpadStatus={vpadStatus}
            connected={isConnected}
            onChange={saveProfileChange}
            onToggleVirtualPad={handleToggleVirtualPad}
            onTestVibration={pulseVibration}
            onStopVibration={stopVibration}
          />
        ) : (
          <section className="card">
            <p className="muted">Loading profile...</p>
          </section>
        )
      ) : config ? (
        <ProfilesPanel
          config={config}
          foregroundExe={foregroundExe}
          onToggleAutoSwitch={handleToggleAutoSwitch}
          onSelectProfile={handleSelectProfile}
          onCreateProfile={handleCreateProfile}
          onUpdateProfileMeta={handleUpdateProfileMeta}
          onDuplicateProfile={handleDuplicateProfile}
          onDeleteProfile={handleDeleteProfile}
        />
      ) : (
        <section className="card">
          <p className="muted">Loading profiles...</p>
        </section>
      )}
    </main>
  );
}

export default App;
