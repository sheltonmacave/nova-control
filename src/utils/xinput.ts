export const XINPUT_BUTTONS = {
  DPAD_UP: 0x0001,
  DPAD_DOWN: 0x0002,
  DPAD_LEFT: 0x0004,
  DPAD_RIGHT: 0x0008,
  START: 0x0010,
  BACK: 0x0020,
  LEFT_THUMB: 0x0040,
  RIGHT_THUMB: 0x0080,
  LEFT_SHOULDER: 0x0100,
  RIGHT_SHOULDER: 0x0200,
  A: 0x1000,
  B: 0x2000,
  X: 0x4000,
  Y: 0x8000,
} as const;

export function isPressed(mask: number, buttonBit: number): boolean {
  return (mask & buttonBit) !== 0;
}

export function normalizeAxis(value: number): number {
  const clamped = Math.max(-32767, Math.min(32767, value));
  return clamped / 32767;
}

export function normalizeTrigger(value: number): number {
  return Math.max(0, Math.min(1, value / 255));
}

export function getPressedButtonLabels(mask: number): string[] {
  const labels: string[] = [];
  if (isPressed(mask, XINPUT_BUTTONS.A)) labels.push("A");
  if (isPressed(mask, XINPUT_BUTTONS.B)) labels.push("B");
  if (isPressed(mask, XINPUT_BUTTONS.X)) labels.push("X");
  if (isPressed(mask, XINPUT_BUTTONS.Y)) labels.push("Y");
  if (isPressed(mask, XINPUT_BUTTONS.LEFT_SHOULDER)) labels.push("LB");
  if (isPressed(mask, XINPUT_BUTTONS.RIGHT_SHOULDER)) labels.push("RB");
  if (isPressed(mask, XINPUT_BUTTONS.BACK)) labels.push("Back");
  if (isPressed(mask, XINPUT_BUTTONS.START)) labels.push("Start");
  if (isPressed(mask, XINPUT_BUTTONS.LEFT_THUMB)) labels.push("L3");
  if (isPressed(mask, XINPUT_BUTTONS.RIGHT_THUMB)) labels.push("R3");
  if (isPressed(mask, XINPUT_BUTTONS.DPAD_UP)) labels.push("Up");
  if (isPressed(mask, XINPUT_BUTTONS.DPAD_DOWN)) labels.push("Down");
  if (isPressed(mask, XINPUT_BUTTONS.DPAD_LEFT)) labels.push("Left");
  if (isPressed(mask, XINPUT_BUTTONS.DPAD_RIGHT)) labels.push("Right");
  return labels;
}
