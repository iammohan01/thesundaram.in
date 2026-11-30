---
title: "What's next: a CAN-to-BLE bridge for real bike telemetry"
date: 2026-12-01
summary: "The cluster will never give me RPM, fuel, or gear position over Bluetooth — but the bike's CAN bus has all of it. The plan: an ESP32 listening silently on the diagnostic port, streaming live telemetry to the app."
---

The app talks to my Xpulse 210's cluster, and the cluster is a one-way street: it receives navigation, calls and messages, and reports almost nothing back. I confirmed that the hard way — scanned for the Hero Connect TCU (the separate telematics box that *would* stream speed and fuel) and found nothing. My bike simply doesn't have the hardware.

But the data exists. RPM, speed, gear position, coolant temperature, fuel level, side-stand state — all of it flows over the bike's **CAN bus**, the same wire the cluster itself reads. So that's where I'm going next.

## The plan

A small **ESP32 + CAN transceiver** box, plugged into the red 6-pin Euro 5 diagnostic port under the seat:

- **Listen-only.** The ESP32's TWAI driver runs in `TWAI_MODE_LISTEN_ONLY` — it cannot transmit, cannot ACK, cannot inject a single dominant bit onto the bus. Zero chance of ECU fault codes or a Check Engine light. This is the one detail that makes the whole project safe.
- **Ignition-switched power** straight from the port, so it dies with the key and never drains the battery.
- It sniffs the 500 kbps stream, decodes the frames I've mapped, packs the interesting values into a **12-byte binary packet**, and broadcasts it over BLE at 20 Hz.
- The app connects to **two BLE peripherals at once**: the stock cluster (navigation, calls) and this bridge (telemetry). A dashboard page shows RPM, speed, gear, fuel and temperature as live gauges.

Total hardware cost: **under ₹1,500** — ESP32 devkit, an SN65HVD230 transceiver, a buck converter, the 6-pin plug, and a sealed ABS box.

## The honest part

Hero's CAN ID map is undocumented, so the real work is the same kind of probing I did for the direction tokens: capture the bus while shifting gears one at a time, flipping the stand, holding 3,000 RPM — and match bytes to behavior. The full engineering plan with BOM, wiring table, firmware sketches and the app-side packet layout is in the repo: [`xpulse_210_live_dashboard_plan.md`](https://github.com/iammohan01/xpulse/blob/main/xpulse_210_live_dashboard_plan.md).

The app side is already prepared to receive it — the dev screen collects every unknown frame today; tomorrow it will have a telemetry viewer waiting for `XPulse210-Telemetry` to appear.

When it's done, the dashboard on my phone will show what the bike's own dashboard shows — from the same wire, read silently, with no cloud and no permission slips. That's the whole point of this project: the machine I bought should talk to *me*.
