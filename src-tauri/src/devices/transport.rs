use super::xinput::XInputBackend;
use super::ControllerBackend;
use serde::{Deserialize, Serialize};
use std::time::{Duration, Instant};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TransportProbeResult {
    pub transport: String,
    pub average_interval_ms: Option<f64>,
    pub samples: usize,
    pub confidence: String,
}

pub fn classify_interval_ms(samples: usize, avg_ms: f64) -> (&'static str, &'static str) {
    if samples < 40 || !avg_ms.is_finite() || avg_ms <= 0.0 {
        return ("Unknown (move stick continuously)", "low");
    }
    if avg_ms <= 2.0 {
        ("USB Cable (High Rate)", "high")
    } else if avg_ms >= 3.0 {
        ("2.4 GHz Dongle (Wireless)", "high")
    } else {
        ("Uncertain (2–3 ms band)", "low")
    }
}

/// Passive XInput packet-cadence probe (reads packetNumber only; sends zero commands).
pub fn probe_transport(slot: u32, duration_ms: u64) -> TransportProbeResult {
    let backend = XInputBackend::new();
    let start = Instant::now();
    let limit = Duration::from_millis(duration_ms.clamp(500, 3000));

    let mut last_packet: Option<u32> = None;
    let mut last_change: Option<Instant> = None;
    let mut intervals_ms: Vec<f64> = Vec::new();

    while start.elapsed() < limit {
        if let Some(snap) = backend.read_state(slot) {
            let pkt = snap.input.packet_number;
            if let Some(prev_pkt) = last_packet {
                if pkt != prev_pkt {
                    let now = Instant::now();
                    if let Some(prev_t) = last_change {
                        let dt = now.duration_since(prev_t).as_secs_f64() * 1000.0;
                        if dt > 0.2 && dt < 50.0 {
                            intervals_ms.push(dt);
                        }
                    }
                    last_change = Some(now);
                    last_packet = Some(pkt);
                }
            } else {
                last_packet = Some(pkt);
                last_change = Some(Instant::now());
            }
        }
        std::thread::sleep(Duration::from_millis(1));
    }

    if intervals_ms.is_empty() {
        return TransportProbeResult {
            transport: "Unknown (move stick during test)".to_string(),
            average_interval_ms: None,
            samples: 0,
            confidence: "low".to_string(),
        };
    }

    let avg = intervals_ms.iter().sum::<f64>() / intervals_ms.len() as f64;
    let (label, confidence) = classify_interval_ms(intervals_ms.len(), avg);

    TransportProbeResult {
        transport: label.to_string(),
        average_interval_ms: Some((avg * 100.0).round() / 100.0),
        samples: intervals_ms.len(),
        confidence: confidence.to_string(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn classifies_usb_vs_dongle_cadence() {
        assert_eq!(classify_interval_ms(45, 1.5).0, "USB Cable (High Rate)");
        assert_eq!(classify_interval_ms(45, 4.0).0, "2.4 GHz Dongle (Wireless)");
        assert_eq!(classify_interval_ms(45, 8.0).0, "2.4 GHz Dongle (Wireless)");
        assert_eq!(classify_interval_ms(45, 2.5).0, "Uncertain (2–3 ms band)");
        assert_eq!(
            classify_interval_ms(12, 4.0).0,
            "Unknown (move stick continuously)"
        );
    }
}
