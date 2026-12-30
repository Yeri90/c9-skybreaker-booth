# C9 SKYBREAKER // Offline Event Booth Reflex, Flick & Strafe Arcade

[![License: MIT](https://img.shields.io/badge/License-MIT-00AEEF.svg)](LICENSE)
[![Category 3](https://img.shields.io/badge/Cloud9_x_JetBrains-Category_3_Event_Mini_Game-0284c7.svg)](https://cloud9.devpost.com/)
[![Offline PWA](https://img.shields.io/badge/Booth_Kiosk-100%25_Offline_PWA-10b981.svg)](AI_SHOWCASE.md)

**Play Live Right Now (Zero Install, Works 100% Offline):** **`https://yeri90.github.io/c9-skybreaker-booth/`**  
**JetBrains AI Workflow Case Study (`$1,000` Bonus Entry):** **[`AI_SHOWCASE.md`](AI_SHOWCASE.md)**

**C9 SKYBREAKER** is a fast-paced, 75-second (or 45-second Express Line) **pro-gamer reflex, flick-aim, strafe-tracking, and clutch trigger-discipline arcade mini-game** purpose-built for **Cloud9 live event booths** (**Category 3**). Built with **100% original sci-fi Stratos artwork & procedural WebAudio synthesis** (zero Riot Games IP, zero external CDNs), it runs at a locked 60 FPS even when convention-center Wi-Fi is completely unplugged.

---

## Why Cloud9 Event Staff & Fans Will Love It at a Live Booth

1. **Zero Tutorial, 75-Second 3-Wave Pro Skill Gauntlet:**
   - **Wave 1 — Snap-Flick Drill (`0–25s`):** Tap the blue center anchor → snap-flick radial *Aero-Nodes* (golden core = Bullseye + millisecond reaction-time speed bonus!).
   - **Wave 2 — Strafe-Track Beam (`25–50s`):** Hold your crosshair inside evasive *Stratos-Gliders* through realistic momentum reversals—no clicking required!
   - **Wave 3 — Clutch Overdrive (`50–75s`):** Rapidly eliminate shrinking **Crimson Threat Cores** while exercising pro trigger discipline to ignore **Amber Hexagonal EMP Decoys** (`-250 pts`).
2. **Pro Skill Pentagon Radar & Instant Offline Booth Leaderboard:**
   - Every player gets an instant **4-Axis Pro Gamer Skill Radar** (*Snap Speed*, *First-Shot Accuracy*, *Strafe Tracking*, *Clutch Discipline*), enters their Gamertag onto the **Local Top-25 Booth Leaderboard**, and an **18-second Kiosk Auto-Reset Timer** cleanly returns to the Attract Screen for the next fan in line!
3. **Built-In Booth Staff Operator Drawer (`⚙️ Booth Ops`):**
   - Customize the **Event Banner Title** (e.g., `"CLOUD9 FAN FEST — BOOTH #1"`), switch between **75s Standard** and **45s High-Traffic Express** modes, select crosshair styles, or **Export Daily Standings to `.CSV`** for Cloud9 merch & giveaway winners!

---

## Quick Start (Online or 100% Offline Kiosk)

- **Instant Web Kiosk:** Open **`https://yeri90.github.io/c9-skybreaker-booth/`** once—our Service Worker (`docs/sw.js`) caches 100% of the game locally for offline venue play.
- **Local Python Kiosk Server (JetBrains `.idea/runConfigurations` Included):**

```bash
# Run automated offline-integrity, PWA manifest & original-IP tests:
python -m unittest discover -s tests -v

# Launch local booth kiosk server at http://127.0.0.1:8090:
python tools/booth_kiosk_server.py --port 8090 --open
```

## License
Released under the [MIT License](LICENSE).
