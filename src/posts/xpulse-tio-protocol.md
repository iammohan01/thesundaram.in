---
title: "Teaching my motorcycle to speak: decoding the Xpulse 210's cluster protocol byte by byte (updated Dec 4, 2026)"
date: 2026-12-01
updated: 2026-12-04
summary: "Every frame my bike's cluster understands — the BLE handshake, the ASCII opcodes, the navigation frame layout, and the direction-token map I verified by probing every letter A–Z against the live cluster."
---

This is the technical companion to [how the app came to be](/thoughts/xpulse-ride-re) — everything I know about the language the Hero Xpulse 210's TFT cluster speaks, written down so the next person starts where I finished instead of at zero. The full evidence-tagged specs live in the [repo's docs](https://github.com/iammohan01/xpulse); this is the readable version.

## The transport

The cluster advertises as `MDL01…` and exposes a **Telit Terminal I/O (TIO)** profile over BLE GATT — a serial-over-BLE pipe with credit-based flow control.

A quick primer so the table reads sensibly: in BLE, a peripheral's features live on a **GATT table** — a tree of *services* (feature groups) and *characteristics* (individual endpoints), each named by a **UUID**, a 128-bit identifier. Talking to the bike is just "write bytes to this UUID, subscribe to notifications on that one." The four endpoints the cluster exposes:

| Role | Characteristic UUID | What it's for |
|---|---|---|
| Phone → console bytes | `64AECB40-…-ADDC4B316423` | The app's output pipe: every frame we send (nav, calls, battery) is written here |
| Console → phone bytes | `B792A4BB-…-DB63C5FB3F00` | The bike's output pipe: button presses and the status frames arrive here as notifications |
| Phone grants credits | `F535DD6E-…-491E38A81179` | Flow control, our side: we periodically hand the cluster "credits" so it knows how much it may send us |
| Console grants credits | `36E8614B-…-C9F59A01F21E` | Flow control, their side: the cluster tells us how much *we* may send before waiting |

The credits are the TIO profile's way of keeping a serial link honest: neither side may talk beyond the credit budget the other granted, so a slow receiver never gets its buffer flooded.

All on service `E837D9A2-9C49-4493-9547-8E6918A59CA8`, MTU 65. Pairing is real pairing: the cluster shows a six-digit passkey on the odometer line the first time, and refuses unencrypted access. Every message is an ASCII frame shaped like `\n` + opcode + fields + `\n`.

One trap worth knowing: the cluster does **not** put its service UUID in the advertisement, so a BLE scan filtered on the UUID finds nothing. You match on the `MDL01` name prefix — that one cost me an evening.

## The everyday opcodes

| Opcode | Meaning | Shape |
|---|---|---|
| `2` | Incoming call (re-send 1/s while ringing) | `2` + number, letters/digits/spaces only |
| `3` | Battery bucket + signal + rider name | bucket is **five levels**, not a percent |
| `5` | Missed call count | zero-padded to two digits |
| `60` | Unread SMS count | note the literal zero after the 6 |
| `7` | Call page (ringing / active / outgoing / cleared) | padded name fields, `~` filler |
| `9` | Music metadata | two 20-char fields, play state, volume code |

The battery bucket deserves a footnote: the plain JADX decompile of `sendBatteryNetworkData` shows one thing and the raw Dalvik shows another — jadx duplicates its blocks, and the real thresholds are `≤20 / <40 / <60 / <80 / else`. That discrepancy is why the repo verifies suspicious methods at the bytecode level before trusting them.

The cluster talks back too: button events (answer call `0x0A`, end call `0x0F`, media keys) and a mysterious 6-byte status frame (`0A 41 00 32 65 0A`) every 0.6 s whose meaning is still unknown — it's identical in every capture so far. The app now keeps a permanent archive of every distinct inbound frame, so when it *does* change, we'll know exactly when.

## The navigation frame

This is where the docs ran out and the probing began. The frame is opcode `1` followed by concatenated fixed-width fields (no separators), encoded in **CP-1252**:

<div class="frame-diagram">
  <div class="frame-row">
    <span class="f op">1</span>
    <span class="f">D</span>
    <span class="f">DDDDD</span>
    <span class="f">U</span>
    <span class="f">HH</span>
    <span class="f">M</span>
    <span class="f">mm</span>
    <span class="f">M</span>
    <span class="f">RR</span>
    <span class="f">G</span>
    <span class="f ext">RRRRR</span>
    <span class="f ext">U</span>
    <span class="f ext">TTTT</span>
    <span class="f ext">N</span>
    <span class="f ext">SS</span>
    <span class="f ext grow">R~~~~~~~~~~~~~~~~~</span>
  </div>
  <dl class="frame-legend">
    <div><dt>1</dt><dd>opcode: navigation</dd></div>
    <div><dt>D</dt><dd>direction token — one ASCII letter, mapped below</dd></div>
    <div><dt>DDDDD</dt><dd>distance to next maneuver, zero-padded to 5</dd></div>
    <div><dt>U</dt><dd>distance unit — <code>1</code> = metres, <code>k</code> = km</dd></div>
    <div><dt>HH · M · mm · M</dt><dd>ETA hour · meridian (<code>A</code>/<code>P</code>) · minute · literal <code>M</code></dd></div>
    <div><dt>RR</dt><dd>roundabout exit number</dd></div>
    <div><dt>G</dt><dd>GPS-lost flag</dd></div>
    <div><dt>[ RRRRR … R~~ ]</dt><dd>extended tail — remaining distance + unit, remaining time, next direction, second exit, road name padded with <code>~</code> to 18 chars</dd></div>
  </dl>
</div>

The road name is padded with `~` to 18 chars — and the Hero app's padding routine has an off-by-one that makes a 17-char field come out 18 long. Matching that bug-for-bug turned out to matter.

## The direction-token map: proven letter by letter

The decompiled app maps maneuver IDs to symbol bytes, but the table is incomplete and — as it turns out — partially wrong for this cluster. So I probed **every letter A–Z** against the live bike: sit next to it, send the frame, photograph what renders. The verified map:

| Token | Cluster shows | | Token | Cluster shows |
|---|---|---|---|---|
| `I` / `J` | Turn left / right | | `N` | **Roundabout** (exit right, count inside) |
| `G` | Straight ahead | | `U` | Roundabout, exit back |
| `C` / `D` | Slight left / right | | `O` / `P` | **U-turn left / right** |
| `E` / `F` | Sharp left / right | | `Q` / `R` | Keep left / right (forks) |
| `K` / `L` | Ramp left / right | | `B` | "RE-ROUTE" banner |
| `V` | Merge | | `T` / `Y` | Car-on-ramp / ferry pictograms |
| `H` | Arrived (**chequered flag**) | | `A` `M` `S` `W` | (nothing renders) |

~~The decompiled table said `B` was the roundabout and `P` was the U-turn. On the real cluster, `B` prints "RE-ROUTE" and `P` draws a little car.~~ **That correction was itself wrong, and the automated photo sweep settled it (update, Dec 4):** `B` does print "RE-ROUTE" — but `P` is no car; it draws a **right-facing U-turn arrow**, mirrored by `O` on the left. The actual car pictogram is `T`, which the earlier probe had filed as "roundabout, exit left" — a quick glance at a small glyph, disproven the moment the sweep photographed every token in one sitting. And the arrival token `H` renders a **chequered flag**, not a tick. The corrected table above is now photo-verified for all 24 tokens.

This changed shipping behavior: Google Maps never says which side a U-turn goes, but Indian U-turns cross the right lane, so the app now sends `P` for every U-turn — before the sweep, riders got a backwards arrow (or, per the original bad mapping, would have gotten a ferry). Without the probe, every U-turn would have shown a ferry and every roundabout a rerouting error — the kind of bug you only catch because the hardware is honest. And without the *automated* sweep, the probe's own mistakes would have stayed in the docs — the kind of bug you only catch because you made the hardware easy to photograph.

## Feeding it from Google Maps

The phone side needs no Maps API: Android apps with notification access can read Google Maps' navigation notifications, which carry the maneuver text, distance, road name and ETA.

<img src="/images/posts/gmaps-notification.jpg" alt="The raw material: the Maps navigation notification, Head toward Thirunavukkarasu Rd, arrive 4:20 am" class="phone-shot" />

The app parses the English phrasing ("At the roundabout, take the 3rd exit"), maps it to a token, and ships the frame. The same guidance, re-rendered on the bike a moment later:

<img src="/images/posts/xpulse-cluster-nav-live.jpg" alt="The cluster's navigation page: straight-ahead arrow, 0 m, ETA 04:28 — the frame in the wild" class="cluster-shot" />

Two quirks from the road:

- **Straight sections have no ETA.** The notification just says "Continue straight" — early builds gated forwarding on an ETA being present, so the cluster went blank on every long straight. The `G` token now forwards without one.
- **The cluster shows one page at a time.** Any frame you send replaces what's on screen — including the app's own 30-second battery heartbeat, which used to erase the nav arrow. The heartbeat now re-states the navigation frame while a route is fresh.

## What's still unknown

- The `32 65` status-frame payload — a keep-alive, a version marker, or a state report; the unique-frame archive is watching for its first change
- Whether the phone can read anything richer back (fuel, odometer) — almost certainly not from this service; that data would live on the CAN bus, not BLE
- The `nextDirection` and `secondRoundabout` tail fields beyond "the cluster accepts them"

Everything above is implemented in [`Protocol.kt`](https://github.com/iammohan01/xpulse/blob/main/app/src/main/java/com/xpulse/ride/Protocol.kt) with the evidence for each claim in comments, and the heavier specs — including the Xtreme 125R origin and the separate encrypted TCU stack — are in the [docs folder](https://github.com/iammohan01/xpulse/tree/main/docs). If you probe something new on your own cluster, the dev screen's token sweep makes it a five-minute job — tell me what you find.

---

### Update log

**December 4, 2026** — The direction-token table was corrected and is now fully photo-verified. The earlier build of this page carried two mistakes from the first manual probe: `P` was listed as a car pictogram (it is actually the **right U-turn**; `O` is the left one), and `T` was listed as "roundabout, exit left" (it is actually the **car-on-ramp pictogram**). `H` renders a **chequered flag**, not a tick. The fix came from automating the probe: the app's dev screen now has a one-tap sweep that sends all 24 tokens in sequence and photographs each render with the in-app camera, so the mapping is evidence, not memory. Real-ride behavior changed too — Maps U-turns now send `P`, so the cluster's arrow finally points the way the maneuver actually goes. Three parser bugs harvested from a live-ride notification dump were fixed in the same round: mid-route "Rerouting…" updates no longer trigger phantom arrivals (they now show the `B` RE-ROUTE banner), distance-less maneuvers near the destination now update the cluster instead of going stale, and straight-stretch guidance carries forward instead of blanking.

*Corrections to this page are tracked in the [repo's commit history](https://github.com/iammohan01/xpulse). Protocol claims marked "verified" are backed by captured frames or photographs in the repo; anything still labelled an inference is exactly that.*
