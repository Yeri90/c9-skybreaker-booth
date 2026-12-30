# C9 SKYBREAKER — JetBrains Junie Agent Guidelines

## Project Mission
**C9 SKYBREAKER** is an offline-first, 60-FPS **Event Booth Reflex, Flick-Aim, Tracking & Clutch Discipline Mini-Game** built for **Cloud9 x JetBrains: Sky's The Limit Hackathon 2026 (Category 3: Event Mini Game)**.

## Strict Engineering & Design Invariants
1. **100% Original Sci-Fi Stratos IP (Riot Policy Compliance):**
   - Use strictly original names (*Aero-Nodes*, *Stratos-Gliders*, *Threat Cores*, *EMP Decoys*), procedural vector artwork, and synthesized WebAudio SFX. Never reference or recreate Riot Games characters, weapons, maps, or icons.
2. **True Zero-Wi-Fi Offline Event Booth Operation:**
   - Zero external CDN scripts, stylesheets, or remote audio/font dependencies in `docs/`.
   - Every asset in `docs/` must be pre-cached by `docs/sw.js` (`ServiceWorker`) so refreshing with venue Wi-Fi unplugged renders 100% of graphics, WebAudio SFX, and the `localStorage` Top-25 Booth Leaderboard.
3. **Sub-90-Second Booth Throughput & Zero-Tutorial UX:**
   - Runs in 3 intuitive 25s/30s skill waves (**75s Standard Booth Run** or **45s Express Line Mode**) with instant visual affordances, 1-click gamertag entry, Pro Skill Radar breakdown, and automatic 12-second kiosk attract-mode reset between players.
4. **60-FPS Zero-Stutter Loop:**
   - Pre-bounded particle and floating-text arrays (`<= 180` active particles), frame-rate-independent `dt` physics (`Math.min(0.05, dt)`), and sub-pixel HiDPI `devicePixelRatio` scaling.
