---
title: "Hero's 140 MB companion app crawls like a modern OS on a decade-old machine — and its navigation still fails the one job it had. So I reverse-engineered the bike instead."
date: 2026-11-30
summary: "The Hero app wanted a cloud account, a dozen permissions, and my patience — then lagged through every screen and botched the one feature I cared about. What I actually wanted was a navigation arrow on my Xpulse's cluster. Here's how that turned into a full protocol reverse-engineering project."
---

I own a Hero Xpulse 210. The bike's TFT cluster supports turn-by-turn navigation, call alerts, and message notifications over Bluetooth — but only through the official Hero app.

That app is **140 MB** and asks for **46 permissions**. It wants an account. It wants my location, my contacts, my files, my precise everything. It phones home with telemetry. And it *runs* like it — every screen takes a breath before it draws, menus stutter, and the whole thing feels like **Windows 11 on 512 MB of RAM**: technically alive, spiritually dead. Then the one feature I actually cared about, the turn-by-turn navigation, was dog shit on top of it all — late arrows, wrong arrows, arrows that gave up mid-ride. And all I wanted was a left-turn arrow on my dashboard.

So I stopped being a user and became a problem.

## What came out of it first

Before the protocol story, the result — because this is the part I'm proud of. **[Xpulse Ride](https://github.com/iammohan01/xpulse) · [Get the APK from GitHub Releases](https://github.com/iammohan01/xpulse/releases)** — a ~1.8 MB app, no internet permission, that does the job the 140 MB one couldn't:

<div class="shot-row">
<img src="/images/posts/xpulse-app-home.jpg" alt="Xpulse Ride home: the cluster card on top, live trip telemetry, and the navigation card" class="phone-shot" />
<img src="/images/posts/xpulse-app-settings.jpg" alt="Settings: what to mirror to the cluster, bike name, and the Xpulse 210 paint-code themes" class="phone-shot" />
</div>

The navigation is the part that matters. Google Maps runs a route; its notification carries the maneuver; the app translates it and the cluster obeys:

<div class="shot-row">
<img src="/images/posts/gmaps-navigating.jpg" alt="Google Maps navigating toward Ramadoss St" class="phone-shot" />
<img src="/images/posts/xpulse-app-nav-follows.jpg" alt="The app follows: straight ahead, Ramadoss St, arrive 4:28 AM" class="phone-shot" />
</div>

And then the payoff — the bike's own dashboard, driven by my code, at 4 in the morning:

<img src="/images/posts/xpulse-cluster-nav-live.jpg" alt="The Xpulse 210 cluster showing the straight-ahead arrow and ETA from Google Maps, sent by Xpulse Ride" class="cluster-shot" />

The ongoing notification in the shade quietly reports the link state — "MyPulse · Connected" — right under Maps' own guidance:

<img src="/images/posts/xpulse-shade-notification.jpg" alt="The Maps guidance notification above Xpulse Ride's silent Connected notification" class="phone-shot" />

## Where the crack appeared

While poking around for prior art, I found **[Knight](https://github.com/thirdbyte/knight)** — a bare-bones app that mirrors battery level, calls, and messages onto the Hero Xtreme 125R's console. Someone had already reverse-engineered the Hero console protocol, documented the whole thing with evidence tags, and proven the obvious: you don't need 46 permissions to send a few bytes over BLE. No internet permission at all, actually.

Knight's protocol docs became my foundation. The Xpulse 210's cluster speaks the same family — ASCII frames over a Telit Terminal I/O profile — and its quirks (padded fields, music-tier frames, the credit-flow handshake) were already written down. But navigation? Knight never touched that, and the docs said the navigation frame layout was only partially understood.

## The second lucky find

Then I found **[Arjun P's write-up on reverse-engineering his Suzuki Connect](https://www.arjunp.pro/projects/suzuki-connect-re.html)** — and it had the exact idea I was missing.

He wanted Google Maps on *his* bike's display. His insight: **you don't need a maps API at all**. Google Maps already broadcasts every maneuver as an Android notification — "Turn left in 300 m" — and any app with notification access can read it. No key, no network, no cloud. He decoded his bike's 30-byte binary frames (GATT walk, JADX, Frida, the whole proper methodology) and built REDLINE to translate Maps notifications into his cluster's language.

His cluster; my cluster. Different bytes, identical trick.

## What came out of it

I spent the following weeks mapping the Xpulse 210's navigation frames: the direction-token bytes (verified by probing every letter A–Z against the live cluster — `N` is the roundabout, `B` shows "RE-ROUTE", `P` is inexplicably a car pictogram), the padded road-name field, the ETA encoding. The result is **[Xpulse Ride](https://github.com/iammohan01/xpulse)**: the app in the screenshots above.

When the first turn arrow appeared on the dashboard from a Google Maps notification, it felt like the bike had been mine all along and someone had just handed me the keys.

And one thing falls out of this design for free, which might be my favourite detail: **it works completely offline.** Google Maps has downloadable offline maps, and its navigation notifications fire exactly the same with no data connection at all. My app reads them locally and pushes the frames over Bluetooth — also local. So the entire pipeline — map tiles, guidance, cluster arrows — runs with the phone in airplane mode. No internet required, anywhere in the chain, ever. On a remote trail with zero signal, the arrows keep coming.

> **Field report from the lab** 🔬: most of this reverse engineering happened with the bike's ignition left on so the cluster would stay awake and talk to me. Hours of "just one more frame" later, the bike wouldn't crank — a **two-week-old bike with a drained battery**, sacrificed to science 🔋💀. Turns out the lights, the cluster and everything awake on ignition draw more than you'd think while they sit there politely waiting for frames. So there I was — this soldier took the screwdriver, pulled the battery out of the bike, and carried it to a shop for a recharge 🪖🪛😂. Pro tip: keep a charger handy, or probe faster ⚡.

## Credit where it's due

- **[Knight](https://github.com/thirdbyte/knight)** — for decoding the Hero console protocol and writing it all down.
- **[Arjun P](https://www.arjunp.pro/projects/suzuki-connect-re.html)** — for the notification-interception idea, and for showing how a reverse-engineering log should be kept (wrong turns included).

If your vehicle's companion app feels like spyware with a login screen: there's a decent chance the protocol underneath is small, friendly, and waiting to be documented. The hardware you bought is happier talking to you than to their cloud.
