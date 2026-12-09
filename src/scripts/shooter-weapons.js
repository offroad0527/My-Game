/* Real-time vertical space shooter weapon ballistics, gadget ultimates, and boss bullet patterns. */

export const PLANET_SKY_THEMES = {
  1: {
    top: "#090b22", mid: "#1b1638", bot: "#311d42",
    star: "#fce7f3", streak: "#f9a8d4", nebA: "#f472b6", nebB: "#fbbf24",
    ringCol: "rgba(244,114,182,0.16)", horizonCol: "rgba(251,191,36,0.18)"
  },
  2: {
    top: "#031024", mid: "#072546", bot: "#0d3d61",
    star: "#e0f2fe", streak: "#38bdf8", nebA: "#38bdf8", nebB: "#2dd4bf",
    ringCol: "rgba(56,189,248,0.22)", horizonCol: "rgba(45,212,191,0.2)"
  },
  3: {
    top: "#160c1d", mid: "#2a1729", bot: "#422524",
    star: "#fef3c7", streak: "#fb923c", nebA: "#f59e0b", nebB: "#fb7185",
    ringCol: "rgba(251,191,36,0.18)", horizonCol: "rgba(249,115,22,0.2)"
  },
  4: {
    top: "#05091e", mid: "#0b1e42", bot: "#103252",
    star: "#ecfeff", streak: "#67e8f9", nebA: "#34d399", nebB: "#67e8f9",
    ringCol: "rgba(103,232,249,0.2)", horizonCol: "rgba(52,211,153,0.22)", aurora: true
  }
};

export const POWERUP_TYPES = {
  power: { id: "power", icon: "🔥", tag: "P", color: "#fb923c", glow: "rgba(251,146,60,0.45)", label: "火力强化 Lv.{lv}！" },
  wingman: { id: "wingman", icon: "🤖", tag: "W", color: "#38bdf8", glow: "rgba(56,189,248,0.45)", label: "浮游僚机 ×{n} 上线！" },
  shield: { id: "shield", icon: "🛡️", tag: "S", color: "#4ade80", glow: "rgba(74,222,128,0.45)", label: "护盾紧急充能！" },
  overdrive: { id: "overdrive", icon: "⚡", tag: "O", color: "#fde047", glow: "rgba(250,204,21,0.45)", label: "武器超频暴走！" }
};

export const SHOOTER_ELEMENTS = {
  bio: { name: "生物能", icon: "🌱", color: "#4ade80", glow: "rgba(74, 222, 128, 0.55)" },
  thermal: { name: "热能", icon: "🔥", color: "#fb923c", glow: "rgba(251, 146, 60, 0.55)" },
  gravity: { name: "引力", icon: "🪨", color: "#c084fc", glow: "rgba(192, 132, 252, 0.55)" },
  magnetic: { name: "磁能", icon: "🧲", color: "#38bdf8", glow: "rgba(56, 189, 248, 0.55)" },
  cryo: { name: "冷凝", icon: "❄️", color: "#7dd3fc", glow: "rgba(125, 211, 252, 0.55)" },
  pulse: { name: "脉冲", icon: "⚪", color: "#fde047", glow: "rgba(253, 224, 71, 0.52)" }
};

export const SHOOTER_COUNTERS = {
  bio: "gravity",
  gravity: "cryo",
  cryo: "thermal",
  thermal: "magnetic",
  magnetic: "bio"
};

export function getElementMultiplier(attackType, targetType) {
  if (!attackType || !targetType) return 1;
  if (SHOOTER_COUNTERS[attackType] === targetType) return 1.5;
  if (SHOOTER_COUNTERS[targetType] === attackType) return 0.65;
  return 1;
}

