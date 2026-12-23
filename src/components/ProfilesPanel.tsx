import { useState } from "react";
import type { AppConfig, ControllerProfile } from "../types/nova";

interface ProfilesPanelProps {
  config: AppConfig;
  foregroundExe: string | null;
  onToggleAutoSwitch: (enabled: boolean) => void;
  onSelectProfile: (id: string) => void;
  onCreateProfile: (name: string, executable: string | null) => void;
  onUpdateProfileMeta: (id: string, name: string, executable: string | null) => void;
  onDuplicateProfile: (id: string) => void;
  onDeleteProfile: (id: string) => void;
}

export function ProfilesPanel({
  config,
  foregroundExe,
  onToggleAutoSwitch,
  onSelectProfile,
  onCreateProfile,
  onUpdateProfileMeta,
  onDuplicateProfile,
  onDeleteProfile,
}: ProfilesPanelProps) {
  const [newName, setNewName] = useState("");
  const [newExe, setNewExe] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editExe, setEditExe] = useState("");

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newName.trim();
    if (!trimmedName) return;
    const trimmedExe = newExe.trim().toLowerCase();
    onCreateProfile(trimmedName, trimmedExe ? trimmedExe : null);
    setNewName("");
    setNewExe("");
  };

  const startEdit = (p: ControllerProfile) => {
    setEditingId(p.id);
    setEditName(p.name);
    setEditExe(p.executable ?? "");
  };

  const saveEdit = (id: string) => {
    const trimmedName = editName.trim();
    if (!trimmedName) return;
    const trimmedExe = editExe.trim().toLowerCase();
    onUpdateProfileMeta(id, trimmedName, trimmedExe ? trimmedExe : null);
    setEditingId(null);
  };

  return (
    <div className="controls-stack">
      {/* Automation Banner */}
      <section className="card vpad-banner">
        <div>
          <h2>Automatic Game Switching</h2>
          <p className="muted">
            Monitors the active Windows window (~1.5 s) and automatically applies any profile
            matching the executable name. Current foreground:{" "}
            <code>{foregroundExe ?? "—"}</code>
          </p>
        </div>
        <div className="vpad-actions">
          <span className={config.autoSwitchEnabled ? "status-pill online" : "status-pill offline"}>
            {config.autoSwitchEnabled ? "Auto-Switch ON" : "Auto-Switch OFF"}
          </span>
          <button
            type="button"
            className={config.autoSwitchEnabled ? "btn-selected" : "btn-primary"}
            onClick={() => onToggleAutoSwitch(!config.autoSwitchEnabled)}
          >
            {config.autoSwitchEnabled ? "Disable" : "Enable"}
          </button>
        </div>
      </section>

      {/* Create Profile */}
      <section className="card">
        <h2>Create New Profile</h2>
        <form className="profile-form" onSubmit={handleCreate}>
          <input
            type="text"
            placeholder="Profile name (e.g. EA FC 25)"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <input
            type="text"
            placeholder="Game executable (e.g. fc25.exe)"
            value={newExe}
            onChange={(e) => setNewExe(e.target.value)}
          />
          <button type="submit" className="btn-primary" disabled={!newName.trim()}>
            + Add Profile
          </button>
        </form>
        <p className="mini-label form-hint">
          Tip: New profiles copy the settings of the currently active profile so you can tweak them
          quickly in <strong>Controls &amp; Tuning</strong>.
        </p>
      </section>

      {/* Profile List */}
      <section className="grid-2">
        {config.profiles.map((p) => {
          const isActive = p.id === config.activeProfileId;
          const isEditing = editingId === p.id;
          const remapCount = Object.keys(p.buttonRemap ?? {}).length;
          const turboCount = (p.turboButtons ?? []).length;

          return (
            <div key={p.id} className={isActive ? "card profile-card active" : "card profile-card"}>
              {isEditing ? (
                <div className="profile-edit">
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="Profile name"
                  />
                  <input
                    type="text"
                    value={editExe}
                    onChange={(e) => setEditExe(e.target.value)}
                    placeholder="Executable (e.g. game.exe)"
                  />
                  <div className="vib-row">
                    <button type="button" className="btn-primary" onClick={() => saveEdit(p.id)}>
                      Save
                    </button>
                    <button type="button" onClick={() => setEditingId(null)}>
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="profile-head">
                    <div>
                      <h3>{p.name}</h3>
                      <span className="mini-label">
                        App: <code>{p.executable ?? "Manual only"}</code>
                      </span>
                    </div>
                    {isActive && <span className="status-pill online">Active</span>}
                  </div>

                  <div className="profile-stats">
                    <span className="input-chip">
                      LS DZ {Math.round(p.leftStickDeadzone * 100)}%
                    </span>
                    <span className="input-chip">
                      RS DZ {Math.round(p.rightStickDeadzone * 100)}%
                    </span>
                    <span className="input-chip">
                      Curve {p.leftStickCurve.toFixed(1)}/{p.rightStickCurve.toFixed(1)}
                    </span>
                    <span className="input-chip">
                      Vib {Math.round(p.vibrationScale * 100)}%
                    </span>
                    {remapCount > 0 && <span className="input-chip">{remapCount} Remap</span>}
                    {turboCount > 0 && <span className="input-chip">{turboCount} Turbo</span>}
                  </div>

                  <div className="profile-actions">
                    <button
                      type="button"
                      className={isActive ? "btn-selected" : "btn-primary"}
                      disabled={isActive}
                      onClick={() => onSelectProfile(p.id)}
                    >
                      {isActive ? "Active" : "Set Active"}
                    </button>
                    <button type="button" onClick={() => startEdit(p)}>
                      Edit
                    </button>
                    <button type="button" onClick={() => onDuplicateProfile(p.id)}>
                      Duplicate
                    </button>
                    <button
                      type="button"
                      className="btn-danger"
                      disabled={config.profiles.length <= 1 || p.id === "default"}
                      onClick={() => onDeleteProfile(p.id)}
                    >
                      Delete
                    </button>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
}
