use crate::config::ControllerProfile;
use crate::devices::InputSnapshot;
use std::collections::BTreeMap;

pub const BUTTON_MAP: &[(&str, u16)] = &[
    ("A", 0x1000),
    ("B", 0x2000),
    ("X", 0x4000),
    ("Y", 0x8000),
    ("LB", 0x0100),
    ("RB", 0x0200),
    ("Back", 0x0020),
    ("Start", 0x0010),
    ("L3", 0x0040),
    ("R3", 0x0080),
    ("Up", 0x0001),
    ("Down", 0x0002),
    ("Left", 0x0004),
    ("Right", 0x0008),
];

pub fn button_name_to_bit(name: &str) -> Option<u16> {
    BUTTON_MAP
        .iter()
        .find(|(k, _)| k.eq_ignore_ascii_case(name))
        .map(|(_, bit)| *bit)
}

pub fn apply_radial_deadzone_and_curve(x: i16, y: i16, deadzone: f32, curve: f32) -> (i16, i16) {
    let dz = deadzone.clamp(0.0, 0.5);
    let exp = curve.clamp(0.4, 3.0);

    let nx = (x as f32 / 32767.0).clamp(-1.0, 1.0);
    let ny = (y as f32 / 32767.0).clamp(-1.0, 1.0);
    let mag = (nx * nx + ny * ny).sqrt();

    if mag <= dz || mag == 0.0 {
        return (0, 0);
    }

    let scaled = ((mag - dz) / (1.0 - dz)).clamp(0.0, 1.0);
    let curved = scaled.powf(exp);
    let ux = nx / mag;
    let uy = ny / mag;

    let ox = (ux * curved * 32767.0).clamp(-32767.0, 32767.0).round() as i16;
    let oy = (uy * curved * 32767.0).clamp(-32767.0, 32767.0).round() as i16;
    (ox, oy)
}

pub fn apply_trigger_deadzone(raw: u8, deadzone: f32) -> u8 {
    let dz = deadzone.clamp(0.0, 0.5);
    let n = raw as f32 / 255.0;
    if n <= dz {
        return 0;
    }
    let scaled = ((n - dz) / (1.0 - dz)).clamp(0.0, 1.0);
    (scaled * 255.0).round() as u8
}

pub fn apply_button_remap(raw_buttons: u16, remap: &BTreeMap<String, String>) -> u16 {
    if remap.is_empty() {
        return raw_buttons;
    }

    let mut out = 0u16;
    for (name, bit) in BUTTON_MAP {
        if (raw_buttons & bit) != 0 {
            if let Some(target_name) = remap.get(*name) {
                if let Some(target_bit) = button_name_to_bit(target_name) {
                    out |= target_bit;
                }
            } else {
                out |= bit;
            }
        }
    }
    out
}

pub fn apply_turbo(
    buttons: u16,
    turbo_buttons: &[String],
    turbo_rate_hz: f32,
    elapsed_ms: u128,
) -> u16 {
    if turbo_buttons.is_empty() {
        return buttons;
    }
    let hz = turbo_rate_hz.clamp(2.0, 30.0);
    let period_ms = (1000.0 / hz).max(33.0) as u128;
    let turbo_on = (elapsed_ms % period_ms) < (period_ms / 2);
    if turbo_on {
        return buttons;
    }

    let mut out = buttons;
    for name in turbo_buttons {
        if let Some(bit) = button_name_to_bit(name) {
            if (out & bit) != 0 {
                out &= !bit;
            }
        }
    }
    out
}

pub fn process_snapshot(
    raw: &InputSnapshot,
    profile: &ControllerProfile,
    elapsed_ms: u128,
) -> InputSnapshot {
    let (thumb_lx, thumb_ly) = apply_radial_deadzone_and_curve(
        raw.thumb_lx,
        raw.thumb_ly,
        profile.left_stick_deadzone,
        profile.left_stick_curve,
    );
    let (thumb_rx, thumb_ry) = apply_radial_deadzone_and_curve(
        raw.thumb_rx,
        raw.thumb_ry,
        profile.right_stick_deadzone,
        profile.right_stick_curve,
    );
    let left_trigger = apply_trigger_deadzone(raw.left_trigger, profile.trigger_deadzone);
    let right_trigger = apply_trigger_deadzone(raw.right_trigger, profile.trigger_deadzone);

    let remapped = apply_button_remap(raw.buttons, &profile.button_remap);
    let buttons = apply_turbo(
        remapped,
        &profile.turbo_buttons,
        profile.turbo_rate_hz,
        elapsed_ms,
    );

    InputSnapshot {
        packet_number: raw.packet_number,
        buttons,
        left_trigger,
        right_trigger,
        thumb_lx,
        thumb_ly,
        thumb_rx,
        thumb_ry,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn deadzone_suppresses_small_drift() {
        let (x, y) = apply_radial_deadzone_and_curve(1500, -1000, 0.10, 1.0);
        assert_eq!((x, y), (0, 0));
    }

    #[test]
    fn full_deflection_reaches_max() {
        let (x, y) = apply_radial_deadzone_and_curve(32767, 0, 0.10, 1.0);
        assert!(x >= 32760, "expected near max x, got {x}");
        assert_eq!(y, 0);
    }

    #[test]
    fn curve_shapes_midrange_response() {
        let (linear_x, _) = apply_radial_deadzone_and_curve(16384, 0, 0.0, 1.0);
        let (precision_x, _) = apply_radial_deadzone_and_curve(16384, 0, 0.0, 1.8);
        let (aggressive_x, _) = apply_radial_deadzone_and_curve(16384, 0, 0.0, 0.7);
        assert!(precision_x < linear_x);
        assert!(aggressive_x > linear_x);
    }

    #[test]
    fn trigger_deadzone_scales_properly() {
        assert_eq!(apply_trigger_deadzone(5, 0.05), 0);
        assert_eq!(apply_trigger_deadzone(255, 0.05), 255);
    }

    #[test]
    fn button_remap_swaps_cleanly() {
        let mut remap = BTreeMap::new();
        remap.insert("A".to_string(), "B".to_string());
        remap.insert("B".to_string(), "A".to_string());
        let a = button_name_to_bit("A").unwrap();
        let b = button_name_to_bit("B").unwrap();
        let x = button_name_to_bit("X").unwrap();

        assert_eq!(apply_button_remap(a, &remap), b);
        assert_eq!(apply_button_remap(b, &remap), a);
        assert_eq!(apply_button_remap(a | x, &remap), b | x);
    }

    #[test]
    fn turbo_cycles_only_selected_buttons() {
        let a = button_name_to_bit("A").unwrap();
        let x = button_name_to_bit("X").unwrap();
        let turbo = vec!["A".to_string()];

        // 10 Hz => period 100 ms (ON 0..49 ms, OFF 50..99 ms)
        assert_eq!(apply_turbo(a | x, &turbo, 10.0, 10), a | x);
        assert_eq!(apply_turbo(a | x, &turbo, 10.0, 70), x);
    }
}