export const WEAPON_PROFILES = {
  "weapon-basic": {
    cadence: 0.17, speed: 680, color: "#fde047", trail: "#38bdf8", shape: "bolt",
    pattern: "twin", magnetBonus: 0
  },
  "weapon-bio-vine": {
    cadence: 0.21, speed: 600, color: "#4ade80", trail: "#22c55e", shape: "orb",
    pattern: "spread3", wave: true, magnetBonus: 12
  },
  "weapon-cryo-beam": {
    cadence: 0.18, speed: 740, color: "#7dd3fc", trail: "#0ea5e9", shape: "lance",
    pattern: "trident", chillSec: 0.55, magnetBonus: 0
  },
  "weapon-arc": {
    cadence: 0.20, speed: 640, color: "#38bdf8", trail: "#818cf8", shape: "arc",
    pattern: "homing3", homing: 4.8, magnetBonus: 24
  },
  "weapon-plasma": {
    cadence: 0.24, speed: 660, color: "#fb923c", trail: "#ef4444", shape: "plasma",
    pattern: "heavyTwin", splash: 38, magnetBonus: 0
  },
  "weapon-flamethrower-fan": {
    cadence: 0.14, speed: 540, color: "#f97316", trail: "#facc15", shape: "flame",
    pattern: "fan5", maxRange: 340, magnetBonus: 0
  },
  "weapon-icbm-toast": {
    cadence: 0.25, speed: 570, color: "#c084fc", trail: "#f59e0b", shape: "missile",
    pattern: "missileBarrage", homing: 5.6, splash: 42, magnetBonus: 0
  },
  "weapon-ufo-vacuum": {
    cadence: 0.16, speed: 670, color: "#38bdf8", trail: "#a78bfa", shape: "ring",
    pattern: "twinRing", homing: 2.2, magnetBonus: 72
  }
};

export const GADGET_PROFILES = {
  "gadget-blizzard-ac": {
    id: "gadget-blizzard-ac", color: "#7dd3fc", banner: "暴风雪空调 · 绝对零度清场！",
    freezeSec: 4.5, shieldGain: 55, healRatio: 0.12, overdriveSec: 2.5, blastRatio: 0.24
  },
  "gadget-runaway-clock": {
    id: "gadget-runaway-clock", color: "#fbbf24", banner: "逃跑闹钟 · 时停超频连射！",
    freezeSec: 3.6, shieldGain: 48, healRatio: 0.08, overdriveSec: 4.8, blastRatio: 0.18
  },
  "gadget-fridge-lamp": {
    id: "gadget-fridge-lamp", color: "#4ade80", banner: "深夜冰箱灯 · 护盾紧急修复！",
    freezeSec: 2.2, shieldGain: 52, healRatio: 0.34, overdriveSec: 2.6, blastRatio: 0.16
  },
  default: {
    id: "default", color: "#38bdf8", banner: "战舰超载 · 全弹幕脉冲清场！",
    freezeSec: 1.8, shieldGain: 38, healRatio: 0.14, overdriveSec: 3.6, blastRatio: 0.20
  }
};

function spawnShot(list, cfg) {
  list.push({
    x: cfg.x,
    y: cfg.y,
    vx: cfg.vx,
    vy: cfg.vy,
    r: cfg.r || 6,
    damage: cfg.damage,
    type: cfg.type || "pulse",
    color: cfg.color,
    trail: cfg.trail,
    shape: cfg.shape || "bolt",
    homing: cfg.homing || 0,
    wave: !!cfg.wave,
    wavePhase: cfg.wavePhase || 0,
    chillSec: cfg.chillSec || 0,
    splash: cfg.splash || 0,
    age: 0,
    maxAge: cfg.maxRange ? cfg.maxRange / Math.hypot(cfg.vx, cfg.vy || 1) : 1.8,
    crit: !!cfg.crit
  });
}

