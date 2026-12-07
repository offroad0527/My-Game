/* Real-time vertical space shooter weapon ballistics, gadget ultimates, and boss bullet patterns. */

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
  const volleyDmg = basePower * boostMult * (firstCrit ? 1.5 : 1);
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
        x: px + a * 26, y: py, vx: Math.sin(a) * spd, vy: -Math.cos(a) * spd, r: 7,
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

  return prof.cadence / (state.overdriveLeft > 0 ? 1.55 : 1);
}

export function spawnBossPattern(boss, state, patternIdx) {
  const bx = boss.x;
  const by = boss.y + boss.radius * 0.52;
  const px = state.player.x;
  const py = state.player.y;
  const col = boss.bulletColor || "#f43f5e";
  const tierMult = boss.difficulty === "extreme" ? 1.25 : boss.difficulty === "hard" ? 1.12 : 1;
  const speed = (178 + Math.min(85, (boss.wave || 1) * 14)) * tierMult;
  const dmg = Math.max(10, boss.bulletDamage || 16);
  const mode = patternIdx % 4;

  if (mode === 0) {
    // 5-way downward fan aimed near player
    const baseAngle = Math.atan2(py - by, px - bx);
    [-0.38, -0.19, 0, 0.19, 0.38].forEach((off) => {
      const a = baseAngle + off;
      state.enemyBullets.push({
        x: bx, y: by, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
        r: 6, color: col, damage: dmg, age: 0
      });
    });
  } else if (mode === 1) {
    // Wing pod cross-salvo
    [-boss.radius * 0.68, boss.radius * 0.68].forEach((ox) => {
      [-0.22, 0, 0.22].forEach((spread) => {
        const a = Math.PI * 0.5 + spread - (ox > 0 ? 0.12 : -0.12);
        state.enemyBullets.push({
          x: bx + ox, y: by - 8, vx: Math.cos(a) * speed * 0.96, vy: Math.sin(a) * speed * 0.96,
          r: 6.5, color: "#fb923c", damage: dmg * 1.05, age: 0
        });
      });
    });
  } else if (mode === 2) {
    // Glowing radial crescent ring
    const count = boss.enraged ? 9 : 7;
    const rot = (patternIdx * 0.35) % 0.7;
    for (let i = 0; i < count; i++) {
      const a = 0.24 * Math.PI + (i / Math.max(1, count - 1)) * (0.52 * Math.PI) + (rot - 0.35) * 0.25;
      state.enemyBullets.push({
        x: bx, y: by, vx: Math.cos(a) * speed * 0.92, vy: Math.sin(a) * speed * 0.92,
        r: 6, color: "#c084fc", damage: dmg * 0.95, age: 0
      });
    }
  } else {
    // Telegraphed vertical laser beam warning (1.05s telegraph -> 0.45s beam)
    state.telegraphs.push({
      x: px,
      y0: by,
      width: 34,
      warnDuration: 1.05,
      fireDuration: 0.42,
      age: 0,
      damage: dmg * 1.45,
      color: col,
      ticked: false
    });
  }
}
