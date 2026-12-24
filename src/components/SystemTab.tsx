import { useRef } from "react";
import {
  Download,
  Globe,
  Palette,
  Power,
  Radar,
  Upload,
  Usb,
} from "lucide-react";
import { ShortcutsGuide } from "./ShortcutsGuide";
import { Button, Card, CardHeader, Switch } from "./ui";
import {
  Select,
  SelectItem,
  SelectLabel,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { TRANSLATIONS } from "../i18n";
import type {
  LanguageId,
  ThemeId,
  TransportProbeResult,
  UsbDeviceSummary,
} from "../types/nova";

interface SystemTabProps {
  lang: LanguageId;
  theme: ThemeId;
  autostartEnabled: boolean;
  primaryUsb: UsbDeviceSummary | null;
  transportProbe: TransportProbeResult | null;
  probingTransport: boolean;
  connected: boolean;
  onChangeLanguage: (lang: LanguageId) => void;
  onChangeTheme: (theme: ThemeId) => void;
  onToggleAutostart: (enabled: boolean) => void;
  onExportProfiles: () => void;
  onImportProfiles: (file: File) => void;
  onProbeTransport: () => void;
}

export function SystemTab({
  lang,
  theme,
  autostartEnabled,
  primaryUsb,
  transportProbe,
  probingTransport,
  connected,
  onChangeLanguage,
  onChangeTheme,
  onToggleAutostart,
  onExportProfiles,
  onImportProfiles,
  onProbeTransport,
}: SystemTabProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const t = TRANSLATIONS[lang];
  const isPt = lang === "pt";

  return (
    <div className="coss-stack">
      <div className="grid-2">
        {/* App Preferences */}
        <Card>
          <CardHeader
            icon={<Palette size={15} />}
            title={isPt ? "Preferências" : "Preferences"}
            description={
              isPt ? "Idioma, tema e comportamento da app" : "Language, theme & startup"
            }
          />
          <div className="coss-settings-list">
            <div className="coss-setting-row">
              <span className="title-with-icon">
                <Globe size={14} />
                {isPt ? "Idioma" : "Language"}
              </span>
              <div className="coss-seg-inline">
                <Button
                  size="sm"
                  variant={lang === "pt" ? "primary" : "outline"}
                  onClick={() => onChangeLanguage("pt")}
                >
                  PT
                </Button>
                <Button
                  size="sm"
                  variant={lang === "en" ? "primary" : "outline"}
                  onClick={() => onChangeLanguage("en")}
                >
                  EN
                </Button>
              </div>
            </div>

            <div className="coss-setting-row">
              <span className="title-with-icon">
                <Palette size={14} />
                {t.themeLabel}
              </span>
              <Select
                value={theme}
                onValueChange={(val) => onChangeTheme(val as ThemeId)}
              >
                <SelectTrigger ariaLabel={t.themeLabel}>
                  <SelectValue>
                    {theme === "space-purple"
                      ? t.themePurple
                      : theme === "orange"
                        ? t.themeOrange
                        : theme === "dark"
                          ? t.themeDark
                          : t.themeLight}
                  </SelectValue>
                </SelectTrigger>
                <SelectPopup>
                  <SelectLabel>{t.themeLabel}</SelectLabel>
                  <SelectItem value="space-purple">{t.themePurple}</SelectItem>
                  <SelectItem value="orange">{t.themeOrange}</SelectItem>
                  <SelectItem value="dark">{t.themeDark}</SelectItem>
                  <SelectItem value="light">{t.themeLight}</SelectItem>
                </SelectPopup>
              </Select>
            </div>

            <div className="coss-setting-row">
              <span className="title-with-icon">
                <Power size={14} />
                {isPt ? "Iniciar com o Windows" : "Start with Windows"}
              </span>
              <Switch
                checked={autostartEnabled}
                onChange={onToggleAutostart}
                label={isPt ? "Iniciar com o Windows" : "Start with Windows"}
              />
            </div>

            <div className="coss-setting-row">
              <span className="muted">{isPt ? "Backup de perfis" : "Profile backup"}</span>
              <div className="coss-row-actions">
                <Button size="sm" onClick={onExportProfiles}>
                  <Download size={13} />
                  {isPt ? "Exportar" : "Export"}
                </Button>
                <Button size="sm" onClick={() => fileInputRef.current?.click()}>
                  <Upload size={13} />
                  {isPt ? "Importar" : "Import"}
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  style={{ display: "none" }}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onImportProfiles(file);
                    e.target.value = "";
                  }}
                />
              </div>
            </div>
          </div>
        </Card>

        {/* Hardware Info */}
        <Card>
          <CardHeader
            icon={<Usb size={15} />}
            title={t.hwIdentity}
            description={
              isPt ? "Informação técnica do dispositivo" : "Detected device details"
            }
            action={
              connected ? (
                <Button
                  size="sm"
                  disabled={probingTransport}
                  onClick={onProbeTransport}
                >
                  <Radar size={13} />
                  {probingTransport ? t.measuringStick : isPt ? "Medir" : "Probe"}
                </Button>
              ) : null
            }
          />
          {primaryUsb ? (
            <dl className="info-list">
              <div>
                <dt>{t.model}</dt>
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
                <dt>{t.mode}</dt>
                <dd>{primaryUsb.connectionMode}</dd>
              </div>
              <div>
                <dt>{t.transportProbe}</dt>
                <dd>
                  {transportProbe ? (
                    <span>
                      {transportProbe.transport}
                      {transportProbe.averageIntervalMs !== null &&
                        ` (${transportProbe.averageIntervalMs.toFixed(1)} ms)`}
                    </span>
                  ) : (
                    <span className="muted">{t.notMeasured}</span>
                  )}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="muted">{t.noDevice}</p>
          )}
        </Card>
      </div>

      {/* Full Official Guide */}
      <ShortcutsGuide lang={lang} />
    </div>
  );
}