export function fireWeaponVolley(weapon, state) {
  const prof = WEAPON_PROFILES[weapon?.id] || WEAPON_PROFILES["weapon-basic"];
  const px = state.player.x;
  const py = state.player.y - 24;
  const elemType = weapon?.type || "pulse";
  const basePower = Math.max(8, (weapon?.damage || 10) + (state.bonusDamage || 0));
  const boostMult = (state.hasFlameBuff ? 1.25 : 1) * (state.overdriveLeft > 0 ? 1.32 : 1);
  const firstCrit = !!state.firstCritReady;
  if (firstCrit) state.firstCritReady = false;
  const pwrLv = Math.max(1, Math.min(3, state.powerLevel || 1));
  const pwrMult = pwrLv >= 3 ? 1.36 : pwrLv === 2 ? 1.18 : 1;
  const volleyDmg = basePower * boostMult * pwrMult * (firstCrit ? 1.5 : 1);
  if (state.hasFlameBuff) state.hasFlameBuff = false;

  const bullets = state.playerBullets;
  const spd = prof.speed;

  if (prof.pattern === "twin") {
    const perShot = volleyDmg * 0.56;
    [-11, 11].forEach((ox) => {
      spawnShot(bullets, {
        x: px + ox, y: py, vx: ox * 1.4, vy: -spd, r: 5.5, damage: perShot,
        type: elemType, color: prof.color, trail: prof.trail, shape: prof.shape, crit: firstCrit
      });
    });
  } else if (prof.pattern === "spread3") {
    const angles = [-0.21, 0, 0.21];
    const perShot = volleyDmg * 0.43;
    angles.forEach((a, i) => {
      spawnShot(bullets, {
        x: px + a * 34, y: py, vx: Math.sin(a) * spd, vy: -Math.cos(a) * spd, r: 6.5, damage: perShot,
        type: elemType, color: prof.color, trail: prof.trail, shape: prof.shape,
        wave: true, wavePhase: i * 2.1, crit: firstCrit
      });
    });
  } else if (prof.pattern === "trident") {
    [-16, 0, 16].forEach((ox, idx) => {
      spawnShot(bullets, {
        x: px + ox, y: py - (idx === 1 ? 6 : 0), vx: ox * 2.2, vy: -spd, r: idx === 1 ? 7 : 5.5,
        damage: volleyDmg * (idx === 1 ? 0.52 : 0.34),
        type: elemType, color: prof.color, trail: prof.trail, shape: prof.shape,
        chillSec: prof.chillSec, crit: firstCrit
      });
    });
  } else if (prof.pattern === "homing3") {
    [-20, 0, 20].forEach((ox, idx) => {
      spawnShot(bullets, {
        x: px + ox, y: py + 4, vx: ox * 5.2, vy: -spd * 0.92, r: 6,
        damage: volleyDmg * (idx === 1 ? 0.46 : 0.36),
        type: elemType, color: prof.color, trail: prof.trail, shape: prof.shape,
        homing: prof.homing, crit: firstCrit
      });
    });
  } else if (prof.pattern === "heavyTwin") {
    [-14, 14].forEach((ox) => {
      spawnShot(bullets, {
        x: px + ox, y: py - 2, vx: 0, vy: -spd, r: 8.5, damage: volleyDmg * 0.64,
        type: elemType, color: prof.color, trail: prof.trail, shape: prof.shape,
        splash: prof.splash, crit: firstCrit
      });
    });
  } else if (prof.pattern === "fan5") {
    [-0.36, -0.18, 0, 0.18, 0.36].forEach((a) => {
      spawnShot(bullets, {
        x: px + a * 26, y: py, vx: Math.sin(a) * spd, vy: -Math.cos(a) * spd, r: 7.5,
        damage: volleyDmg * 0.29, type: elemType, color: prof.color, trail: prof.trail,
        shape: prof.shape, maxRange: prof.maxRange, crit: firstCrit
      });
    });
  } else if (prof.pattern === "missileBarrage") {
    [-24, 0, 24].forEach((ox, idx) => {
      spawnShot(bullets, {
        x: px + ox, y: py + 6, vx: ox * 4.8, vy: -spd * (idx === 1 ? 1.05 : 0.85), r: idx === 1 ? 7.5 : 8.5,
        damage: volleyDmg * (idx === 1 ? 0.46 : 0.52), type: elemType, color: prof.color, trail: prof.trail,
        shape: prof.shape, homing: prof.homing, splash: prof.splash, crit: firstCrit
      });
    });
  } else {
    [-15, 15].forEach((ox) => {
      spawnShot(bullets, {
        x: px + ox, y: py, vx: ox * 1.1, vy: -spd, r: 7.5, damage: volleyDmg * 0.56,
        type: elemType, color: prof.color, trail: prof.trail, shape: prof.shape,
        homing: prof.homing, crit: firstCrit
      });
    });
  }

  // Power-Up Level 2 & 3 extra flanking shots
  if (pwrLv >= 2) {
    [-0.28, 0.28].forEach((ang) => {
      spawnShot(bullets, {
        x: px + Math.sign(ang) * 20, y: py + 4, vx: Math.sin(ang) * spd * 0.9, vy: -Math.cos(ang) * spd * 0.9,
        r: 5, damage: volleyDmg * 0.26, type: elemType, color: prof.color, trail: prof.trail, shape: "bolt"
      });
    });
  }
  if (pwrLv >= 3) {
    [-0.45, 0.45].forEach((ang) => {
      spawnShot(bullets, {
        x: px + Math.sign(ang) * 26, y: py + 8, vx: Math.sin(ang) * spd * 0.85, vy: -Math.cos(ang) * spd * 0.85,
        r: 5.5, damage: volleyDmg * 0.28, type: elemType, color: "#fde047", trail: prof.color, shape: "bolt", homing: 2.2
      });
    });
  }

  // Wingman Drones support volley
  const wingCount = Math.max(0, Math.min(2, state.wingmen || 0));
  if (wingCount > 0 && ((state.volleyCounter = (state.volleyCounter || 0) + 1) % 2 === 0)) {
    const offsets = wingCount === 1 ? [-42] : [-42, 42];
    offsets.forEach((ox) => {
      spawnShot(bullets, {
        x: px + ox, y: py + 26, vx: 0, vy: -720, r: 5,
        damage: Math.max(7, volleyDmg * 0.32), type: elemType, color: "#38bdf8", trail: "#bae6fd", shape: "lance"
      });
    });
  }

  return prof.cadence / (state.overdriveLeft > 0 ? 1.55 : 1);
}

