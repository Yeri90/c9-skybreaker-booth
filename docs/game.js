/**
 * C9 SKYBREAKER — 60-FPS Event Booth Pro-Gamer Reflex, Flick & Strafe Arcade
 * Built for Cloud9 x JetBrains: Sky's The Limit Hackathon 2026 (Category 3).
 * 100% Original Sci-Fi Stratos IP · Zero External Dependencies · Offline Kiosk Ready.
 */
(function () {
  const STORAGE_KEY = "c9_skybreaker_booth_lb_v1";
  const CONFIG_KEY = "c9_skybreaker_booth_cfg_v1";

  const DEFAULT_BENCHMARKS = [
    { tag: "C9_OXY_BENCH", squad: "C9 PRO BENCH", score: 18450, rt_ms: 174, acc: 94, rating: "STRATOS GRANDMASTER", ts: "BENCHMARK" },
    { tag: "C9_BLABER_B", squad: "C9 PRO BENCH", score: 15900, rt_ms: 196, acc: 91, rating: "C9 VARSITY PRO", ts: "BENCHMARK" },
    { tag: "C9GC_SKY", squad: "C9 GC BENCH", score: 14620, rt_ms: 208, acc: 89, rating: "C9 VARSITY PRO", ts: "BENCHMARK" },
    { tag: "STRATOS_ACE", squad: "BOOTH STAFF", score: 11800, rt_ms: 242, acc: 84, rating: "SKY CONTENDER", ts: "BENCHMARK" },
    { tag: "CLOUD_ROOKIE", squad: "FAN ENTRY", score: 8450, rt_ms: 295, acc: 78, rating: "ROOKIE CHALLENGER", ts: "BENCHMARK" },
  ];

  const cfg = Object.assign(
    {
      boothTitle: "CLOUD9 FAN FEST — ARENA BOOTH #1",
      durationSec: 75, // 75s Standard (3 x 25s waves) or 45s Express (3 x 15s waves)
      crosshair: "cross", // cross | dot | ring
      screenShake: true,
    },
    JSON.parse(localStorage.getItem(CONFIG_KEY) || "{}")
  );

  function loadLeaderboard() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (Array.isArray(raw) && raw.length > 0) return raw;
    } catch (_) {}
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_BENCHMARKS));
    return DEFAULT_BENCHMARKS.slice();
  }

  function saveLeaderboard(rows) {
    rows.sort((a, b) => b.score - a.score);
    const trimmed = rows.slice(0, 25);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    return trimmed;
  }

  const game = {
    mode: "attract", // attract | countdown | playing | summary
    countdownLeft: 0,
    timeElapsed: 0,
    wave: 1,
    score: 0,
    streak: 0,
    maxStreak: 0,
    shotsFired: 0,
    shotsHit: 0,
    bullseyes: 0,
    flickRtsMs: [],
    trackActiveSec: 0,
    trackTotalSec: 0,
    clutchTargetsSpawned: 0,
    clutchTargetsCleared: 0,
    decoysHit: 0,
    decoysAvoided: 0,

    needAnchorClick: false,
    targets: [],
    particles: [],
    popups: [],
    clouds: [],
    shakeMag: 0,
    trackTickAcc: 0,
    autoResetSec: 16,
    typingTag: false,
    scoreSubmittedThisRun: false,
    mouse: { x: 480, y: 300, down: false, inside: false },
  };

  for (let i = 0; i < 18; i++) {
    game.clouds.push({
      x: Math.random() * 1200,
      y: 40 + Math.random() * 520,
      r: 36 + Math.random() * 78,
      spd: 10 + Math.random() * 24,
      alpha: 0.025 + Math.random() * 0.04,
    });
  }

  let canvas, ctx, W = 960, H = 580;

  function waveDuration() {
    return cfg.durationSec / 3.0;
  }

  function currentWaveIndex() {
    const wd = waveDuration();
    if (game.timeElapsed < wd) return 1;
    if (game.timeElapsed < wd * 2) return 2;
    return 3;
  }

  function spawnParticles(x, y, color, count, speedScale) {
    for (let i = 0; i < count; i++) {
      if (game.particles.length >= 180) game.particles.shift();
      const ang = Math.random() * Math.PI * 2;
      const spd = (55 + Math.random() * 210) * (speedScale || 1);
      game.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.38 + Math.random() * 0.28,
        maxLife: 0.66,
        r: 2.2 + Math.random() * 3.6,
        color,
      });
    }
  }

  function addPopup(x, y, text, color) {
    if (game.popups.length >= 24) game.popups.shift();
    game.popups.push({ x, y, text, color, life: 0.82, maxLife: 0.82 });
  }

  function spawnWave1Target() {
    game.targets = [];
    if (game.needAnchorClick) {
      game.targets.push({
        kind: "anchor",
        x: W * 0.5,
        y: H * 0.52,
        r: 24,
        bornAt: performance.now(),
      });
    } else {
      const ang = Math.random() * Math.PI * 2;
      const dist = 135 + Math.random() * Math.min(220, Math.min(W, H) * 0.34);
      const tx = Math.max(64, Math.min(W - 64, W * 0.5 + Math.cos(ang) * dist));
      const ty = Math.max(76, Math.min(H - 64, H * 0.52 + Math.sin(ang) * dist * 0.78));
      game.targets.push({
        kind: "flick",
        x: tx,
        y: ty,
        r: 27,
        bornAt: performance.now(),
      });
    }
  }

  function spawnWave2Glider() {
    const y = 125 + Math.random() * (H - 240);
    const dir = Math.random() < 0.5 ? 1 : -1;
    game.targets.push({
      kind: "glider",
      x: W * (0.25 + Math.random() * 0.5),
      y,
      vx: dir * (165 + Math.random() * 95),
      vy: (Math.random() - 0.5) * 85,
      r: 36,
      hp: 1.0,
      reverseTimer: 0.65 + Math.random() * 0.95,
      locked: false,
    });
  }

  function spawnWave3Cluster() {
    game.targets = game.targets.filter((t) => t.ttl > 0);
    while (game.targets.filter((t) => t.kind === "threat").length < 2) {
      const x = 85 + Math.random() * (W - 170);
      const y = 105 + Math.random() * (H - 190);
      if (game.targets.some((o) => Math.hypot(o.x - x, o.y - y) < 86)) continue;
      game.clutchTargetsSpawned++;
      game.targets.push({
        kind: "threat",
        x,
        y,
        r: 26,
        ttl: 1.65,
        maxTtl: 1.65,
        bornAt: performance.now(),
      });
    }
    if (game.targets.filter((t) => t.kind === "decoy").length < 1 && Math.random() < 0.72) {
      const x = 95 + Math.random() * (W - 190);
      const y = 110 + Math.random() * (H - 200);
      if (!game.targets.some((o) => Math.hypot(o.x - x, o.y - y) < 92)) {
        game.targets.push({
          kind: "decoy",
          x,
          y,
          r: 25,
          ttl: 1.55,
          maxTtl: 1.55,
        });
      }
    }
  }

  function startCountdown() {
    window.SKY_AUDIO.ensure();
    document.getElementById("summaryModal").style.display = "none";
    game.mode = "countdown";
    game.countdownLeft = 2.4;
    game.timeElapsed = 0;
    game.wave = 1;
    game.score = 0;
    game.streak = 0;
    game.maxStreak = 0;
    game.shotsFired = 0;
    game.shotsHit = 0;
    game.bullseyes = 0;
    game.flickRtsMs = [];
    game.trackActiveSec = 0;
    game.trackTotalSec = 0;
    game.clutchTargetsSpawned = 0;
    game.clutchTargetsCleared = 0;
    game.decoysHit = 0;
    game.decoysAvoided = 0;
    game.targets = [];
    game.particles = [];
    game.popups = [];
    game.needAnchorClick = true;
    game.scoreSubmittedThisRun = false;
    window.SKY_AUDIO.playWaveShift();
  }

  function beginActivePlay() {
    game.mode = "playing";
    game.wave = 1;
    game.needAnchorClick = true;
    spawnWave1Target();
  }

  function computeSkillMetrics() {
    const accPct = game.shotsFired > 0 ? Math.round((100 * game.shotsHit) / game.shotsFired) : 100;
    const sortedRt = game.flickRtsMs.slice().sort((a, b) => a - b);
    const medRt = sortedRt.length > 0 ? Math.round(sortedRt[Math.floor(sortedRt.length / 2)]) : 280;
    const snapScore = Math.round(Math.max(18, Math.min(100, 118 - (medRt - 150) * 0.24)));
    const trackPct = game.trackTotalSec > 0 ? Math.round(Math.min(100, (100 * game.trackActiveSec) / (game.trackTotalSec * 0.72))) : 65;
    const totalDecoyDecisions = game.decoysAvoided + game.decoysHit + game.clutchTargetsCleared;
    const discPct = totalDecoyDecisions > 0
      ? Math.round(Math.max(15, Math.min(100, (100 * (game.clutchTargetsCleared + game.decoysAvoided - game.decoysHit * 1.5)) / Math.max(1, totalDecoyDecisions))))
      : 85;

    let rating = "ROOKIE CHALLENGER";
    if (game.score >= 16500) rating = "STRATOS GRANDMASTER";
    else if (game.score >= 12500) rating = "C9 VARSITY PRO";
    else if (game.score >= 8500) rating = "SKY CONTENDER";

    return { accPct, medRt, snapScore, trackPct, discPct, rating };
  }

  function finishRun() {
    game.mode = "summary";
    game.targets = [];
    game.autoResetSec = 18;
    window.SKY_AUDIO.playFinishFanfare();

    const m = computeSkillMetrics();
    document.getElementById("sumScore").textContent = Math.round(game.score).toLocaleString();
    document.getElementById("sumRating").textContent = m.rating;
    document.getElementById("sumRt").textContent = `${m.medRt} ms`;
    document.getElementById("sumAcc").textContent = `${m.accPct}%`;
    document.getElementById("sumTrack").textContent = `${m.trackPct}%`;
    document.getElementById("sumStreak").textContent = `x${game.maxStreak}`;

    document.getElementById("playerTagInput").value = "";
    document.getElementById("saveScoreBtn").disabled = false;
    document.getElementById("saveScoreBtn").textContent = "SAVE TO BOOTH LEADERBOARD";
    document.getElementById("summaryModal").style.display = "grid";
    drawSkillRadar(m);
  }

  function drawSkillRadar(m) {
    const rc = document.getElementById("radarCanvas");
    if (!rc) return;
    const rctx = rc.getContext("2d");
    const rw = rc.width, rh = rc.height;
    rctx.clearRect(0, 0, rw, rh);
    const cx = rw / 2, cy = rh / 2 + 4, maxR = 74;

    const axes = [
      { label: `SNAP ${m.snapScore}`, val: m.snapScore / 100, ang: -Math.PI / 2 },
      { label: `ACC ${m.accPct}%`, val: m.accPct / 100, ang: 0 },
      { label: `TRACK ${m.trackPct}%`, val: m.trackPct / 100, ang: Math.PI / 2 },
      { label: `CLUTCH ${m.discPct}%`, val: m.discPct / 100, ang: Math.PI },
    ];

    [0.35, 0.68, 1.0].forEach((ring) => {
      rctx.strokeStyle = "rgba(56, 189, 248, 0.22)";
      rctx.lineWidth = 1;
      rctx.beginPath();
      axes.forEach((ax, i) => {
        const px = cx + Math.cos(ax.ang) * maxR * ring;
        const py = cy + Math.sin(ax.ang) * maxR * ring;
        if (i === 0) rctx.moveTo(px, py); else rctx.lineTo(px, py);
      });
      rctx.closePath();
      rctx.stroke();
    });

    rctx.fillStyle = "rgba(0, 174, 239, 0.28)";
    rctx.strokeStyle = "#00aeef";
    rctx.lineWidth = 2.2;
    rctx.beginPath();
    axes.forEach((ax, i) => {
      const v = Math.max(0.18, Math.min(1.0, ax.val));
      const px = cx + Math.cos(ax.ang) * maxR * v;
      const py = cy + Math.sin(ax.ang) * maxR * v;
      if (i === 0) rctx.moveTo(px, py); else rctx.lineTo(px, py);
    });
    rctx.closePath();
    rctx.fill();
    rctx.stroke();

    rctx.fillStyle = "#bae6fd";
    rctx.font = "700 11px system-ui, sans-serif";
    rctx.textAlign = "center";
    axes.forEach((ax) => {
      const lx = cx + Math.cos(ax.ang) * (maxR + 22);
      const ly = cy + Math.sin(ax.ang) * (maxR + 17) + 4;
      rctx.fillText(ax.label, lx, ly);
    });
  }

  function handlePointerDown(px, py) {
    game.mouse.x = px;
    game.mouse.y = py;
    game.mouse.down = true;

    if (game.mode === "attract") {
      startCountdown();
      return;
    }
    if (game.mode !== "playing") return;

    // Wave 2 uses continuous tracking beam, no click penalty
    if (game.wave === 2) return;

    game.shotsFired++;
    let hitTarget = null;
    let bestDist = 1e9;
    for (const t of game.targets) {
      const d = Math.hypot(px - t.x, py - t.y);
      if (d <= t.r + 5 && d < bestDist) {
        bestDist = d;
        hitTarget = t;
      }
    }

    if (!hitTarget) {
      game.streak = 0;
      window.SKY_AUDIO.playMiss();
      addPopup(px, py - 12, "MISS", "#94a3b8");
      return;
    }

    if (hitTarget.kind === "anchor") {
      game.shotsFired--; // Calibration click doesn't count against accuracy
      game.needAnchorClick = false;
      window.SKY_AUDIO.playHit(2, false);
      spawnParticles(hitTarget.x, hitTarget.y, "#38bdf8", 12, 0.7);
      spawnWave1Target();
      return;
    }

    if (hitTarget.kind === "flick") {
      const rt = Math.max(95, performance.now() - hitTarget.bornAt);
      game.flickRtsMs.push(rt);
      game.shotsHit++;
      game.streak++;
      game.maxStreak = Math.max(game.maxStreak, game.streak);
      const isBull = bestDist <= hitTarget.r * 0.42;
      if (isBull) game.bullseyes++;

      const speedBonus = Math.round(Math.max(0, 480 - rt) * 0.85);
      const mult = 1 + Math.min(2.0, game.streak * 0.12);
      const pts = Math.round((220 + speedBonus + (isBull ? 130 : 0)) * mult);
      game.score += pts;

      if (cfg.screenShake) game.shakeMag = isBull ? 5.5 : 3.2;
      window.SKY_AUDIO.playHit(game.streak, isBull);
      spawnParticles(hitTarget.x, hitTarget.y, isBull ? "#facc15" : "#00aeef", isBull ? 24 : 16, 1.0);
      addPopup(hitTarget.x, hitTarget.y - 16, `${isBull ? "BULLSEYE " : ""}+${pts} (${Math.round(rt)}ms)`, isBull ? "#fde047" : "#7dd3fc");

      game.needAnchorClick = true;
      spawnWave1Target();
      return;
    }

    if (hitTarget.kind === "threat") {
      const rt = Math.max(100, performance.now() - hitTarget.bornAt);
      game.flickRtsMs.push(rt);
      game.shotsHit++;
      game.clutchTargetsCleared++;
      game.streak++;
      game.maxStreak = Math.max(game.maxStreak, game.streak);
      const mult = 1 + Math.min(2.5, game.streak * 0.15);
      const pts = Math.round((310 + Math.max(0, 380 - rt * 0.4)) * mult);
      game.score += pts;

      if (cfg.screenShake) game.shakeMag = 5.0;
      window.SKY_AUDIO.playHit(game.streak + 2, true);
      spawnParticles(hitTarget.x, hitTarget.y, "#f43f5e", 22, 1.15);
      addPopup(hitTarget.x, hitTarget.y - 18, `CLUTCH +${pts}`, "#fda4af");

      game.targets = game.targets.filter((t) => t !== hitTarget);
      spawnWave3Cluster();
      return;
    }

    if (hitTarget.kind === "decoy") {
      game.shotsFired--; // Penalty target, not an accuracy hit
      game.decoysHit++;
      game.streak = 0;
      game.score = Math.max(0, game.score - 250);
      if (cfg.screenShake) game.shakeMag = 8.5;
      window.SKY_AUDIO.playDecoyPenalty();
      spawnParticles(hitTarget.x, hitTarget.y, "#f59e0b", 20, 1.1);
      addPopup(hitTarget.x, hitTarget.y - 18, "EMP DECOY! -250", "#fbbf24");
      game.targets = game.targets.filter((t) => t !== hitTarget);
      spawnWave3Cluster();
    }
  }

  function updateSimulation(dt) {
    // Parallax background clouds
    for (const cl of game.clouds) {
      cl.x += cl.spd * dt;
      if (cl.x - cl.r > W) cl.x = -cl.r;
    }

    // Particles & floating callouts
    for (let i = game.particles.length - 1; i >= 0; i--) {
      const p = game.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.92;
      p.vy *= 0.92;
      p.life -= dt;
      if (p.life <= 0) game.particles.splice(i, 1);
    }
    for (let i = game.popups.length - 1; i >= 0; i--) {
      const pp = game.popups[i];
      pp.y -= 36 * dt;
      pp.life -= dt;
      if (pp.life <= 0) game.popups.splice(i, 1);
    }
    game.shakeMag = Math.max(0, game.shakeMag - 26 * dt);

    if (game.mode === "countdown") {
      game.countdownLeft -= dt;
      if (game.countdownLeft <= 0) beginActivePlay();
      return;
    }

    if (game.mode === "summary") {
      if (!game.typingTag) {
        game.autoResetSec -= dt;
        const lbl = document.getElementById("autoResetNote");
        if (lbl) lbl.textContent = `Booth Kiosk Auto-Reset to Next Player in ${Math.max(1, Math.ceil(game.autoResetSec))}s...`;
        if (game.autoResetSec <= 0) {
          document.getElementById("summaryModal").style.display = "none";
          game.mode = "attract";
        }
      }
      return;
    }

    if (game.mode !== "playing") return;

    game.timeElapsed += dt;
    if (game.timeElapsed >= cfg.durationSec) {
      finishRun();
      return;
    }

    const newWave = currentWaveIndex();
    if (newWave !== game.wave) {
      game.wave = newWave;
      game.targets = [];
      window.SKY_AUDIO.playWaveShift();
      addPopup(W * 0.5, H * 0.25, newWave === 2 ? "WAVE 2: STRAFE-TRACK LOCK!" : "WAVE 3: CLUTCH OVERDRIVE!", "#38bdf8");
      if (newWave === 2) spawnWave2Glider();
      if (newWave === 3) spawnWave3Cluster();
    }

    if (game.wave === 2) {
      if (game.targets.length === 0) spawnWave2Glider();
      game.trackTotalSec += dt;
      for (let i = game.targets.length - 1; i >= 0; i--) {
        const g = game.targets[i];
        g.x += g.vx * dt;
        g.y += g.vy * dt;
        g.reverseTimer -= dt;
        if (g.x < 75 || g.x > W - 75) g.vx *= -1;
        if (g.y < 105 || g.y > H - 90) g.vy *= -1;
        if (g.reverseTimer <= 0) {
          g.vx = -g.vx * (0.88 + Math.random() * 0.28);
          g.vy = (Math.random() - 0.5) * 140;
          g.reverseTimer = 0.55 + Math.random() * 0.95;
        }
        const dist = Math.hypot(game.mouse.x - g.x, game.mouse.y - g.y);
        g.locked = dist <= g.r + 12;
        if (g.locked) {
          game.trackActiveSec += dt;
          g.hp -= dt * 0.88;
          const mult = 1 + Math.min(3.0, game.streak * 0.16);
          game.score += dt * 420 * mult;
          game.trackTickAcc += dt;
          if (game.trackTickAcc >= 0.085) {
            game.trackTickAcc = 0;
            window.SKY_AUDIO.playTrackTick(1.0 - Math.max(0, g.hp));
            spawnParticles(g.x, g.y, "#38bdf8", 2, 0.45);
          }
          if (g.hp <= 0) {
            game.streak += 2;
            game.maxStreak = Math.max(game.maxStreak, game.streak);
            game.score += 450;
            if (cfg.screenShake) game.shakeMag = 5.0;
            window.SKY_AUDIO.playHit(game.streak, true);
            spawnParticles(g.x, g.y, "#10b981", 26, 1.15);
            addPopup(g.x, g.y - 18, "GLIDER SHATTERED +450!", "#6ee7b7");
            game.targets.splice(i, 1);
            spawnWave2Glider();
          }
        }
      }
    } else if (game.wave === 3) {
      if (game.targets.filter((t) => t.kind === "threat").length === 0) spawnWave3Cluster();
      for (let i = game.targets.length - 1; i >= 0; i--) {
        const t = game.targets[i];
        t.ttl -= dt;
        if (t.ttl <= 0) {
          if (t.kind === "threat") {
            game.streak = 0;
            addPopup(t.x, t.y, "EXPIRED", "#64748b");
          } else if (t.kind === "decoy") {
            game.decoysAvoided++;
          }
          game.targets.splice(i, 1);
          spawnWave3Cluster();
        }
      }
    }

    updateHudStrip();
  }

  function updateHudStrip() {
    const rem = Math.max(0, cfg.durationSec - game.timeElapsed);
    document.getElementById("hudTime").textContent = `${rem.toFixed(1)}s`;
    document.getElementById("hudScore").textContent = Math.round(game.score).toLocaleString();
    document.getElementById("hudStreak").textContent = `x${game.streak}`;
    const waveNames = {
      1: "WAVE 1/3 · SNAP-FLICK DRILL",
      2: "WAVE 2/3 · STRAFE-TRACK BEAM",
      3: "WAVE 3/3 · CLUTCH OVERDRIVE",
    };
    document.getElementById("hudWave").textContent = game.mode === "playing" ? waveNames[game.wave] : "BOOTH READY";
  }

  function renderArena() {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    W = Math.max(540, Math.floor(rect.width));
    H = Math.max(440, Math.floor(rect.height));
    if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
      canvas.width = W * dpr;
      canvas.height = H * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    if (game.shakeMag > 0.2) {
      ctx.translate((Math.random() - 0.5) * game.shakeMag, (Math.random() - 0.5) * game.shakeMag);
    }

    // Deep stratospheric sky gradient
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#051124");
    bg.addColorStop(1, "#081b36");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle tactical horizon grid
    ctx.strokeStyle = "rgba(0, 174, 239, 0.08)";
    ctx.lineWidth = 1;
    for (let x = 48; x < W; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 48; y < H; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    // Drifting clouds
    for (const cl of game.clouds) {
      ctx.fillStyle = `rgba(125, 211, 252, ${cl.alpha})`;
      ctx.beginPath();
      ctx.arc(cl.x, cl.y, cl.r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (game.mode === "attract") {
      const pulse = 0.85 + 0.15 * Math.sin(performance.now() * 0.004);
      ctx.save();
      ctx.strokeStyle = `rgba(0, 174, 239, ${0.45 * pulse})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(W * 0.5, H * 0.46, 118 * pulse, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "#00aeef";
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(cfg.boothTitle, W * 0.5, H * 0.27);

      ctx.fillStyle = "#f8fafc";
      ctx.font = "900 40px system-ui, sans-serif";
      ctx.fillText("CLOUD9 SKYBREAKER", W * 0.5, H * 0.38);

      ctx.fillStyle = "#bae6fd";
      ctx.font = "600 16px system-ui, sans-serif";
      ctx.fillText(`${cfg.durationSec}-Second Pro Gamer Reflex Gauntlet · Flick · Strafe-Track · Clutch Discipline`, W * 0.5, H * 0.45);

      ctx.fillStyle = "#00aeef";
      ctx.fillRect(W * 0.5 - 195, H * 0.54, 390, 54);
      ctx.fillStyle = "#021322";
      ctx.font = "800 17px system-ui, sans-serif";
      ctx.fillText("▶ CLICK ARENA OR PRESS SPACE TO PLAY", W * 0.5, H * 0.54 + 33);

      ctx.fillStyle = "#94a3b8";
      ctx.font = "600 13px monospace";
      ctx.fillText("NO TUTORIAL NEEDED · AUTO-RESETS BETWEEN PLAYERS · 100% OFFLINE BOOTH READY", W * 0.5, H * 0.72);
      ctx.restore();
    } else if (game.mode === "countdown") {
      ctx.fillStyle = "#38bdf8";
      ctx.font = "900 76px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(Math.ceil(game.countdownLeft).toString(), W * 0.5, H * 0.5);
      ctx.font = "700 18px monospace";
      ctx.fillStyle = "#e2e8f0";
      ctx.fillText("LOCK IN — CENTER YOUR CROSSHAIR", W * 0.5, H * 0.58);
      ctx.textAlign = "left";
    } else if (game.mode === "playing") {
      // Wave instruction micro-banner at top of arena
      ctx.fillStyle = "rgba(5, 13, 26, 0.78)";
      ctx.fillRect(W * 0.5 - 245, 12, 490, 32);
      ctx.strokeStyle = "rgba(0, 174, 239, 0.45)";
      ctx.strokeRect(W * 0.5 - 245, 12, 490, 32);
      ctx.fillStyle = "#bae6fd";
      ctx.font = "700 12.5px monospace";
      ctx.textAlign = "center";
      const hint =
        game.wave === 1
          ? (game.needAnchorClick ? "TAP BLUE CENTER ANCHOR → SNAP-FLICK TARGET!" : "SNAP & CLICK AERO-NODE! (GOLD CORE = BULLSEYE)")
          : game.wave === 2
          ? "HOLD CROSSHAIR INSIDE MOVING STRATOS-GLIDER (NO CLICK NEEDED!)"
          : "SHOOT CRIMSON THREAT CORES — DO NOT SHOOT AMBER EMP DECOYS!";
      ctx.fillText(hint, W * 0.5, 32);
      ctx.textAlign = "left";

      // Draw targets
      for (const t of game.targets) {
        if (t.kind === "anchor") {
          ctx.strokeStyle = "#38bdf8";
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = "rgba(0, 174, 239, 0.25)";
          ctx.fill();
          ctx.fillStyle = "#e0f2fe";
          ctx.font = "700 10px monospace";
          ctx.textAlign = "center";
          ctx.fillText("ANCHOR", t.x, t.y + 3);
          ctx.textAlign = "left";
        } else if (t.kind === "flick") {
          const g = ctx.createRadialGradient(t.x, t.y, 3, t.x, t.y, t.r + 10);
          g.addColorStop(0, "rgba(0, 174, 239, 0.55)");
          g.addColorStop(1, "rgba(0, 174, 239, 0)");
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(t.x, t.y, t.r + 10, 0, Math.PI * 2); ctx.fill();

          ctx.fillStyle = "#0ea5e9";
          ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "#e0f2fe";
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.fillStyle = "#facc15";
          ctx.beginPath(); ctx.arc(t.x, t.y, t.r * 0.38, 0, Math.PI * 2); ctx.fill();
        } else if (t.kind === "glider") {
          if (t.locked) {
            ctx.strokeStyle = "#10b981";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(W * 0.5, H - 14);
            ctx.lineTo(t.x, t.y);
            ctx.stroke();
          }
          ctx.strokeStyle = t.locked ? "#10b981" : "#38bdf8";
          ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = t.locked ? "rgba(16, 185, 129, 0.25)" : "rgba(56, 189, 248, 0.16)";
          ctx.fill();

          // HP arc
          ctx.strokeStyle = "#facc15";
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(t.x, t.y, t.r + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, t.hp));
          ctx.stroke();
        } else if (t.kind === "threat") {
          const frac = Math.max(0, t.ttl / t.maxTtl);
          ctx.fillStyle = "rgba(244, 63, 94, 0.85)";
          ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "#ffe4e6";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(t.x, t.y, t.r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
          ctx.stroke();
        } else if (t.kind === "decoy") {
          // Amber Hexagonal EMP Hazard Decoy
          ctx.fillStyle = "rgba(245, 158, 11, 0.24)";
          ctx.strokeStyle = "#f59e0b";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (Math.PI / 3) * k;
            const hx = t.x + Math.cos(a) * t.r;
            const hy = t.y + Math.sin(a) * t.r;
            if (k === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#fde68a";
          ctx.font = "800 13px monospace";
          ctx.textAlign = "center";
          ctx.fillText("✕", t.x, t.y + 4);
          ctx.textAlign = "left";
        }
      }
    }

    // Particles
    for (const p of game.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating score popups
    ctx.font = "800 13px monospace";
    ctx.textAlign = "center";
    for (const pp of game.popups) {
      ctx.globalAlpha = Math.max(0, pp.life / pp.maxLife);
      ctx.fillStyle = pp.color;
      ctx.fillText(pp.text, pp.x, pp.y);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = "left";

    // Custom Pro Esports Crosshair
    if (game.mouse.inside) {
      const mx = game.mouse.x, my = game.mouse.y;
      ctx.strokeStyle = "#6ee7b7";
      ctx.fillStyle = "#6ee7b7";
      ctx.lineWidth = 2;
      if (cfg.crosshair === "dot") {
        ctx.beginPath(); ctx.arc(mx, my, 3.2, 0, Math.PI * 2); ctx.fill();
      } else if (cfg.crosshair === "ring") {
        ctx.beginPath(); ctx.arc(mx, my, 9, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(mx, my, 2, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(mx - 11, my); ctx.lineTo(mx - 4, my);
        ctx.moveTo(mx + 4, my); ctx.lineTo(mx + 11, my);
        ctx.moveTo(mx, my - 11); ctx.lineTo(mx, my - 4);
        ctx.moveTo(mx, my + 4); ctx.lineTo(mx, my + 11);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  function renderLeaderboardUI(highlightTag) {
    const rows = loadLeaderboard();
    const tbody = document.getElementById("lbBody");
    tbody.innerHTML = rows
      .slice(0, 12)
      .map((r, idx) => {
        const isHi = highlightTag && r.tag === highlightTag;
        return `<tr class="${isHi ? "hi-row" : ""}">
          <td>#${idx + 1}</td>
          <td><strong>${r.tag}</strong><div class="sq-sub">${r.squad || "FAN"}</div></td>
          <td class="mono-sc">${Number(r.score).toLocaleString()}</td>
          <td>${r.rt_ms}ms · ${r.acc}%</td>
        </tr>`;
      })
      .join("");
  }

  function exportBoothCsv() {
    const rows = loadLeaderboard();
    const csvLines = ["rank,gamertag,squad,score,median_rt_ms,accuracy_pct,tier,timestamp"];
    rows.forEach((r, i) => {
      csvLines.push(`${i + 1},"${r.tag}","${r.squad || ""}",${r.score},${r.rt_ms},${r.acc},"${r.rating}","${r.ts || ""}"`);
    });
    const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "Cloud9_Skybreaker_Booth_Leaderboard.csv";
    a.click();
  }

  function init() {
    canvas = document.getElementById("arenaCanvas");
    ctx = canvas.getContext("2d");

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }

    const toLocal = (ev) => {
      const r = canvas.getBoundingClientRect();
      return { x: ev.clientX - r.left, y: ev.clientY - r.top };
    };

    canvas.addEventListener("mousemove", (e) => {
      const p = toLocal(e);
      game.mouse.x = p.x;
      game.mouse.y = p.y;
      game.mouse.inside = true;
    });
    canvas.addEventListener("mouseleave", () => { game.mouse.inside = false; });
    canvas.addEventListener("mousedown", (e) => {
      const p = toLocal(e);
      handlePointerDown(p.x, p.y);
    });
    canvas.addEventListener("touchstart", (e) => {
      e.preventDefault();
      const t = e.touches[0];
      const r = canvas.getBoundingClientRect();
      handlePointerDown(t.clientX - r.left, t.clientY - r.top);
    }, { passive: false });
    canvas.addEventListener("touchmove", (e) => {
      e.preventDefault();
      const t = e.touches[0];
      const r = canvas.getBoundingClientRect();
      game.mouse.x = t.clientX - r.left;
      game.mouse.y = t.clientY - r.top;
      game.mouse.inside = true;
    }, { passive: false });

    window.addEventListener("keydown", (e) => {
      if (e.code === "Space" && !game.typingTag && (game.mode === "attract" || game.mode === "summary")) {
        e.preventDefault();
        startCountdown();
      }
      if (e.code === "Escape" && game.mode === "playing") {
        game.mode = "attract";
      }
    });

    // Post-Run Leaderboard Save
    const tagIn = document.getElementById("playerTagInput");
    tagIn.addEventListener("focus", () => { game.typingTag = true; });
    tagIn.addEventListener("blur", () => { game.typingTag = false; });

    document.getElementById("saveScoreBtn").onclick = () => {
      if (game.scoreSubmittedThisRun) return;
      const cleanTag = (tagIn.value || "C9_FAN").toUpperCase().replace(/[^A-Z0-9_\-]/g, "").slice(0, 12) || "C9_FAN";
      const squad = document.getElementById("squadSelect").value;
      const m = computeSkillMetrics();
      const rows = loadLeaderboard();
      rows.push({
        tag: cleanTag,
        squad,
        score: Math.round(game.score),
        rt_ms: m.medRt,
        acc: m.accPct,
        rating: m.rating,
        ts: new Date().toISOString().slice(0, 19),
      });
      saveLeaderboard(rows);
      game.scoreSubmittedThisRun = true;
      document.getElementById("saveScoreBtn").disabled = true;
      document.getElementById("saveScoreBtn").textContent = "✓ SAVED TO BOOTH STANDINGS!";
      renderLeaderboardUI(cleanTag);
    };

    document.getElementById("playNextBtn").onclick = () => startCountdown();
    document.getElementById("backAttractBtn").onclick = () => {
      document.getElementById("summaryModal").style.display = "none";
      game.mode = "attract";
    };

    // Audio & Booth Operator Controls
    const muteBtn = document.getElementById("muteBtn");
    muteBtn.onclick = () => {
      window.SKY_AUDIO.muted = !window.SKY_AUDIO.muted;
      muteBtn.textContent = window.SKY_AUDIO.muted ? "🔇 SFX OFF" : "🔊 SFX ON";
    };

    const opsDrawer = document.getElementById("opsDrawer");
    document.getElementById("opsToggleBtn").onclick = () => {
      opsDrawer.style.display = opsDrawer.style.display === "block" ? "none" : "block";
    };
    document.getElementById("cfgBoothTitle").value = cfg.boothTitle;
    document.getElementById("cfgDuration").value = String(cfg.durationSec);
    document.getElementById("cfgCrosshair").value = cfg.crosshair;

    document.getElementById("saveOpsBtn").onclick = () => {
      cfg.boothTitle = document.getElementById("cfgBoothTitle").value.trim() || "CLOUD9 FAN FEST — BOOTH #1";
      cfg.durationSec = Number(document.getElementById("cfgDuration").value) || 75;
      cfg.crosshair = document.getElementById("cfgCrosshair").value;
      localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg));
      opsDrawer.style.display = "none";
    };
    document.getElementById("exportCsvBtn").onclick = exportBoothCsv;
    document.getElementById("resetLbBtn").onclick = () => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_BENCHMARKS));
      renderLeaderboardUI();
    };

    renderLeaderboardUI();

    let lastTs = performance.now();
    function frameLoop(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      updateSimulation(dt);
      renderArena();
      requestAnimationFrame(frameLoop);
    }
    requestAnimationFrame(frameLoop);
  }

  window.addEventListener("DOMContentLoaded", init);
})();
