/* Real-time vertical space shooter weapon ballistics, gadget ultimates, and boss bullet patterns. */
const t = (...a) => (window.t ? window.t(...a) : a[0]);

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
    cadence: 0.14, speed: 540, color: "#f97316", trail: "#facc15", shape: "flameFan",
    pattern: "fan5", maxRange: 350, pushBack: true, magnetBonus: 0
  },
  "weapon-icbm-toast": {
    cadence: 0.25, speed: 570, color: "#c084fc", trail: "#f59e0b", shape: "toastMissile",
    pattern: "missileBarrage", homing: 5.8, splash: 44, magnetBonus: 0
  },
  "weapon-ufo-vacuum": {
    cadence: 0.16, speed: 670, color: "#38bdf8", trail: "#a78bfa", shape: "ring",
    pattern: "twinRing", homing: 2.2, magnetBonus: 145
  },
  "weapon-pogo-toaster": {
    cadence: 0.24, speed: 600, color: "#4ade80", trail: "#fde047", shape: "toast",
    pattern: "pogoToast", bounces: 2, magnetBonus: 12
  },
  "weapon-meteor-hammer": {
    cadence: 0.25, speed: 580, color: "#f59e0b", trail: "#fbbf24", shape: "plasma",
    pattern: "heavyTwin", splash: 42, magnetBonus: 0
  }
};

export const GADGET_PROFILES = {
  "gadget-spore-pod": {
    id: "gadget-spore-pod", type: "bio", color: "#4ade80", banner: "孢子再生舱 · 藤蔓撑裂石甲！",
    freezeSec: 2.8, shieldGain: 40, healRatio: 0.16, overdriveSec: 2.8, blastRatio: 0.22, skill: "sporePod"
  },
  "gadget-blizzard-ac": {
    id: "gadget-blizzard-ac", type: "cryo", color: "#7dd3fc", banner: "暴风雪空调 · 绝对零度清场！",
    freezeSec: 4.5, shieldGain: 45, healRatio: 0.12, overdriveSec: 2.5, blastRatio: 0.22, skill: "blizzard"
  },
  "gadget-runaway-clock": {
    id: "gadget-runaway-clock", type: "gravity", color: "#fbbf24", banner: "逃跑闹钟 · 时停超频连射！",
    freezeSec: 3.6, shieldGain: 40, healRatio: 0.08, overdriveSec: 4.8, blastRatio: 0.18, skill: "overclock"
  },
  "gadget-fridge-lamp": {
    id: "gadget-fridge-lamp", type: "cryo", color: "#4ade80", banner: "深夜冰箱灯 · 护盾紧急修复！",
    freezeSec: 2.2, shieldGain: 46, healRatio: 0.30, overdriveSec: 2.6, blastRatio: 0.16, skill: "cryoHeal"
  },
  "gadget-disco-lamp": {
    id: "gadget-disco-lamp", type: "magnetic", color: "#f472b6", banner: "迪斯科星云灯 · 彩球激光乱弹清场！",
    freezeSec: 2.2, shieldGain: 44, healRatio: 0.14, overdriveSec: 3.4, blastRatio: 0.24, skill: "disco"
  },
  "gadget-hot-mic": {
    id: "gadget-hot-mic", type: "thermal", color: "#f97316", banner: "热麦喷火麦 · 烈焰声波震碎敌盾！",
    freezeSec: 2.0, shieldGain: 36, healRatio: 0.12, overdriveSec: 3.6, blastRatio: 0.26, skill: "hotMic"
  },
  default: {
    id: "default", type: "pulse", color: "#38bdf8", banner: "战舰超载 · 全弹幕脉冲清场！",
    freezeSec: 1.8, shieldGain: 32, healRatio: 0.12, overdriveSec: 3.4, blastRatio: 0.18
  }
};

export const STEAL_PICKUP_META = {
  steal_shield: { id: "steal_shield", icon: "🔵", color: "#38bdf8", glow: "rgba(56,189,248,0.52)", label: "缴获蓝盾墙！" },
  steal_bomb: { id: "steal_bomb", icon: "🔷", color: "#67e8f9", glow: "rgba(103,232,249,0.52)", label: "缴获脉冲雷！" },
  steal_boomerang: { id: "steal_boomerang", icon: "🟡", color: "#fde047", glow: "rgba(250,204,21,0.55)", label: "缴获回旋刃！" }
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
    bouncesLeft: cfg.bouncesLeft || 0,
    pushBack: !!cfg.pushBack,
    age: 0,
    maxAge: cfg.maxRange ? cfg.maxRange / Math.hypot(cfg.vx, cfg.vy || 1) : 1.9,
    crit: !!cfg.crit
  });
}