export function drawPlayerBullet(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.fillStyle = b.color;
  ctx.shadowColor = b.color;
  ctx.shadowBlur = b.crit ? 14 : 8;
  if (b.shape === "flame") {
    const ang = Math.atan2(b.vy, b.vx) + Math.PI * 0.5;
    ctx.rotate(ang);
    const flicker = 0.85 + Math.sin(b.age * 35) * 0.18;
    const grd = ctx.createRadialGradient(0, -2, 1, 0, 2, b.r * 1.9);
    grd.addColorStop(0, "#fffbeb");
    grd.addColorStop(0.42, "#facc15");
    grd.addColorStop(0.78, "#f97316");
    grd.addColorStop(1, "rgba(239,68,68,0)");
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.ellipse(0, 0, b.r * 0.95 * flicker, b.r * 1.85, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (b.shape === "missile") {
    const ang = Math.atan2(b.vy, b.vx) + Math.PI * 0.5;
    ctx.rotate(ang);
    // Rocket flame plume
    ctx.fillStyle = "#f97316";
    ctx.beginPath();
    ctx.moveTo(-4, 7);
    ctx.lineTo(4, 7);
    ctx.lineTo(0, 15 + Math.sin(b.age * 40) * 3);
    ctx.closePath();
    ctx.fill();
    // Golden toast slice body
    ctx.fillStyle = "#eab308";
    ctx.fillRect(-6, -7, 12, 14);
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(-4, -5, 8, 10);
  } else if (b.shape === "ring") {
    ctx.strokeStyle = b.color;
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.arc(0, 0, b.r * 0.5, 0, Math.PI * 2); ctx.stroke();
  } else if (b.shape === "orb" || b.shape === "plasma") {
    ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(0, 0, b.r * 0.42, 0, Math.PI * 2); ctx.fill();
  } else {
    const ang = Math.atan2(b.vy, b.vx) + Math.PI * 0.5;
    ctx.rotate(ang);
    ctx.fillRect(-b.r * 0.36, -b.r * 1.4, b.r * 0.72, b.r * 2.8);
  }
  ctx.restore();
}

export function drawSkyBackdrop(ctx, viewW, viewH, theme, state, starsFar, starsFast, nebulaClouds, bgImg = null) {
  const sky = theme || PLANET_SKY_THEMES[1];
  const bg = ctx.createLinearGradient(0, 0, 0, viewH);
  bg.addColorStop(0, sky.top);
  bg.addColorStop(0.55, sky.mid);
  bg.addColorStop(1, sky.bot);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, viewW, viewH);

  const pShift = (state.player.x / Math.max(1, viewW) - 0.5) * 18;

  if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
    ctx.save();
    const imgW = viewW * 1.12;
    const imgH = Math.max(viewH, (imgW / bgImg.naturalWidth) * bgImg.naturalHeight);
    const dx = (viewW - imgW) * 0.5 - pShift * 0.55;
    const scroll = (state.elapsed * 16) % imgH;
    ctx.globalAlpha = 0.78;
    // Draw vertically mirrored seamless loop
    ctx.drawImage(bgImg, dx, scroll - imgH, imgW, imgH);
    ctx.drawImage(bgImg, dx, scroll, imgW, imgH);
    ctx.globalAlpha = 1;
    ctx.fillStyle = "rgba(4, 9, 20, 0.40)";
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.restore();
  }

  // Subtle curved orbital planetary horizon glow
  ctx.save();
  ctx.strokeStyle = sky.ringCol || "rgba(125,211,252,0.18)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(viewW * 0.5, viewH * 1.16, viewW * 0.95, viewH * 0.38, 0, Math.PI, Math.PI * 2);
  ctx.stroke();
  const hGrad = ctx.createRadialGradient(viewW * 0.5, viewH * 1.08, 20, viewW * 0.5, viewH * 1.08, viewW * 0.85);
  hGrad.addColorStop(0, sky.horizonCol || "rgba(56,189,248,0.18)");
  hGrad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, viewH * 0.65, viewW, viewH * 0.35);

  if (sky.aurora) {
    for (let i = 0; i < 3; i++) {
      const ay = viewH * (0.14 + i * 0.14) + Math.sin(state.elapsed * 0.9 + i) * 14;
      const ag = ctx.createLinearGradient(0, ay - 28, viewW, ay + 28);
      ag.addColorStop(0, "rgba(52,211,153,0)");
      ag.addColorStop(0.5, "rgba(52,211,153,0.13)");
      ag.addColorStop(1, "rgba(103,232,249,0)");
      ctx.fillStyle = ag;
      ctx.fillRect(0, ay - 28, viewW, 56);
    }
  }

  nebulaClouds.forEach((cl, idx) => {
    const cy = ((cl.y % 1.3) - 0.15) * viewH;
    const cx = cl.x * viewW;
    const rad = cl.rx * viewW;
    const col = idx % 2 === 0 ? (sky.nebA || cl.col) : (sky.nebB || cl.col);
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
    grad.addColorStop(0, col + "26");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  });

  ctx.fillStyle = sky.star || "#dbeafe";
  starsFar.forEach((s) => {
    ctx.globalAlpha = s.a;
    ctx.fillRect(s.x * viewW - pShift * 0.4, s.y * viewH, s.r * 1.4, s.r * 1.4);
  });
  ctx.strokeStyle = sky.streak || "#93c5fd";
  ctx.lineWidth = 1.2;
  starsFast.forEach((s) => {
    ctx.globalAlpha = s.a;
    const sx = s.x * viewW - pShift;
    const sy = s.y * viewH;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx, sy + s.len);
    ctx.stroke();
  });

  // Blizzard freeze falling snowflakes & frost edge veil
  if (state.chillAllLeft > 0) {
    ctx.globalAlpha = Math.min(0.65, state.chillAllLeft * 0.35);
    ctx.fillStyle = "#e0f2fe";
    for (let i = 0; i < 24; i++) {
      const fx = ((i * 0.173 + state.elapsed * (0.04 + (i % 3) * 0.02)) % 1) * viewW;
      const fy = ((i * 0.291 + state.elapsed * (0.28 + (i % 4) * 0.06)) % 1) * viewH;
      ctx.beginPath();
      ctx.arc(fx, fy, 1.8 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
    const frostRim = ctx.createRadialGradient(viewW * 0.5, viewH * 0.5, viewW * 0.28, viewW * 0.5, viewH * 0.5, viewH * 0.72);
    frostRim.addColorStop(0, "rgba(125,211,252,0)");
    frostRim.addColorStop(1, "rgba(125,211,252,0.22)");
    ctx.fillStyle = frostRim;
    ctx.fillRect(0, 0, viewW, viewH);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function pickSafeWarpPoint(viewW, viewH, px, py, marginX = 56, minY = 108, maxYRatio = 0.62, minPlayerDist = 125) {
  const maxY = Math.max(minY + 40, viewH * maxYRatio);
  const spanX = Math.max(40, viewW - marginX * 2);
  let best = { x: viewW * 0.5, y: minY + 40 };
  let bestDist = -1;
  for (let i = 0; i < 16; i++) {
    const x = marginX + Math.random() * spanX;
    const y = minY + Math.random() * (maxY - minY);
    const d = Math.hypot(x - px, y - py);
    if (d >= minPlayerDist) return { x, y };
    if (d > bestDist) {
      bestDist = d;
      best = { x, y };
    }
  }
  return best;
}

export function drawWarpPortals(ctx, portals, elapsed) {
  portals.forEach((pt) => {
    const tNorm = Math.max(0, Math.min(1, pt.age / Math.max(0.05, pt.duration)));
    const isIn = pt.kind === "in";
    const alpha = isIn ? (0.35 + 0.65 * Math.sin(tNorm * Math.PI)) : Math.max(0, 1 - tNorm);
    const rad = pt.radius * (isIn ? (1.35 - 0.55 * tNorm) : (1.0 - 0.65 * tNorm));
    const col = pt.color || (isIn ? "#38bdf8" : "#c084fc");
    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.globalAlpha = alpha;
    const grd = ctx.createRadialGradient(0, 0, 2, 0, 0, rad * 1.25);
    grd.addColorStop(0, "#ffffff");
    grd.addColorStop(0.35, col);
    grd.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.arc(0, 0, rad * 1.25, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(elapsed * (isIn ? 5.2 : -4.2));
    ctx.strokeStyle = isIn ? "#bae6fd" : "#e9d5ff";
    ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(6, rad), 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  });
}

export function spawnBossPattern(boss, state, patternIdx) {
  const bx = boss.x;
  const by = boss.y + boss.radius * 0.52;
  const px = state.player.x;
  const py = state.player.y;
  const col = boss.bulletColor || "#f43f5e";
  const tierMult = boss.difficulty === "extreme" ? 1.28 : boss.difficulty === "hard" ? 1.15 : 1.05;
  const speed = (196 + Math.min(92, (boss.wave || 1) * 15)) * tierMult;
  const dmg = Math.max(11, boss.bulletDamage || 18);
  const mode = patternIdx % 5;

  if (mode === 0) {
    // 5 or 7-way fan aimed near player
    const baseAngle = Math.atan2(py - by, px - bx);
    const offs = boss.enraged ? [-0.48, -0.32, -0.16, 0, 0.16, 0.32, 0.48] : [-0.38, -0.19, 0, 0.19, 0.38];
    offs.forEach((off) => {
      const a = baseAngle + off;
      state.enemyBullets.push({
        x: bx, y: by, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
        r: 6, color: col, damage: dmg, age: 0
      });
    });
  } else if (mode === 1) {
    // Wing pod cross-salvo
    [-boss.radius * 0.68, boss.radius * 0.68].forEach((ox) => {
      const spreads = boss.enraged ? [-0.32, -0.1, 0.1, 0.32] : [-0.22, 0, 0.22];
      spreads.forEach((spread) => {
        const a = Math.PI * 0.5 + spread - (ox > 0 ? 0.14 : -0.14);
        state.enemyBullets.push({
          x: bx + ox, y: by - 8, vx: Math.cos(a) * speed * 0.98, vy: Math.sin(a) * speed * 0.98,
          r: 6.5, color: "#fb923c", damage: dmg * 1.05, age: 0
        });
      });
    });
  } else if (mode === 2) {
    // Glowing radial crescent ring
    const count = boss.enraged ? 11 : 8;
    const rot = (patternIdx * 0.35) % 0.7;
    for (let i = 0; i < count; i++) {
      const a = 0.2 * Math.PI + (i / Math.max(1, count - 1)) * (0.6 * Math.PI) + (rot - 0.35) * 0.25;
      state.enemyBullets.push({
        x: bx, y: by, vx: Math.cos(a) * speed * 0.94, vy: Math.sin(a) * speed * 0.94,
        r: 6, color: "#c084fc", damage: dmg * 0.95, age: 0
      });
    }
  } else if (mode === 3) {
    // Telegraphed vertical laser beam warning
    state.telegraphs.push({
      x: px,
      y0: by,
      width: boss.enraged ? 40 : 34,
      warnDuration: 0.95,
      fireDuration: 0.42,
      age: 0,
      damage: dmg * 1.45,
      color: col,
      ticked: false
    });
  } else {
    // Shootable homing micro-missiles + flank plasma shots
    const count = boss.enraged ? 3 : 2;
    for (let i = 0; i < count; i++) {
      const ox = (i - (count - 1) * 0.5) * 34;
      state.enemies.push({
        kind: "seeker",
        sprite: "drone",
        hp: Math.round(32 + (boss.wave || 1) * 8),
        maxHp: Math.round(32 + (boss.wave || 1) * 8),
        x: bx + ox,
        y: by + 6,
        vx: ox * 1.4,
        vy: 96,
        radius: 15,
        type: boss.type,
        damage: Math.round(dmg * 1.25),
        shootCd: 99,
        phase: i,
        hitFlash: 0,
        blinkState: "idle"
      });
    }
    [-0.42, 0.42].forEach((off) => {
      const a = Math.atan2(py - by, px - bx) + off;
      state.enemyBullets.push({
        x: bx, y: by, vx: Math.cos(a) * speed * 1.05, vy: Math.sin(a) * speed * 1.05,
        r: 6, color: "#38bdf8", damage: dmg, age: 0
      });
    });
  }
}
