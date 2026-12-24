import { useState } from "react";
import { Check, Copy, Edit3, FolderPlus, Monitor, Trash2 } from "lucide-react";
import { Badge, Button, Card, CardHeader, Switch } from "./ui";
import type { AppConfig, ControllerProfile } from "../types/nova";

interface ProfilesPanelProps {
  config: AppConfig;
  foregroundExe: string | null;
  autostartEnabled: boolean;
  onToggleAutostart: (enabled: boolean) => void;
  onExportProfiles: () => void;
  onImportProfiles: (file: File) => void;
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
  const isPt = config.language !== "en";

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
    <Card>
      <CardHeader
        icon={<Monitor size={15} />}
        title={isPt ? "Perfis de Jogo" : "Game Profiles"}
        description={
          isPt
            ? `Troca automática ativa (${foregroundExe ?? "—"})`
            : `Auto-switch active (${foregroundExe ?? "—"})`
        }
        action={
          <Switch
            checked={config.autoSwitchEnabled}
            onChange={onToggleAutoSwitch}
            label={isPt ? "Troca automática" : "Auto-switch"}
          />
        }
      />

      <form className="profile-form" onSubmit={handleCreate} style={{ marginBottom: 14 }}>
        <input
          type="text"
          placeholder={isPt ? "Nome (ex.: EA FC 25)" : "Name (e.g. EA FC 25)"}
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
        />
        <input
          type="text"
          placeholder={isPt ? "Executável (ex.: fc25.exe)" : "Executable (e.g. fc25.exe)"}
          value={newExe}
          onChange={(e) => setNewExe(e.target.value)}
        />
        <Button type="submit" variant="primary" disabled={!newName.trim()}>
          <FolderPlus size={14} />
          {isPt ? "Adicionar" : "Add"}
        </Button>
      </form>

      <div className="grid-2">
        {config.profiles.map((p) => {
          const isActive = p.id === config.activeProfileId;
          const isEditing = editingId === p.id;
          const remapCount = Object.keys(p.buttonRemap ?? {}).length;
          const turboCount = (p.turboButtons ?? []).length;

          return (
            <div
              key={p.id}
              className={isActive ? "coss-subpanel profile-card active" : "coss-subpanel profile-card"}
            >
              {isEditing ? (
                <div className="profile-edit">
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder={isPt ? "Nome do perfil" : "Profile name"}
                  />
                  <input
                    type="text"
                    value={editExe}
                    onChange={(e) => setEditExe(e.target.value)}
                    placeholder={isPt ? "Executável (ex.: game.exe)" : "Executable (e.g. game.exe)"}
                  />
                  <div className="coss-row-actions">
                    <Button size="sm" variant="primary" onClick={() => saveEdit(p.id)}>
                      {isPt ? "Guardar" : "Save"}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>
                      {isPt ? "Cancelar" : "Cancel"}
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="profile-head">
                    <div>
                      <h3 style={{ margin: 0, fontSize: "0.95rem" }}>{p.name}</h3>
                      <span className="mini-label">
                        <code className="nh-mono-tag">
                          {p.executable ?? (isPt ? "Manual" : "Manual")}
                        </code>
                      </span>
                    </div>
                    {isActive && <Badge variant="accent">{isPt ? "Ativo" : "Active"}</Badge>}
                  </div>

                  <div className="profile-stats">
                    <span className="nh-stat-chip">
                      Vib {Math.round(p.vibrationScale * 100)}%
                    </span>
                    <span className="nh-stat-chip">
                      LS {Math.round(p.leftStickDeadzone * 100)}%
                    </span>
                    <span className="nh-stat-chip">
                      RS {Math.round(p.rightStickDeadzone * 100)}%
                    </span>
                    {remapCount > 0 && <span className="nh-stat-chip">{remapCount} Remap</span>}
                    {turboCount > 0 && <span className="nh-stat-chip">{turboCount} Turbo</span>}
                  </div>

                  <div className="coss-row-actions">
                    <Button
                      size="sm"
                      variant={isActive ? "outline" : "primary"}
                      disabled={isActive}
                      onClick={() => onSelectProfile(p.id)}
                    >
                      <Check size={13} />
                      {isActive ? (isPt ? "Ativo" : "Active") : isPt ? "Ativar" : "Activate"}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => startEdit(p)}>
                      <Edit3 size={13} />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => onDuplicateProfile(p.id)}>
                      <Copy size={13} />
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      disabled={config.profiles.length <= 1 || p.id === "default"}
                      onClick={() => onDeleteProfile(p.id)}
                    >
                      <Trash2 size={13} />
                    </Button>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
