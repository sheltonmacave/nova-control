export interface BatteryInfo {
  batteryType: string;
  level: string;
  levelValue: number | null;
  exactPercentSupported: boolean;
}

export interface TransportProbeResult {
  transport: string;
  averageIntervalMs: number | null;
  samples: number;
  confidence: string;
}

export interface UsbDeviceSummary {
  vid: string;
  pid: string;
  modelName: string;
  status: string;
  connectionMode: string;
  vendorHidPresent: boolean;
  interfaceCount: number;
}

export interface DeviceInfo {
  id: string;
  slot: number;
  name: string;
  protocol: string;
  connected: boolean;
  supportsVibration: boolean;
  battery: BatteryInfo;
}

export interface InputSnapshot {
  packetNumber: number;
  buttons: number;
  leftTrigger: number;
  rightTrigger: number;
  thumbLx: number;
  thumbLy: number;
  thumbRx: number;
  thumbRy: number;
}

export interface ControllerSnapshot {
  device: DeviceInfo;
  input: InputSnapshot;
}

export type OperatingMode = "passive" | "virtualActive";
export type ThemeId = "space-purple" | "orange" | "dark" | "light";
export type LanguageId = "pt" | "en";

export interface VirtualPadStatus {
  active: boolean;
  sourceSlot: number;
  error: string | null;
}

export interface ControllerProfile {
  id: string;
  name: string;
  executable: string | null;
  leftStickDeadzone: number;
  rightStickDeadzone: number;
  leftStickCurve: number;
  rightStickCurve: number;
  triggerDeadzone: number;
  vibrationScale: number;
  leftVibrationScale: number;
  rightVibrationScale: number;
  buttonRemap: Record<string, string>;
  turboButtons: string[];
  turboRateHz: number;
}

export interface AppConfig {
  operatingMode: OperatingMode;
  activeProfileId: string;
  autoSwitchEnabled: boolean;
  screenshotGesturesEnabled: boolean;
  language: LanguageId;
  theme: ThemeId;
  profiles: ControllerProfile[];
}

export const ALL_BUTTON_NAMES = [
  "A",
  "B",
  "X",
  "Y",
  "LB",
  "RB",
  "Back",
  "Start",
  "L3",
  "R3",
  "Up",
  "Down",
  "Left",
  "Right",
] as const;

export const TURBO_CANDIDATES = ["A", "B", "X", "Y", "LB", "RB"] as const;