export function fireWeaponVolley(weapon, state) {
  const prof = WEAPON_PROFILES[weapon?.id] || WEAPON_PROFILES["weapon-basic"];
  const px = state.player.x;
  const py = state.player.y - 24;
  const elemType = weapon?.type || "pulse";
  const basePower = Math.max(7, ((weapon?.damage || 10) + (state.bonusDamage || 0)) * 0.75) * (state.weaponDmgMult || 1);
  const boostMult = (state.hasFlameBuff ? 1.25 : 1) * (state.overdriveLeft > 0 ? 1.32 : 1);
  const firstCrit = !!state.firstCritReady;
  if (firstCrit) state.firstCritReady = false;
  const pwrLv = Math.max(1, Math.min(2, state.powerLevel || 1));
  const pwrMult = pwrLv === 2 ? 1.15 : 1;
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
        x: px + a * 26, y: py, vx: Math.sin(a) * spd, vy: -Math.cos(a) * spd, r: 8.5,
        damage: volleyDmg * 0.29, type: elemType, color: prof.color, trail: prof.trail,
        shape: prof.shape, maxRange: prof.maxRange, pushBack: true, crit: firstCrit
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
  } else if (prof.pattern === "pogoToast") {
    [-14, 14].forEach((ox) => {
      spawnShot(bullets, {
        x: px + ox, y: py, vx: ox * 2.2, vy: -spd, r: 8, damage: volleyDmg * 0.54,
        type: elemType, color: prof.color, trail: prof.trail, shape: prof.shape,
        bouncesLeft: prof.bounces || 2, crit: firstCrit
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

  // Wingman Drone support volley (max 1 temporary wingman)
  const wingCount = Math.max(0, Math.min(1, state.wingmen || 0));
  if (wingCount > 0 && ((state.volleyCounter = (state.volleyCounter || 0) + 1) % 2 === 0)) {
    spawnShot(bullets, {
      x: px - 42, y: py + 26, vx: 0, vy: -720, r: 5,
      damage: Math.max(6, volleyDmg * 0.28), type: elemType, color: "#38bdf8", trail: "#bae6fd", shape: "lance"
    });
  }

  return prof.cadence / ((state.overdriveLeft > 0 ? 1.55 : 1) * (state.weaponRateMult || 1));
}

export function drawPlayerBullet(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.fillStyle = b.color;
  ctx.shadowColor = b.color;
  ctx.shadowBlur = b.crit ? 14 : 8;
  if (b.shape === "flameFan" || b.shape === "flame") {
    ctx.rotate(b.age * 16);
    for (let i = 0; i < 3; i++) {
      ctx.rotate((Math.PI * 2) / 3);
      ctx.fillStyle = i % 2 === 0 ? "#fb923c" : "#fde047";
      ctx.beginPath();
      ctx.ellipse(b.r * 0.55, 0, b.r * 0.72, b.r * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (b.shape === "toastMissile" || b.shape === "missile" || b.shape === "toast") {
    const ang = Math.atan2(b.vy, b.vx) + Math.PI * 0.5;
    ctx.rotate(ang);
    if (b.shape !== "toast") {
      ctx.fillStyle = "#f97316";
      ctx.beginPath();
      ctx.moveTo(-4, 7); ctx.lineTo(4, 7); ctx.lineTo(0, 15 + Math.sin(b.age * 40) * 3);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = b.shape === "toast" ? "#d97706" : "#eab308";
    ctx.fillRect(-6, -7, 12, 13);
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(-4, -5, 8, 9);
    ctx.fillStyle = b.shape === "toast" ? "#4ade80" : "#ef4444";
    ctx.fillRect(-2, -2, 4, 4);
  } else if (b.shape === "disco") {
    ctx.fillStyle = ["#f472b6", "#38bdf8", "#fde047", "#4ade80"][Math.floor(b.age * 14) % 4];
    ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, b.r * 0.55, 0, Math.PI * 2); ctx.stroke();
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
    const cycle = imgH * 2;
    const scroll = (state.elapsed * 16) % cycle;
    ctx.globalAlpha = 0.78;
    const drawTile = (yTop, flip) => {
      if (yTop + imgH < -2 || yTop > viewH + 2) return;
      ctx.save();
      if (flip) {
        ctx.translate(0, yTop + imgH);
        ctx.scale(1, -1);
        ctx.drawImage(bgImg, dx, 0, imgW, imgH);
      } else {
        ctx.drawImage(bgImg, dx, yTop, imgW, imgH);
      }
      ctx.restore();
    };
    drawTile(scroll - cycle, false);
    drawTile(scroll - imgH, true);
    drawTile(scroll, false);
    drawTile(scroll + imgH, true);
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
  const hRad = Math.min(viewW * 0.68, viewH * 0.52);
  const hGrad = ctx.createRadialGradient(viewW * 0.5, viewH * 1.12, 16, viewW * 0.5, viewH * 1.12, hRad);
  hGrad.addColorStop(0, sky.horizonCol || "rgba(56,189,248,0.18)");
  hGrad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, 0, viewW, viewH);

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
  const speed = (198 + Math.min(82, (boss.wave || 1) * 12)) * tierMult;
  const dmg = Math.min(30, Math.max(14, boss.bulletDamage || 18));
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
  if (patternIdx % 2 === 1) {
    // Boss weaves in timed red mines & curving homing boomerang blades
    const hazDmg = Math.min(36, Math.round(dmg * 1.2));
    state.enemyMines.push({
      x: Math.max(46, Math.min(340, px + (Math.random() - 0.5) * 90)),
      y: by + 16, vy: 114, vx: 0, hp: 40, maxHp: 40, timer: 2.85, radius: 16, damage: hazDmg
    });
    const sides = boss.enraged ? [-1, 1] : [patternIdx % 4 === 1 ? -1 : 1];
    sides.forEach((s) => {
      state.enemyBoomerangs.push({
        x: bx + s * 34, y: by + 10, vx: s * 120, vy: 205, phase: "out",
        outLeft: 0.36, huntLeft: boss.enraged ? 2.5 : 2.2, speed: boss.enraged ? 240 : 225,
        hp: 36, maxHp: 36, radius: 13, damage: hazDmg, age: 0, trail: []
      });
    });
  }
}

export function spawnTacticalEnemy(state, kind, x, y, wScale, enemyType, enemyAtk) {
  const regularDmg = Math.min(26, Math.max(12, Math.round(8 + enemyAtk * 0.62)));
  const hazardDmg = Math.min(36, Math.max(18, Math.round(12 + enemyAtk * 0.85)));
  if (kind === "shielder") {
    state.enemies.push({
      kind: "shielder", sprite: "cruiser", hp: Math.round(205 * wScale), maxHp: Math.round(205 * wScale),
      shield: 0, wallHp: Math.round(195 * wScale), wallMaxHp: Math.round(195 * wScale),
      x, y: -75, homeX: x, homeY: y, radius: 30, type: enemyType,
      shootCd: 1.9, blinkState: "idle", phase: Math.random() * 3, hitFlash: 0,
      damage: regularDmg
    });
  } else if (kind === "bomber") {
    state.enemies.push({
      kind: "bomber", sprite: "drone", hp: Math.round(148 * wScale), maxHp: Math.round(148 * wScale),
      shield: 0, x, y: -60, homeX: x, homeY: y, radius: 24, type: enemyType,
      shootCd: 1.75, blinkState: "idle", phase: Math.random() * 3, hitFlash: 0,
      damage: hazardDmg
    });
  } else if (kind === "boomer") {
    state.enemies.push({
      kind: "boomer", sprite: "drone", hp: Math.round(155 * wScale), maxHp: Math.round(155 * wScale),
      shield: 0, x, y: -60, homeX: x, homeY: y, radius: 24, type: enemyType,
      shootCd: 1.85, blinkState: "idle", phase: Math.random() * 3, hitFlash: 0,
      damage: hazardDmg
    });
  }
}

export function fireTempMashupAttack(state, viewW) {
  const tm = state.tempMashup;
  if (!tm) return;
  const px = state.player.x, py = state.player.y - 22;
  const partMap = {
    chili: { col: "#fb923c", type: "thermal", splash: 32 },
    rocket: { col: "#38bdf8", type: "gravity", homing: 4.2 },
    spring: { col: "#4ade80", type: "bio", bounces: 2 },
    magnet: { col: "#a855f7", type: "magnetic", homing: 5.0 },
    ice: { col: "#67e8f9", type: "cryo", chillSec: 0.7 },
    disco: { col: "#f472b6", type: "pulse", splash: 26 }
  };
  const pt = partMap[tm.partId] || partMap.chili;
  const dmg = 14 + (state.bonusDamage || 0) * 0.45;
  if (tm.baseId === "toaster") {
    [-18, 18].forEach((ox) => spawnShot(state.playerBullets, {
      x: px + ox, y: py, vx: ox * 3, vy: -540, r: 7.5, damage: dmg, type: pt.type,
      color: pt.col, trail: "#fde047", shape: "toast", bouncesLeft: pt.bounces || 1, homing: pt.homing || 0, chillSec: pt.chillSec || 0, splash: pt.splash || 0
    }));
  } else if (tm.baseId === "fan") {
    [-0.25, 0, 0.25].forEach((a) => spawnShot(state.playerBullets, {
      x: px, y: py, vx: Math.sin(a) * 520, vy: -Math.cos(a) * 520, r: 8, damage: dmg * 0.72,
      type: pt.type, color: pt.col, trail: "#fff", shape: "flameFan", pushBack: true, maxRange: 300, chillSec: pt.chillSec || 0
    }));
  } else {
    [-12, 12].forEach((ox) => spawnShot(state.playerBullets, {
      x: px + ox, y: py, vx: ox * 1.8, vy: -580, r: 7, damage: dmg * 0.9,
      type: pt.type, color: pt.col, trail: "#fff", shape: "disco", homing: pt.homing || 3.4, splash: pt.splash || 24, chillSec: pt.chillSec || 0
    }));
  }
}

export function updateTacticalSystems(state, dt, viewW, viewH, foeTimeScale, api) {
  const p = state.player;
  const { damageTarget, hitPlayer, addExplosion, addFloater, sfx } = api;

  // Player captured finite 4-hit detached holographic shield barrier (5s max)
  if (state.playerWall) {
    state.playerWall.life -= dt;
    state.playerWall.x = p.x;
    state.playerWall.y = Math.max(96, p.y - 58);
    if (state.playerWall.hits <= 0 || state.playerWall.life <= 0) {
      addExplosion(state.playerWall.x, state.playerWall.y, "#38bdf8", 14, true);
      addFloater(state.playerWall.x, state.playerWall.y, t("🛡️ 护幕消散"), "#7dd3fc");
      state.playerWall = null;
    } else {
      for (let i = state.enemyBullets.length - 1; i >= 0; i--) {
        const eb = state.enemyBullets[i];
        if (Math.abs(eb.x - state.playerWall.x) <= state.playerWall.halfW && Math.abs(eb.y - state.playerWall.y) <= 13) {
          state.playerWall.hits -= 1;
          state.enemyBullets.splice(i, 1);
          addExplosion(eb.x, eb.y, "#67e8f9", 6, false);
          if (state.playerWall.hits <= 0) break;
        }
      }
      if (state.playerWall && state.playerWall.hits <= 0) {
        addExplosion(state.playerWall.x, state.playerWall.y, "#38bdf8", 14, true);
        addFloater(state.playerWall.x, state.playerWall.y, t("💥 护幕破碎!"), "#fde047");
        state.playerWall = null;
      }
    }
  }

  // Player bullets interacting with Enemy Shield Walls, Red Timed Mines & Tracking Boomerangs
  const walls = state.enemies.filter((e) => e.kind === "shielder" && e.wallHp > 0 && e.blinkState !== "warping");
  for (let i = state.playerBullets.length - 1; i >= 0; i--) {
    const b = state.playerBullets[i];
    let consumed = false;
    // Check hitting enemy timed mines
    for (let m = state.enemyMines.length - 1; m >= 0; m--) {
      const mn = state.enemyMines[m];
      if (Math.hypot(mn.x - b.x, mn.y - b.y) <= mn.radius + b.r) {
        if (b.pushBack) {
          mn.vx = (mn.x - b.x) * 3.5;
          mn.y -= 36;
          addFloater(mn.x, mn.y - 10, "💨", "#fde047");
        } else {
          mn.hp -= b.damage;
          if (mn.hp <= 0) {
            addExplosion(mn.x, mn.y, "#f43f5e", 16, true);
            state.enemies.forEach((foe) => {
              if (Math.hypot(foe.x - mn.x, foe.y - mn.y) <= 95) damageTarget(foe, 48, "thermal", false);
            });
            state.enemyMines.splice(m, 1);
            sfx("dismantle");
          }
        }
        if (!b.bouncesLeft) { state.playerBullets.splice(i, 1); consumed = true; }
        break;
      }
    }
    if (consumed) continue;
    // Check shooting down curving homing enemy boomerangs
    for (let k = state.enemyBoomerangs.length - 1; k >= 0; k--) {
      const bm = state.enemyBoomerangs[k];
      if (Math.hypot(bm.x - b.x, bm.y - b.y) <= bm.radius + b.r + 2) {
        bm.hp = (bm.hp ?? 34) - b.damage;
        addExplosion(b.x, b.y, "#fb7185", 4, false);
        if (bm.hp <= 0) {
          addExplosion(bm.x, bm.y, "#f43f5e", 12, true);
          state.enemyBoomerangs.splice(k, 1);
          sfx("dismantle");
        }
        if (!b.bouncesLeft) { state.playerBullets.splice(i, 1); consumed = true; }
        break;
      }
    }
    if (consumed) continue;
    // Straight bullets get blocked by crimson-purple Nut Shield Walls (homing/bouncing bypass!)
    if (!b.homing && !b.bouncesLeft) {
      for (const sh of walls) {
        const wy = sh.y + 30;
        if (Math.abs(b.x - sh.x) <= 46 && Math.abs(b.y - wy) <= 13) {
          sh.wallHp = Math.max(0, sh.wallHp - b.damage);
          sh.hitFlash = 0.08;
          addExplosion(b.x, wy, "#fb7185", 5, false);
          if (sh.wallHp <= 0) addFloater(sh.x, wy, t("💥 破盾!"), "#fde047");
          state.playerBullets.splice(i, 1);
          break;
        }
      }
    }
  }

  // Enemy Red Timed Mines countdown & detonation
  for (let i = state.enemyMines.length - 1; i >= 0; i--) {
    const mn = state.enemyMines[i];
    mn.timer -= dt * foeTimeScale;
    mn.x = Math.max(24, Math.min(viewW - 24, mn.x + (mn.vx || 0) * dt));
    mn.y += Math.min(18, mn.vy * dt) * (mn.timer > 1.2 ? 1 : 0.25);
    mn.vx *= 0.92;
    if (mn.timer <= 0) {
      addExplosion(mn.x, mn.y, "#f43f5e", 22, true);
      if (Math.hypot(mn.x - p.x, mn.y - p.y) <= 88) hitPlayer(mn.damage || 26);
      state.enemyMines.splice(i, 1);
    }
  }

  // Enemy Red Curving Homing Boomerangs (fly out -> continuous curving pursuit with lock tether!)
  for (let i = state.enemyBoomerangs.length - 1; i >= 0; i--) {
    const bm = state.enemyBoomerangs[i];
    bm.age += dt;
    if (!bm.trail) bm.trail = [];
    bm.trail.push({ x: bm.x, y: bm.y });
    if (bm.trail.length > 12) bm.trail.shift();

    if (bm.phase === "out") {
      bm.outLeft = (bm.outLeft ?? 0.36) - dt * foeTimeScale;
      bm.x += bm.vx * dt * foeTimeScale;
      bm.y += bm.vy * dt * foeTimeScale;
      if (bm.x < 24 || bm.x > viewW - 24) bm.vx *= -1;
      if (bm.outLeft <= 0 || bm.y >= viewH * 0.62) bm.phase = "hunt";
    } else if (bm.phase === "hunt") {
      bm.huntLeft = (bm.huntLeft ?? 2.4) - dt * foeTimeScale;
      const spd = bm.speed || 245;
      const curA = Math.atan2(bm.vy, bm.vx);
      const wantA = Math.atan2(p.y - bm.y, p.x - bm.x);
      let diff = wantA - curA;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const maxTurn = 2.75 * dt * foeTimeScale;
      const nextA = curA + Math.max(-maxTurn, Math.min(maxTurn, diff));
      bm.vx = Math.cos(nextA) * spd;
      bm.vy = Math.sin(nextA) * spd;
      bm.x += bm.vx * dt * foeTimeScale;
      bm.y += bm.vy * dt * foeTimeScale;
      if (bm.huntLeft <= 0) bm.phase = "exit";
    } else {
      bm.x += bm.vx * dt * foeTimeScale;
      bm.y += bm.vy * dt * foeTimeScale;
    }

    if (state.playerWall && Math.abs(bm.x - state.playerWall.x) <= state.playerWall.halfW && Math.abs(bm.y - state.playerWall.y) <= 15) {
      state.playerWall.hits -= 1;
      addExplosion(bm.x, bm.y, "#38bdf8", 10, true);
      state.enemyBoomerangs.splice(i, 1);
      continue;
    }
    if (Math.hypot(bm.x - p.x, bm.y - p.y) <= bm.radius + 17) {
      hitPlayer(bm.damage || 24);
      state.enemyBoomerangs.splice(i, 1);
      continue;
    }
    if (bm.y > viewH + 55 || bm.y < -70 || bm.x < -55 || bm.x > viewW + 55) state.enemyBoomerangs.splice(i, 1);
  }

  // Player Captured Cyan Timed Pulse Mines
  for (let i = state.playerMines.length - 1; i >= 0; i--) {
    const pm = state.playerMines[i];
    pm.timer -= dt;
    pm.y += pm.vy * dt;
    const hitFoe = state.enemies.some((f) => Math.hypot(f.x - pm.x, f.y - pm.y) < f.radius + 16) ||
      (state.boss && Math.hypot(state.boss.x - pm.x, state.boss.y - pm.y) < state.boss.radius + 16);
    if (pm.timer <= 0 || hitFoe) {
      addExplosion(pm.x, pm.y, "#38bdf8", 24, true);
      sfx("victory");
      state.enemies.forEach((f) => {
        if (Math.hypot(f.x - pm.x, f.y - pm.y) <= 135) {
          if (f.wallHp) f.wallHp = Math.max(0, f.wallHp - 110);
          damageTarget(f, pm.damage, "magnetic", false);
        }
      });
      if (state.boss && Math.hypot(state.boss.x - pm.x, state.boss.y - pm.y) <= 145) {
        damageTarget(state.boss, pm.damage * 1.15, "magnetic", true);
      }
      state.playerMines.splice(i, 1);
    }
  }

  // Player Captured Gold-Cyan Curving Homing Boomerangs
  const tgList = [...state.enemies.filter((e) => e.blinkState !== "warping"), ...(state.boss && state.boss.blinkState !== "warping" ? [state.boss] : [])];
  for (let i = state.playerBoomerangs.length - 1; i >= 0; i--) {
    const pb = state.playerBoomerangs[i];
    pb.age += dt;
    if (!pb.trail) pb.trail = [];
    pb.trail.push({ x: pb.x, y: pb.y });
    if (pb.trail.length > 12) pb.trail.shift();
    if (tgList.length) {
      const candidates = tgList.length > 1 && pb.lastTarget ? tgList.filter((q) => q !== pb.lastTarget) : tgList;
      const tg = candidates[i % candidates.length];
      const spd = 365;
      const curA = Math.atan2(pb.vy, pb.vx);
      const wantA = Math.atan2(tg.y - pb.y, tg.x - pb.x);
      let diff = wantA - curA;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const maxTurn = 5.6 * dt;
      const nextA = curA + Math.max(-maxTurn, Math.min(maxTurn, diff));
      pb.vx = Math.cos(nextA) * spd;
      pb.vy = Math.sin(nextA) * spd;
      if (Math.hypot(tg.x - pb.x, tg.y - pb.y) <= tg.radius + 17 && pb.hitCd <= 0) {
        pb.hitCd = 0.24;
        pb.hitsLeft--;
        pb.lastTarget = tg;
        damageTarget(tg, pb.damage, "gravity", tg === state.boss);
        addExplosion(pb.x, pb.y, "#fde047", 8, false);
      }
    }
    if (pb.hitCd > 0) pb.hitCd -= dt;
    pb.x += pb.vx * dt;
    pb.y += pb.vy * dt;
    if (pb.hitsLeft <= 0 || pb.age > 4.6) state.playerBoomerangs.splice(i, 1);
  }
}

function drawPlayerHoloBarrier(ctx, wall) {
  const halfW = wall.halfW;
  const timeRatio = Math.max(0, Math.min(1, wall.life / Math.max(0.1, wall.maxLife || 5)));
  const low = wall.hits <= 1;
  ctx.save();
  ctx.translate(wall.x, wall.y);
  ctx.beginPath();
  ctx.ellipse(0, 0, halfW, 11, 0, Math.PI, 0, true);
  const screenGlow = ctx.createLinearGradient(0, -13, 0, 11);
  screenGlow.addColorStop(0, low ? "rgba(253, 224, 71, 0.36)" : "rgba(56, 189, 248, 0.42)");
  screenGlow.addColorStop(1, "rgba(14, 165, 233, 0.08)");
  ctx.fillStyle = screenGlow;
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.shadowColor = low ? "#fde047" : "#38bdf8";
  ctx.shadowBlur = 9;
  ctx.strokeStyle = low ? "#fef08a" : "#7dd3fc";
  ctx.stroke();
  ctx.shadowBlur = 0;
  // Hexagonal honeycomb lattice matching enemy shield screen
  ctx.lineWidth = 0.85;
  ctx.strokeStyle = low ? "rgba(254, 240, 138, 0.65)" : "rgba(186, 230, 253, 0.68)";
  for (let segment = -2; segment <= 2; segment++) {
    const center = segment * halfW * 0.3;
    ctx.beginPath();
    for (let corner = 0; corner <= 6; corner++) {
      const angle = corner * Math.PI / 3;
      const pointX = center + Math.cos(angle) * 6;
      const pointY = -1 + Math.sin(angle) * 4.5;
      if (!corner) ctx.moveTo(pointX, pointY); else ctx.lineTo(pointX, pointY);
    }
    ctx.stroke();
  }
  // Time remaining thin bar along arc
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = "#e0f2fe";
  ctx.beginPath();
  ctx.moveTo(-halfW * 0.72 * timeRatio, 7);
  ctx.lineTo(halfW * 0.72 * timeRatio, 7);
  ctx.stroke();
  // Finite hit charge pips
  const maxH = wall.maxHits || 4;
  for (let i = 0; i < maxH; i++) {
    const px = (i - (maxH - 1) * 0.5) * 14;
    ctx.fillStyle = i < wall.hits ? "#fde047" : "rgba(148,163,184,0.3)";
    ctx.beginPath();
    ctx.moveTo(px, -16); ctx.lineTo(px + 4, -12); ctx.lineTo(px, -8); ctx.lineTo(px - 4, -12);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawBoomerangTrail(ctx, trail, color) {
  if (!trail || trail.length < 2) return;
  for (let i = 1; i < trail.length; i++) {
    ctx.strokeStyle = color;
    ctx.globalAlpha = (i / trail.length) * 0.68;
    ctx.lineWidth = 1.4 + (i / trail.length) * 3.6;
    ctx.beginPath();
    ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
    ctx.lineTo(trail[i].x, trail[i].y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawNutWall(ctx, x, y, halfW, ratio) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.ellipse(0, 0, halfW, 11, 0, Math.PI, 0, false);
  const screenGlow = ctx.createLinearGradient(0, -13, 0, 13);
  screenGlow.addColorStop(0, "rgba(167,139,250,.06)"); screenGlow.addColorStop(1, "rgba(56,189,248,.38)");
  ctx.fillStyle = screenGlow;
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.shadowColor = ratio > 0.35 ? "#a78bfa" : "#fb923c"; ctx.shadowBlur = 9;
  ctx.strokeStyle = ratio > 0.35 ? "#c4b5fd" : "#fb923c";
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.lineWidth = .8; ctx.strokeStyle = "rgba(125,211,252,.65)";
  for (let segment = -2; segment <= 2; segment++) {
    const center = segment * halfW * .3;
    ctx.beginPath();
    for (let corner = 0; corner <= 6; corner++) {
      const angle = corner * Math.PI / 3, pointX = center + Math.cos(angle) * 6, pointY = Math.sin(angle) * 5;
      if (!corner) ctx.moveTo(pointX, pointY); else ctx.lineTo(pointX, pointY);
    }
    ctx.stroke();
  }
  if (ratio < 0.68) {
    ctx.strokeStyle = "#fef08a";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-halfW * 0.45, -2); ctx.lineTo(-halfW * 0.25, 4); ctx.lineTo(-halfW * 0.1, -3);
    if (ratio < 0.35) { ctx.moveTo(halfW * 0.15, -3); ctx.lineTo(halfW * 0.35, 4); }
    ctx.stroke();
  }
  ctx.restore();
}

export function drawTacticalSystems(ctx, state, elapsed) {
  // Enemy crimson-purple front nut shield walls
  state.enemies.forEach((foe) => {
    if (foe.kind === "shielder" && foe.wallHp > 0 && foe.blinkState !== "warping") {
      drawNutWall(ctx, foe.x, foe.y + 30, 46, foe.wallHp / Math.max(1, foe.wallMaxHp));
    }
  });
  // Player captured finite 4-hit detached holo barrier
  if (state.playerWall && state.playerWall.hits > 0) {
    drawPlayerHoloBarrier(ctx, state.playerWall);
  }
  // Red enemy timed mines
  state.enemyMines.forEach((mn) => {
    ctx.save();
    ctx.translate(mn.x, mn.y);
    ctx.fillStyle = "rgba(244, 63, 94, 0.18)";
    ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#fb7185"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 15, -Math.PI * 0.5, -Math.PI * 0.5 + (mn.timer / 3) * Math.PI * 2); ctx.stroke();
    ctx.font = "16px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("💣", 0, 1);
    ctx.restore();
  });
  // Cyan player pulse mines
  state.playerMines.forEach((pm) => {
    ctx.save();
    ctx.translate(pm.x, pm.y);
    ctx.fillStyle = "rgba(56, 189, 248, 0.24)";
    ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#67e8f9"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.stroke();
    ctx.font = "15px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("💠", 0, 1);
    ctx.restore();
  });
  // Red curving homing enemy boomerangs + lock-on tether + curved trail
  state.enemyBoomerangs.forEach((bm) => {
    if (bm.phase === "hunt") {
      ctx.save();
      ctx.strokeStyle = "rgba(244, 63, 94, 0.42)";
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.moveTo(bm.x, bm.y); ctx.lineTo(state.player.x, state.player.y); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    drawBoomerangTrail(ctx, bm.trail, "#fb7185");
    ctx.save();
    ctx.translate(bm.x, bm.y);
    ctx.rotate(elapsed * 16);
    ctx.strokeStyle = bm.phase === "hunt" ? "#f43f5e" : "#fb923c";
    ctx.lineWidth = 3.2;
    for (let k = 0; k < 3; k++) {
      ctx.rotate((Math.PI * 2) / 3);
      ctx.beginPath(); ctx.arc(0, 0, 12, -0.35, 0.95); ctx.stroke();
    }
    ctx.fillStyle = "#fef08a";
    ctx.beginPath(); ctx.arc(0, 0, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  });
  // Gold-cyan captured curving homing boomerangs + ribbon trail
  state.playerBoomerangs.forEach((pb) => {
    drawBoomerangTrail(ctx, pb.trail, "#38bdf8");
    ctx.save();
    ctx.translate(pb.x, pb.y);
    ctx.rotate(-elapsed * 18);
    ctx.strokeStyle = "#fde047";
    ctx.shadowColor = "#38bdf8"; ctx.shadowBlur = 10;
    ctx.lineWidth = 3.4;
    for (let k = 0; k < 2; k++) {
      ctx.rotate(Math.PI);
      ctx.beginPath(); ctx.arc(0, 0, 12, -0.25, 1.35); ctx.stroke();
    }
    ctx.fillStyle = "#67e8f9";
    ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  });
}

export function drawBattleMisc(ctx, viewH, state, viewW = 390) {
  state.telegraphs.forEach((tl) => {
    if (tl.age < tl.warnDuration) {
      const pulse = 0.35 + 0.35 * Math.sin(tl.age * 24);
      ctx.fillStyle = `rgba(244, 63, 94, ${pulse * 0.25})`;
      if (tl.horiz) ctx.fillRect(0, tl.y - tl.width * 0.5, viewW, tl.width);
      else ctx.fillRect(tl.x - tl.width * 0.5, tl.y0, tl.width, viewH - tl.y0);
      ctx.strokeStyle = `rgba(253, 164, 175, ${0.5 + pulse * 0.5})`;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      if (tl.horiz) { ctx.moveTo(0, tl.y); ctx.lineTo(viewW, tl.y); }
      else { ctx.moveTo(tl.x, tl.y0); ctx.lineTo(tl.x, viewH); }
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      const alpha = Math.max(0, 1 - (tl.age - tl.warnDuration) / tl.fireDuration);
      ctx.fillStyle = `rgba(251, 113, 133, ${alpha * 0.85})`;
      if (tl.horiz) ctx.fillRect(0, tl.y - tl.width * 0.5, viewW, tl.width);
      else ctx.fillRect(tl.x - tl.width * 0.5, tl.y0, tl.width, viewH - tl.y0);
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
      if (tl.horiz) ctx.fillRect(0, tl.y - tl.width * 0.2, viewW, tl.width * 0.4);
      else ctx.fillRect(tl.x - tl.width * 0.2, tl.y0, tl.width * 0.4, viewH - tl.y0);
    }
  });
  state.pickups.forEach((pk) => {
    ctx.save();
    ctx.translate(pk.x, pk.y);
    const pulse = 1 + Math.sin(pk.age * 8) * 0.14;
    ctx.scale(pulse, pulse);
    if (pk.isPowerUp || pk.isSteal) {
      const meta = (pk.isSteal ? STEAL_PICKUP_META[pk.kind] : POWERUP_TYPES[pk.kind]) || POWERUP_TYPES.overdrive;
      ctx.fillStyle = meta.glow;
      ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#0f172a"; ctx.strokeStyle = meta.color; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.font = "900 13px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillStyle = "#fff"; ctx.fillText(meta.icon, 0, 1);
    } else {
      ctx.fillStyle = pk.kind === "energy" ? "rgba(56, 189, 248, 0.35)" : "rgba(250, 204, 21, 0.35)";
      ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = pk.kind === "energy" ? "#7dd3fc" : "#fde047";
      ctx.font = "900 13px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(pk.kind === "energy" ? "⚡" : "★", 0, 1);
    }
    ctx.restore();
  });
  state.playerBullets.forEach((b) => drawPlayerBullet(ctx, b));
  state.asteroids.forEach((ast) => {
    const r = ast.radius;
    ctx.save();
    ctx.translate(ast.x, ast.y);
    ctx.rotate(ast.rot);
    // Sculpted 9-vertex rugged asteroid silhouette
    ctx.beginPath();
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const rr = r * (0.82 + 0.22 * Math.abs(Math.sin(i * 2.3 + r)));
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    const rockGrad = ctx.createRadialGradient(-r * 0.32, -r * 0.32, r * 0.14, 0, 0, r * 1.12);
    if (ast.hitFlash > 0) {
      rockGrad.addColorStop(0, "#f8fafc");
      rockGrad.addColorStop(0.55, "#cbd5e1");
      rockGrad.addColorStop(1, "#475569");
    } else {
      rockGrad.addColorStop(0, "#94a3b8");
      rockGrad.addColorStop(0.55, "#475569");
      rockGrad.addColorStop(1, "#1e293b");
    }
    ctx.fillStyle = rockGrad;
    ctx.fill();
    ctx.strokeStyle = ast.hitFlash > 0 ? "#fde047" : "#64748b";
    ctx.lineWidth = 1.8;
    ctx.stroke();
    // Crater dimples
    ctx.fillStyle = "rgba(15, 23, 42, 0.48)";
    ctx.beginPath(); ctx.ellipse(-r * 0.24, -r * 0.12, r * 0.22, r * 0.16, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(r * 0.26, r * 0.24, r * 0.16, r * 0.12, -0.5, 0, Math.PI * 2); ctx.fill();
    // Glowing crystal ore veins (signals destructible reward drop)
    const veinCol = Math.round(r) % 2 === 0 ? "#38bdf8" : "#fbbf24";
    ctx.save();
    ctx.strokeStyle = veinCol;
    ctx.shadowColor = veinCol;
    ctx.shadowBlur = 7;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.35, r * 0.22); ctx.lineTo(-r * 0.04, 0); ctx.lineTo(r * 0.38, -r * 0.26);
    ctx.moveTo(-r * 0.04, 0); ctx.lineTo(r * 0.12, r * 0.32);
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  });
}

export function drawParticlesAndFloaters(ctx, state) {
  state.particles.forEach((pt) => {
    const k = 1 - pt.age / pt.life;
    ctx.globalAlpha = k;
    if (pt.kind === "ring") {
      ctx.strokeStyle = pt.col; ctx.lineWidth = 3 * k;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r + (pt.maxR - pt.r) * (pt.age / pt.life), 0, Math.PI * 2); ctx.stroke();
    } else {
      ctx.fillStyle = pt.col;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r * k, 0, Math.PI * 2); ctx.fill();
    }
  });
  ctx.globalAlpha = 1;
  ctx.textAlign = "center"; ctx.font = "900 13px sans-serif";
  state.floaters.forEach((fl) => {
    ctx.globalAlpha = Math.max(0, 1 - fl.age / fl.life);
    ctx.fillStyle = fl.color; ctx.strokeStyle = "rgba(4, 12, 24, 0.85)"; ctx.lineWidth = 3;
    ctx.strokeText(fl.text, fl.x, fl.y);
    ctx.fillText(fl.text, fl.x, fl.y);
  });
  ctx.globalAlpha = 1;
}

export function fireBossStolenWeapon(boss, state, { addFloater, sfx }) {
  const list = boss?.stolenWeapons;
  if (!list?.length) return;
  const wpnId = list[(boss.stolenIdx = (boss.stolenIdx || 0) + 1) % list.length];
  const px = state.player.x, py = state.player.y;
  const dmg = Math.max(0.5, (boss.bulletDamage || 20) * 0.025);
  const aim = Math.atan2(py - boss.y, px - boss.x);
  addFloater(boss.x, boss.y + boss.radius + 14, "🛸 " + t("缴获武装反击!"), "#fda4af");
  sfx?.("error");
  [-1, 1].forEach((s) => {
    const ox = s * (boss.radius * 0.72), sx = boss.x + ox, sy = boss.y + 12;
    if (wpnId === "weapon-pogo-toaster" || wpnId === "weapon-icbm-toast") {
      state.enemyBullets.push({ x: sx, y: sy, vx: s * 95, vy: 215, r: 8, color: "#f43f5e", damage: dmg, homing: 2.1, age: 0 });
    } else if (wpnId === "weapon-bio-vine") {
      [-0.22, 0.22].forEach((d, idx) => state.enemyBullets.push({ x: sx, y: sy, vx: Math.sin(d) * 190, vy: 210, r: 7, color: "#c084fc", damage: dmg * 0.85, wave: true, wavePhase: idx * 2, age: 0 }));
    } else if (wpnId === "weapon-cryo-beam") {
      state.enemyBullets.push({ x: sx, y: sy, vx: Math.cos(aim) * 265, vy: Math.sin(aim) * 265, r: 7.5, color: "#38bdf8", damage: dmg * 0.9, slowSec: 1.2, age: 0 });
    } else if (wpnId === "weapon-flamethrower-fan") {
      [-0.28, 0, 0.28].forEach((off) => state.enemyBullets.push({ x: sx, y: sy, vx: Math.cos(aim + off) * 230, vy: Math.sin(aim + off) * 230, r: 7.5, color: "#f97316", damage: dmg * 0.8, age: 0 }));
    } else {
      state.enemyBullets.push({ x: sx, y: sy, vx: Math.cos(aim) * 225, vy: Math.sin(aim) * 225, r: 8, color: "#a855f7", damage: dmg, homing: wpnId === "weapon-arc" || wpnId === "weapon-ufo-vacuum" ? 2.2 : 0, age: 0 });
    }
  });
}

export function drawBossStolenPods(ctx, boss, elapsed) {
  if (!boss?.stolenWeapons?.length) return;
  const r = boss.radius || 46;
  ctx.save();
  [-1, 1].forEach((s) => {
    const px = boss.x + s * (r * 0.78), py = boss.y + 8;
    const pulse = 0.7 + 0.3 * Math.sin(elapsed * 8);
    ctx.fillStyle = `rgba(244, 63, 94, ${0.35 * pulse})`;
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px, py, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#f43f5e";
    ctx.fillRect(px - 3, py + 4, 6, 9);
  });
  ctx.restore();
}
