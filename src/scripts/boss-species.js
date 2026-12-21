/* Five-Species Alien Boss Roster, Protective Shields, Counter-Hazard Risks, Signature Attacks & Shaped Projectiles (cg-v48). */
const t = (...a) => (window.t ? window.t(...a) : a[0]);

export const SPECIES_BOSSES = [
  {
    wave: 1, name: "异形噬星虫母", type: "bio", weak: "magnetic", sprite: "boss_bio",
    hp: 52, shield: 18, attack: 14, saucerColor: "#2e5c44", domeColor: "#4ade80", scale: 1.06,
    bulletShape: "spine", trait: "强酸腐蚀木甲与生物装", shieldKey: "runePurifier", exploreZone: "遗迹",
    rewardStars: 4, rewardMat: "木料", rewardMatCount: 2, rewardPart: "alloyBeam", rewardCard: "shield"
  },
  {
    wave: 2, name: "磁极金刚机甲", type: "magnetic", weak: "thermal", sprite: "boss_magnetic",
    hp: 58, shield: 26, attack: 15, saucerColor: "#285380", domeColor: "#38bdf8", scale: 1.14,
    bulletShape: "claw", trait: "强磁吸走金属装备", shieldKey: "seaInsulator", exploreZone: "海岸",
    rewardStars: 5, rewardMat: "导线", rewardMatCount: 2, rewardPart: "titaniumPlate", rewardCard: "repair"
  },
  {
    wave: 3, name: "星陨岩石精怪", type: "gravity", weak: "bio", sprite: "boss_gravity",
    hp: 62, shield: 22, attack: 14, saucerColor: "#5c4b37", domeColor: "#f59e0b", scale: 1.12,
    bulletShape: "rock", trait: "重力震碎冷凝装备", shieldKey: "vineBuffer", exploreZone: "森林",
    rewardStars: 5, rewardMat: "齿轮", rewardMatCount: 2, rewardPart: "alloyBeam", rewardCard: "overdrive"
  },
  {
    wave: 4, name: "极寒冰山巨兽", type: "cryo", weak: "gravity", sprite: "boss_cryo",
    hp: 74, shield: 32, attack: 18, saucerColor: "#336985", domeColor: "#7dd3fc", scale: 1.24,
    bulletShape: "ice", trait: "极寒冻僵热能炮口", shieldKey: "vineBuffer", exploreZone: "森林",
    rewardStars: 8, rewardMat: "齿轮", rewardMatCount: 3, rewardPart: "warpCoil", rewardCard: "overdrive"
  },
  {
    wave: 5, name: "熔核火山巨兽", type: "thermal", weak: "cryo", sprite: "boss_thermal",
    hp: 70, shield: 28, attack: 18, saucerColor: "#7c3222", domeColor: "#f97316", scale: 1.22,
    bulletShape: "lava", trait: "烈焰引燃木甲与藤蔓", shieldKey: "seaInsulator", exploreZone: "海岸",
    rewardStars: 7, rewardMat: "木料", rewardMatCount: 2, rewardPart: "plasmaCore", rewardCard: "shield"
  }
];

export const SPECIES_SHIELDS = {
  vineBuffer: { id: "vineBuffer", emoji: "🌿", name: "韧藤缓冲盾", zone: "森林", blocks: ["gravity", "cryo"], desc: "森林探险掉落 · 防石怪震碎冷凝装与冰怪冻僵火器" },
  seaInsulator: { id: "seaInsulator", emoji: "🫧", name: "深海绝缘盾", zone: "海岸", blocks: ["magnetic", "thermal"], desc: "海岸探险掉落 · 防磁吸机甲吸走金属装与火山怪引燃草木" },
  runePurifier: { id: "runePurifier", emoji: "🔶", name: "符文净蚀盾", zone: "遗迹", blocks: ["bio"], desc: "遗迹探险掉落 · 防异形虫母强酸腐蚀木甲与生物装" }
};

export function evaluateLoadoutRisk(bossType, loadout = {}, modules = [], speciesShields = {}) {
  const species = SPECIES_BOSSES.find((b) => b.type === bossType) || SPECIES_BOSSES[2];
  const shieldMeta = SPECIES_SHIELDS[species.shieldKey] || SPECIES_SHIELDS.vineBuffer;
  const shieldCount = Math.max(0, Number(speciesShields?.[shieldMeta.id]) || 0);
  const equipped = ["船体", "引擎", "武器", "外挂"].map((slot) => modules.find((m) => m.id === loadout[slot])).filter(Boolean);
  const vulnerableMods = equipped.filter((m) => {
    if (bossType === "magnetic") return !!m.isMetal;
    if (bossType === "gravity") return m.type === "cryo";
    if (bossType === "cryo") return m.type === "thermal";
    if (bossType === "thermal" || bossType === "bio") return !!m.isBioWood;
    return false;
  });
  return {
    species,
    shieldMeta,
    shieldCount,
    protected: shieldCount > 0,
    vulnerableSlots: [...new Set(vulnerableMods.map((m) => m.slot))],
    vulnerableMods
  };
}

export const SPECIES_SNARES = {
  bio: { title: "糟糕！被虫族毒藤缠绕！", breakVerb: "挣脱毒藤", color: "#4ade80", dot: 8, maxHits: 4 },
  magnetic: { title: "糟糕！被强磁电弧锁死！", breakVerb: "挣断磁链", color: "#38bdf8", dot: 8, maxHits: 4 },
  gravity: { title: "糟糕！被重力石化枷锁禁锢！", breakVerb: "震碎石锁", color: "#f59e0b", dot: 8, maxHits: 4 },
  cryo: { title: "糟糕！战机被极寒冰封！", breakVerb: "破冰解封", color: "#7dd3fc", dot: 7, maxHits: 4 },
  thermal: { title: "糟糕！被熔岩火环引燃！", breakVerb: "扑灭烈焰", color: "#f97316", dot: 9, maxHits: 4 }
};

export function triggerSpeciesSnare(bossType, state, api, isLight = false) {
  const sp = SPECIES_BOSSES.find((b) => b.type === bossType) || SPECIES_BOSSES[0];
  const shieldMeta = SPECIES_SHIELDS[sp.shieldKey] || SPECIES_SHIELDS.vineBuffer;
  const sn = SPECIES_SNARES[bossType] || SPECIES_SNARES.bio;
  const p = state.player;
  if ((state.shieldCharges || 0) <= 0 && (state.shieldReserve || 0) > 0) {
    state.shieldReserve--;
    state.shieldCharges = 2;
    state.speciesDebuff = null;
    state.weaponRateMult = 1;
    state.weaponDmgMult = 1;
    state.gadgetBlocked = false;
    api?.onConsumeShield?.(shieldMeta.id);
  }
  if ((state.shieldCharges || 0) > 0) {
    state.shieldCharges--;
    state.shieldBlockFlash = 1.15;
    api?.addExplosion?.(p.x, p.y, "#fde047", 22, true);
    api?.sfx?.("victory");
    api?.addFloater?.(p.x, p.y - 34, "🛡️ " + t("护盾抵挡!"), "#4ade80");
    state.phaseBannerText = "🛡️ " + t("{shield}挡下「{snare}」！（还可挡 {left} 次）", {
      shield: t(shieldMeta.name), snare: t(sn.title), left: state.shieldCharges + (state.shieldReserve || 0) * 2
    });
    state.phaseBannerLeft = 2.4;
    return false;
  }
  const hits = isLight ? 3 : sn.maxHits;
  state.snare = { type: bossType, hp: hits, maxHp: hits, life: isLight ? 4.2 : 5.5, tickCd: 0.75, shakeAccum: 0, lastDir: 0 };
  api?.sfx?.("error");
  api?.addFloater?.(p.x, p.y - 36, "⚠️ " + t(sn.title), sn.color);
  return true;
}

export function tapBreakSnare(state, api) {
  const sn = state.snare;
  if (!sn) return false;
  sn.hp -= 1;
  api?.sfx?.("click");
  api?.addExplosion?.(state.player.x, state.player.y, "#fde047", 8, false);
  if (sn.hp <= 0) {
    state.snare = null;
    api?.sfx?.("assemble");
    api?.addFloater?.(state.player.x, state.player.y - 30, "💥 " + t("挣脱禁锢!"), "#4ade80");
    return true;
  }
  return false;
}

export function shakeBreakSnare(state, dx, api) {
  return false;
}

export function shieldBreakSnare(state, api) {
  const sn = state.snare;
  if (!sn || (state.shieldReserve || 0) <= 0) return false;
  const sp = SPECIES_BOSSES.find((b) => b.type === sn.type) || SPECIES_BOSSES[0];
  const shieldMeta = SPECIES_SHIELDS[sp.shieldKey] || SPECIES_SHIELDS.vineBuffer;
  state.shieldReserve--;
  state.shieldCharges = 1;
  state.snare = null;
  state.speciesDebuff = null;
  state.weaponRateMult = 1;
  state.weaponDmgMult = 1;
  state.gadgetBlocked = false;
  state.shieldBlockFlash = 1.15;
  api?.onConsumeShield?.(shieldMeta.id);
  api?.sfx?.("victory");
  api?.addExplosion?.(state.player.x, state.player.y, "#fde047", 24, true);
  api?.addFloater?.(state.player.x, state.player.y - 34, "🛡️ " + t("护盾震碎禁锢!"), "#fde047");
  return true;
}

export function spawnSpeciesBossAttack(boss, state, patternIdx, viewW, viewH, api = null) {
  const bx = boss.x, by = boss.y + boss.radius * 0.5;
  const px = state.player.x, py = state.player.y;
  const tierMult = boss.difficulty === "extreme" ? 1.26 : boss.difficulty === "hard" ? 1.14 : 1.04;
  const speed = (196 + Math.min(80, (boss.wave || 1) * 12)) * tierMult;
  const dmg = Math.min(30, Math.max(14, boss.bulletDamage || 18));
  const mode = patternIdx % 3;
  const isElite = boss.combatMode === "elite";
  if (mode === 1 && state.elapsed > 4.8 && (state.snareCd || 0) <= 0 && !state.snare) {
    state.snareCd = isElite ? 13 : 8.5;
    triggerSpeciesSnare(boss.type, state, api, isElite);
  }

  if (boss.type === "bio") {
    if (mode === 0) {
      [-1, 1].forEach((s, i) => {
        state.enemies.push({
          kind: "egg", sprite: "drone", hp: 58, maxHp: 58, shield: 0,
          x: bx + s * 42, y: by, homeX: Math.max(40, Math.min(viewW - 40, bx + s * 78)), homeY: by + 68,
          radius: 18, type: "bio", hatchLeft: 2.6, damage: Math.round(dmg * 1.15), shootCd: 99, blinkState: "idle", phase: i, hitFlash: 0
        });
      });
    } else if (mode === 1) {
      state.hazardPools.push({ kind: "acid", x: Math.max(48, Math.min(viewW - 48, px)), y: Math.max(viewH * 0.56, Math.min(viewH - 165, py)), r: 44, life: 3.4, maxLife: 3.4, tickCd: 0.25, damage: Math.round(dmg * 0.65) });
    }
    const baseA = Math.atan2(py - by, px - bx);
    [-0.3, -0.1, 0.1, 0.3].forEach((off, idx) => {
      state.enemyBullets.push({ x: bx, y: by, vx: Math.cos(baseA + off) * speed, vy: Math.sin(baseA + off) * speed, r: 7, shape: "spine", color: "#4ade80", damage: dmg, wave: true, wavePhase: idx * 1.6, age: 0 });
    });
  } else if (boss.type === "magnetic") {
    if (mode === 0) {
      state.magPullLeft = Math.max(state.magPullLeft || 0, 1.85);
      [-1, 1].forEach((s) => {
        for (let k = -1; k <= 1; k++) {
          const a = Math.PI * 0.5 + s * 0.22 + k * 0.14;
          state.enemyBullets.push({ x: bx + s * 28, y: by, vx: Math.cos(a) * speed * 1.08, vy: Math.sin(a) * speed * 1.08, r: 9, shape: "claw", color: "#38bdf8", damage: dmg, age: 0 });
        }
      });
    } else if (mode === 1) {
      state.electricTethers.push({ x1: Math.max(36, bx - 85), x2: Math.min(viewW - 36, bx + 85), y: by + 16, vy: 155, life: 3.2, tickCd: 0, damage: Math.round(dmg * 0.9) });
    } else {
      [-0.36, 0, 0.36].forEach((off) => {
        const a = Math.atan2(py - by, px - bx) + off;
        state.enemyBullets.push({ x: bx, y: by, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: 8, shape: "claw", color: "#818cf8", damage: dmg, homing: 1.8, age: 0 });
      });
    }
  } else if (boss.type === "gravity") {
    if (mode === 0) {
      state.gravityRings.push({ x: bx, y: by, r: 22, maxR: viewH * 0.72, speed: 165, gapAngle: Math.atan2(py - by, px - bx) + (Math.random() < 0.5 ? 0.5 : -0.5), gapHalf: 0.48, hit: false, damage: dmg * 1.1 });
    } else if (mode === 1 && state.enemies.filter((e) => e.kind === "orbitRock").length < 3) {
      for (let k = 0; k < 3; k++) {
        state.enemies.push({ kind: "orbitRock", sprite: "drone", hp: 52, maxHp: 52, shield: 0, x: bx, y: by, radius: 17, type: "gravity", orbitAngle: (Math.PI * 2 * k) / 3, shootCd: 99, blinkState: "idle", phase: k, hitFlash: 0 });
      }
    }
    [-0.24, 0.24].forEach((off) => {
      const a = Math.atan2(py - by, px - bx) + off;
      state.enemyBullets.push({ x: bx, y: by, vx: Math.cos(a) * speed * 0.88, vy: Math.sin(a) * speed * 0.88, r: 10, shape: "rock", color: "#d97706", damage: dmg * 1.08, splitY: Math.max(240, py - 95), age: 0 });
    });
  } else if (boss.type === "cryo") {
    if (mode === 0) {
      for (let i = 0; i < 4; i++) {
        const tx = Math.max(36, Math.min(viewW - 36, px + (i - 1.5) * 46));
        state.icicleLocks.push({ x: bx + (i - 1.5) * 26, y: by + 18, aimX: tx, warn: 0.78, damage: dmg * 1.05 });
      }
    } else if (mode === 1) {
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI * 2 * k) / 6 + patternIdx * 0.25;
        state.enemyBullets.push({ x: bx, y: by + 20, vx: Math.cos(a) * speed * 0.9, vy: Math.sin(a) * speed * 0.9 + 55, r: 8, shape: "ice", color: "#7dd3fc", damage: dmg, slowSec: 0.9, age: 0 });
      }
    } else {
      [-0.36, -0.18, 0, 0.18, 0.36].forEach((off) => {
        const a = Math.atan2(py - by, px - bx) + off;
        state.enemyBullets.push({ x: bx, y: by, vx: Math.cos(a) * speed * 0.95, vy: Math.sin(a) * speed * 0.95, r: 9.5, shape: "frost", color: "#bae6fd", damage: dmg * 0.9, slowSec: 1.3, age: 0 });
      });
    }
  } else {
    if (mode === 0) {
      for (let i = 0; i < (boss.enraged ? 4 : 3); i++) {
        const tx = 44 + ((i + 0.5) / (boss.enraged ? 4 : 3)) * (viewW - 88) + (Math.random() - 0.5) * 32;
        const ty = Math.max(viewH * 0.54, Math.min(viewH - 165, py + (Math.random() - 0.5) * 65));
        state.lavaDrops.push({ sx: bx, sy: by - 14, tx, ty, age: 0, dur: 0.95, r: 36, damage: dmg });
      }
    } else if (mode === 1) {
      state.telegraphs.push({ x: px, y0: by, width: 32, warnDuration: 0.92, fireDuration: 0.4, age: 0, damage: dmg * 1.35, color: "#fb923c", ticked: false });
      state.telegraphs.push({ horiz: true, y: py, x0: 0, width: 28, warnDuration: 0.92, fireDuration: 0.4, age: 0, damage: dmg * 1.25, color: "#f97316", ticked: false });
    }
    const baseA = Math.atan2(py - by, px - bx);
    [-0.25, 0, 0.25].forEach((off) => {
      state.enemyBullets.push({ x: bx, y: by, vx: Math.cos(baseA + off) * speed, vy: Math.sin(baseA + off) * speed, r: 8, shape: "lava", color: "#f97316", damage: dmg, age: 0 });
    });
  }
}

export function updateSpeciesHazards(state, dt, viewW, viewH, foeTimeScale, api) {
  const p = state.player;
  const { hitPlayer, addExplosion, addFloater, sfx } = api;

  if (state.snareCd > 0) state.snareCd = Math.max(0, state.snareCd - dt * foeTimeScale);
  if (state.shieldBlockFlash > 0) state.shieldBlockFlash = Math.max(0, state.shieldBlockFlash - dt);
  if (state.snare) {
    const sn = state.snare;
    const meta = SPECIES_SNARES[sn.type] || SPECIES_SNARES.bio;
    sn.life -= dt * foeTimeScale;
    sn.tickCd -= dt;
    if (sn.tickCd <= 0) {
      sn.tickCd = 0.95;
      hitPlayer(meta.dot);
      addFloater(p.x, p.y - 26, `-${meta.dot}`, meta.color);
    }
    if (sn.life <= 0) state.snare = null;
  }

  if (state.magPullLeft > 0 && state.boss) {
    state.magPullLeft = Math.max(0, state.magPullLeft - dt * foeTimeScale);
    const dx = state.boss.x - p.x, dy = (state.boss.y + 80) - p.y;
    const d = Math.hypot(dx, dy) || 1;
    p.x = Math.max(26, Math.min(viewW - 26, p.x + (dx / d) * 68 * dt * foeTimeScale));
    p.y = Math.max(106, Math.min(viewH - 138, p.y + (dy / d) * 44 * dt * foeTimeScale));
  }

  for (let i = state.enemies.length - 1; i >= 0; i--) {
    const foe = state.enemies[i];
    if (foe.kind === "egg") {
      foe.hatchLeft -= dt * foeTimeScale;
      if (foe.hatchLeft <= 0) {
        addExplosion(foe.x, foe.y, "#4ade80", 12, true);
        addFloater(foe.x, foe.y, t("🐛 虫卵孵化!"), "#4ade80");
        state.enemies.splice(i, 1, { kind: "seeker", sprite: "drone", hp: 38, maxHp: 38, x: foe.x, y: foe.y, radius: 15, type: "bio", damage: foe.damage || 18, shootCd: 99, phase: 0, hitFlash: 0, blinkState: "idle" });
      }
    } else if (foe.kind === "orbitRock" && state.boss) {
      foe.orbitAngle = (foe.orbitAngle || 0) + dt * 2.4 * foeTimeScale;
      foe.homeX = state.boss.x + Math.cos(foe.orbitAngle) * (state.boss.radius + 32);
      foe.homeY = state.boss.y + Math.sin(foe.orbitAngle) * (state.boss.radius * 0.72 + 20);
      foe.x = foe.homeX; foe.y = foe.homeY;
    }
  }

  for (let i = state.hazardPools.length - 1; i >= 0; i--) {
    const pl = state.hazardPools[i];
    pl.life -= dt * foeTimeScale;
    if (pl.life <= 0) { state.hazardPools.splice(i, 1); continue; }
    pl.tickCd -= dt;
    if (Math.hypot(p.x - pl.x, p.y - pl.y) <= pl.r + 14) {
      state.playerSlowLeft = Math.max(state.playerSlowLeft || 0, 0.35);
      if (pl.tickCd <= 0) { pl.tickCd = 0.6; hitPlayer(pl.damage || 12); }
    }
  }

  for (let i = state.electricTethers.length - 1; i >= 0; i--) {
    const et = state.electricTethers[i];
    et.life -= dt * foeTimeScale;
    et.y += et.vy * dt * foeTimeScale;
    et.tickCd = Math.max(0, (et.tickCd || 0) - dt);
    if (Math.abs(p.y - et.y) <= 13 && p.x >= et.x1 - 8 && p.x <= et.x2 + 8 && et.tickCd <= 0) {
      et.tickCd = 0.55; hitPlayer(et.damage || 16);
    }
    if (et.life <= 0 || et.y > viewH + 20) state.electricTethers.splice(i, 1);
  }

  for (let i = state.gravityRings.length - 1; i >= 0; i--) {
    const gr = state.gravityRings[i];
    gr.r += gr.speed * dt * foeTimeScale;
    if (!gr.hit) {
      const dist = Math.hypot(p.x - gr.x, p.y - gr.y);
      if (Math.abs(dist - gr.r) <= 13) {
        const ang = Math.atan2(p.y - gr.y, p.x - gr.x);
        let diff = Math.abs(ang - gr.gapAngle);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        if (diff > gr.gapHalf) { gr.hit = true; hitPlayer(gr.damage || 18); }
      }
    }
    if (gr.r >= gr.maxR) state.gravityRings.splice(i, 1);
  }

  for (let i = state.icicleLocks.length - 1; i >= 0; i--) {
    const ic = state.icicleLocks[i];
    ic.warn -= dt * foeTimeScale;
    if (ic.warn <= 0) {
      const a = Math.atan2(viewH - ic.y, ic.aimX - ic.x);
      state.enemyBullets.push({ x: ic.x, y: ic.y, vx: Math.cos(a) * 340, vy: Math.sin(a) * 340, r: 8, shape: "ice", color: "#38bdf8", damage: ic.damage || 20, slowSec: 1.0, age: 0 });
      sfx?.("click");
      state.icicleLocks.splice(i, 1);
    }
  }

  for (let i = state.lavaDrops.length - 1; i >= 0; i--) {
    const ld = state.lavaDrops[i];
    ld.age += dt * foeTimeScale;
    if (ld.age >= ld.dur) {
      addExplosion(ld.tx, ld.ty, "#f97316", 14, true);
      if (Math.hypot(p.x - ld.tx, p.y - ld.ty) <= ld.r + 10) hitPlayer(ld.damage || 18);
      state.hazardPools.push({ kind: "lava", x: ld.tx, y: ld.ty, r: ld.r, life: 3.4, maxLife: 3.4, tickCd: 0.4, damage: Math.round((ld.damage || 18) * 0.65) });
      state.lavaDrops.splice(i, 1);
    }
  }

  for (let i = state.enemyBullets.length - 1; i >= 0; i--) {
    const eb = state.enemyBullets[i];
    if (eb.shape === "rock" && eb.splitY && eb.y >= eb.splitY) {
      for (let k = -2; k <= 2; k++) {
        const a = Math.PI * 0.5 + k * 0.34;
        state.enemyBullets.push({ x: eb.x, y: eb.y, vx: Math.cos(a) * 195, vy: Math.sin(a) * 195, r: 5.5, shape: "rock", color: "#fbbf24", damage: Math.max(12, Math.round(eb.damage * 0.62)), age: 0 });
      }
      addExplosion(eb.x, eb.y, "#f59e0b", 8, false);
      state.enemyBullets.splice(i, 1);
    }
  }

  if (state.speciesDebuff === "acidBurn" || state.speciesDebuff === "flameBurn") {
    state.debuffTickCd = (state.debuffTickCd || 2.8) - dt;
    if (state.debuffTickCd <= 0) {
      state.debuffTickCd = 3.2;
      hitPlayer(12);
      addFloater(p.x, p.y - 30, t(state.speciesDebuff === "acidBurn" ? "🧪 酸蚀伤害!" : "🔥 灼烧伤害!"), "#fb923c");
    }
  }
}

export function clearSpeciesHazardsByGadget(skill, bossType, state, { addFloater, addExplosion }) {
  const clears = [];
  if (skill === "blizzard" || skill === "cryoHeal") {
    if (state.hazardPools.length || state.lavaDrops.length) {
      state.hazardPools = state.hazardPools.filter((h) => h.kind !== "lava");
      state.lavaDrops.length = 0;
      clears.push("❄️ 浇灭岩浆!");
    }
    if (bossType === "thermal") { state.speciesDebuff = null; clears.push("🧯 解除灼烧!"); }
  } else if (skill === "hotMic") {
    state.magPullLeft = 0; state.electricTethers.length = 0;
    if (state.speciesDebuff === "magDisable") { state.speciesDebuff = null; state.weaponRateMult = 1; clears.push("🧲 融磁夺回装备!"); }
  } else if (skill === "disco") {
    state.hazardPools.length = 0;
    state.enemies = state.enemies.filter((e) => e.kind !== "egg");
    if (bossType === "bio") { state.speciesDebuff = null; clears.push("🪩 净蚀破虫群!"); }
  } else if (skill === "overclock") {
    state.icicleLocks.length = 0;
    if (state.speciesDebuff === "thermalFreeze") { state.speciesDebuff = null; state.weaponRateMult = 1; clears.push("⏰ 震碎冰封!"); }
  } else if (skill === "sporePod") {
    state.gravityRings.length = 0;
    state.enemies = state.enemies.filter((e) => e.kind !== "orbitRock");
    if (state.speciesDebuff === "cryoShatter") { state.speciesDebuff = null; state.weaponDmgMult = 1; clears.push("🌿 再生修复震裂!"); }
  }
  if (state.snare) {
    state.snare = null;
    clears.push("⚡ 绝技震碎禁锢!");
  }
  if (clears.length) {
    addFloater(state.player.x, state.player.y - 42, t(clears[0]), "#4ade80");
    addExplosion(state.player.x, state.player.y, "#4ade80", 14, true);
  }
}

export function drawSpeciesHazards(ctx, state, elapsed) {
  if (state.magPullLeft > 0 && state.boss) {
    ctx.save();
    ctx.strokeStyle = `rgba(56, 189, 248, ${(0.25 + 0.25 * Math.sin(elapsed * 16)).toFixed(2)})`;
    ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(state.player.x, state.player.y); ctx.lineTo(state.boss.x, state.boss.y); ctx.stroke();
    ctx.setLineDash([]); ctx.restore();
  }
  state.hazardPools.forEach((pl) => {
    const isLava = pl.kind === "lava";
    const rx = pl.r, ry = pl.r * 0.58;
    const drawBlob = (scaleX, scaleY) => {
      ctx.beginPath();
      for (let i = 0; i <= 18; i++) {
        const a = (i / 18) * Math.PI * 2;
        const wob = 1 + Math.sin(a * 3 + elapsed * 2.2 + pl.x) * 0.11 + Math.cos(a * 5 - elapsed * 1.7 + pl.y * 0.05) * 0.06;
        const px = Math.cos(a) * rx * scaleX * wob;
        const py = Math.sin(a) * ry * scaleY * wob;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };
    ctx.save();
    ctx.translate(pl.x, pl.y);
    // Soft outer pulsing hazard aura
    drawBlob(1.16 + Math.sin(elapsed * 4 + pl.x) * 0.04, 1.16 + Math.sin(elapsed * 4 + pl.x) * 0.04);
    ctx.fillStyle = isLava ? "rgba(249, 115, 22, 0.14)" : "rgba(74, 222, 128, 0.15)";
    ctx.fill();
    // Main organic pool with radial depth gradient
    drawBlob(1, 1);
    const pg = ctx.createRadialGradient(-rx * 0.12, -ry * 0.14, rx * 0.1, 0, 0, rx * 1.12);
    if (isLava) {
      pg.addColorStop(0, "rgba(254, 240, 138, 0.85)");
      pg.addColorStop(0.45, "rgba(249, 115, 22, 0.72)");
      pg.addColorStop(1, "rgba(124, 45, 18, 0.82)");
    } else {
      pg.addColorStop(0, "rgba(190, 242, 100, 0.80)");
      pg.addColorStop(0.5, "rgba(34, 197, 94, 0.62)");
      pg.addColorStop(1, "rgba(6, 78, 59, 0.80)");
    }
    ctx.fillStyle = pg;
    ctx.fill();
    ctx.strokeStyle = isLava ? "#fdba74" : "#86efac";
    ctx.shadowColor = isLava ? "#f97316" : "#22c55e";
    ctx.shadowBlur = 9;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.shadowBlur = 0;
    // Animated expanding/popping bubbles & rising sparks
    for (let k = 0; k < 4; k++) {
      const ph = (elapsed * 1.25 + k * 0.27 + pl.x * 0.01) % 1;
      const bx = Math.sin(k * 2.1 + pl.x * 0.2) * rx * 0.56;
      const by = Math.cos(k * 1.7 + pl.y * 0.15) * ry * 0.42 - ph * 8;
      const br = 2.2 + ph * 5.2;
      ctx.globalAlpha = 1 - ph * 0.85;
      ctx.strokeStyle = isLava ? "#fef08a" : "#d9f99d";
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = isLava ? "#fde047" : "#bef264";
      ctx.beginPath(); ctx.arc(bx - br * 0.25, by - br * 0.25, Math.max(1, br * 0.22), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  });
  state.electricTethers.forEach((et) => {
    ctx.save();
    ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(et.x1, et.y); ctx.lineTo((et.x1 + et.x2) * 0.5, et.y + (Math.random() - 0.5) * 9); ctx.lineTo(et.x2, et.y); ctx.stroke();
    [et.x1, et.x2].forEach((cx) => { ctx.fillStyle = "#f43f5e"; ctx.beginPath(); ctx.arc(cx, et.y, 7, 0, Math.PI * 2); ctx.fill(); });
    ctx.restore();
  });
  state.gravityRings.forEach((gr) => {
    ctx.save();
    ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(gr.x, gr.y, gr.r, gr.gapAngle + gr.gapHalf, gr.gapAngle - gr.gapHalf + Math.PI * 2); ctx.stroke();
    ctx.restore();
  });
  state.icicleLocks.forEach((ic) => {
    ctx.save();
    ctx.strokeStyle = "rgba(125, 211, 252, 0.52)"; ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(ic.x, ic.y); ctx.lineTo(ic.aimX, 820); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "#7dd3fc"; ctx.beginPath(); ctx.moveTo(ic.x - 5, ic.y - 8); ctx.lineTo(ic.x + 5, ic.y - 8); ctx.lineTo(ic.x, ic.y + 10); ctx.closePath(); ctx.fill();
    ctx.restore();
  });
  state.lavaDrops.forEach((ld) => {
    const u = Math.min(1, ld.age / ld.dur);
    const x = ld.sx + (ld.tx - ld.sx) * u, y = ld.sy + (ld.ty - ld.sy) * u - Math.sin(u * Math.PI) * 58;
    ctx.save();
    ctx.strokeStyle = "rgba(249, 115, 22, 0.55)"; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(ld.tx, ld.ty, ld.r * u, ld.r * 0.56 * u, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#f97316"; ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fde047"; ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  });
}

export function drawShapedEnemyBullet(ctx, eb, elapsed) {
  ctx.save();
  ctx.translate(eb.x, eb.y);
  const ang = Math.atan2(eb.vy || 1, eb.vx || 0);
  if (eb.shape === "claw") {
    ctx.rotate(ang);
    ctx.strokeStyle = eb.color || "#38bdf8"; ctx.lineWidth = 2.8;
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath(); ctx.arc(0, k * 5, 9, -0.7, 0.7); ctx.stroke();
    }
  } else if (eb.shape === "rock") {
    ctx.rotate(elapsed * 5 + eb.age);
    ctx.fillStyle = "#78716c"; ctx.strokeStyle = eb.color || "#f59e0b"; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2, rr = eb.r * (i % 2 ? 1.1 : 0.78);
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (eb.shape === "ice") {
    ctx.rotate(ang + Math.PI * 0.5);
    ctx.fillStyle = "#7dd3fc"; ctx.strokeStyle = "#e0f2fe"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, -eb.r * 1.5); ctx.lineTo(eb.r * 0.75, eb.r * 0.9); ctx.lineTo(-eb.r * 0.75, eb.r * 0.9); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (eb.shape === "frost") {
    ctx.fillStyle = "rgba(186, 230, 253, 0.78)";
    ctx.beginPath(); ctx.arc(0, 0, eb.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.5;
    for (let k = 0; k < 3; k++) { const a = (k * Math.PI) / 3 + elapsed; ctx.beginPath(); ctx.moveTo(Math.cos(a) * -eb.r, Math.sin(a) * -eb.r); ctx.lineTo(Math.cos(a) * eb.r, Math.sin(a) * eb.r); ctx.stroke(); }
  } else if (eb.shape === "lava") {
    ctx.fillStyle = "#ea580c"; ctx.beginPath(); ctx.arc(0, 0, eb.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fef08a"; ctx.beginPath(); ctx.arc(0, 0, eb.r * 0.52, 0, Math.PI * 2); ctx.fill();
  } else if (eb.shape === "spine") {
    ctx.rotate(ang + Math.PI * 0.5);
    ctx.fillStyle = "#4ade80"; ctx.strokeStyle = "#bbf7d0"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(0, 0, eb.r * 0.52, eb.r * 1.35, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else {
    ctx.fillStyle = eb.color; ctx.beginPath(); ctx.arc(0, 0, eb.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff7ed"; ctx.beginPath(); ctx.arc(0, 0, eb.r * 0.48, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export const SHIELD_COLORS = { vineBuffer: "#4ade80", seaInsulator: "#38bdf8", runePurifier: "#f59e0b" };

export function initBattleSpeciesShield({ enemyType, loadout, modules, speciesShields, activeSpeciesShield, onConsumeShield, startShield, gadget }) {
  const spInfo = SPECIES_BOSSES.find((b) => b.type === enemyType) || SPECIES_BOSSES[2];
  const initRisk = evaluateLoadoutRisk(enemyType, loadout, modules, speciesShields);
  const wornMeta = activeSpeciesShield ? SPECIES_SHIELDS[activeSpeciesShield] : null;
  let banner = t("⚠ 第一波护航敌机接近中 · 拖动战机闪避弹幕");
  let bonusShield = 0, shieldCharges = 0, shieldReserve = Math.max(0, Number(speciesShields?.[initRisk.shieldMeta.id]) || 0);
  let debuff = null, rateM = 1, dmgM = 1, gadBlocked = false, slow = 0;
  let wornShieldColor = wornMeta ? SHIELD_COLORS[wornMeta.id] : null;

  const applyGearHazard = () => {
    if (enemyType === "magnetic") { debuff = "magDisable"; rateM = 0.72; bonusShield -= 18; }
    else if (enemyType === "gravity") { debuff = "cryoShatter"; dmgM = 0.65; if (gadget?.type === "cryo") gadBlocked = true; }
    else if (enemyType === "cryo") { debuff = "thermalFreeze"; rateM = 0.65; if (gadget?.type === "thermal") gadBlocked = true; }
    else if (enemyType === "thermal") debuff = "flameBurn";
    else if (enemyType === "bio") { debuff = "acidBurn"; slow = 2.0; }
  };

  if (wornMeta) {
    if (wornMeta.id === initRisk.shieldMeta.id) {
      bonusShield = 30;
      shieldCharges = 2;
      banner = "🛡️ " + t("已佩戴「{shield}」：+30护盾 · 免疫装备受克并挡下 2 次禁锢！", { shield: t(wornMeta.name) });
    } else {
      bonusShield = 25;
      shieldCharges = 1;
      if (initRisk.vulnerableSlots.length) applyGearHazard();
      banner = "🛡️ " + t("「{shield}」护罩已展开：+25护盾 · 可抵挡 1 次任意禁锢！", { shield: t(wornMeta.name) });
    }
  } else if (initRisk.vulnerableSlots.length) {
    if (shieldReserve > 0) {
      shieldReserve--;
      shieldCharges = 2;
      wornShieldColor = SHIELD_COLORS[initRisk.shieldMeta.id];
      onConsumeShield?.(initRisk.shieldMeta.id);
      banner = "🛡️ " + t("已激活「{shield}」：免疫装备受克并可挡下 2 次首领禁锢！", { shield: t(initRisk.shieldMeta.name) });
    } else {
      applyGearHazard();
      banner = "⚠️ " + t("警告：{trait}！部分装备威力受抑", { trait: t(spInfo.trait) });
    }
  } else if (shieldReserve > 0) {
    banner = "🛡️ " + t("「{shield} ×{n}」待命中 · 命中首领大招时自动抵挡！", { shield: t(initRisk.shieldMeta.name), n: shieldReserve });
  }
  return { spInfo, initRisk, banner, shieldAdj: Math.max(0, startShield + bonusShield), maxShieldBonus: Math.max(0, bonusShield), shieldCharges, shieldReserve, wornShieldColor, debuff, rateM, dmgM, gadBlocked, slow };
}

export function drawPlayerSnare(ctx, state, elapsed) {
  const { x, y } = state.player;
  if ((state.shieldCharges || 0) > 0 && state.wornShieldColor) {
    ctx.save();
    ctx.strokeStyle = state.wornShieldColor;
    ctx.globalAlpha = 0.45 + 0.2 * Math.sin(elapsed * 5);
    ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 5]);
    ctx.beginPath(); ctx.arc(x, y, 40, elapsed * 1.4, elapsed * 1.4 + Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]); ctx.restore();
  }
  if (state.shieldBlockFlash > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, state.shieldBlockFlash);
    ctx.strokeStyle = "#fde047";
    ctx.fillStyle = "rgba(74, 222, 128, 0.22)";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(x, y, 42 + (1.15 - state.shieldBlockFlash) * 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  const sn = state.snare;
  if (!sn) return;
  ctx.save();
  ctx.translate(x, y);
  if (sn.type === "bio") {
    ctx.strokeStyle = "#22c55e"; ctx.lineWidth = 3.2;
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.moveTo(-34, k * 14);
      ctx.bezierCurveTo(-12, k * 14 - 16, 12, k * 14 + 16, 34, k * 14);
      ctx.stroke();
      ctx.fillStyle = "#86efac";
      ctx.beginPath(); ctx.arc(Math.sin(elapsed * 8 + k) * 18, k * 12, 3.2, 0, Math.PI * 2); ctx.fill();
    }
  } else if (sn.type === "magnetic") {
    ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 3;
    ctx.setLineDash([7, 4]);
    ctx.beginPath(); ctx.arc(0, 0, 32, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = "#a855f7"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-28, -18); ctx.lineTo(28, 18); ctx.moveTo(28, -18); ctx.lineTo(-28, 18); ctx.stroke();
  } else if (sn.type === "gravity") {
    ctx.fillStyle = "rgba(120, 113, 108, 0.85)"; ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 2.4;
    [-22, 22].forEach((ox) => { ctx.beginPath(); ctx.ellipse(ox, 4, 11, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); });
  } else if (sn.type === "cryo") {
    ctx.fillStyle = "rgba(125, 211, 252, 0.46)"; ctx.strokeStyle = "#e0f2fe"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, -38); ctx.lineTo(28, -10); ctx.lineTo(22, 30); ctx.lineTo(-22, 30); ctx.lineTo(-28, -10); ctx.closePath();
    ctx.fill(); ctx.stroke();
  } else {
    ctx.strokeStyle = "#f97316"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 32 + Math.sin(elapsed * 14) * 3, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#fde047";
    for (let k = 0; k < 5; k++) {
      const a = elapsed * 5 + (k * Math.PI * 2) / 5;
      ctx.beginPath(); ctx.arc(Math.cos(a) * 31, Math.sin(a) * 31, 4, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

export function renderShieldSectionHtml(speciesShields = {}, selectedShieldId = null, tr = t, activeShieldId = null, canExplore = false) {
  const pills = Object.values(SPECIES_SHIELDS).map((s) => {
    const cnt = speciesShields?.[s.id] || 0;
    const isWorn = activeShieldId === s.id;
    const isSel = selectedShieldId === s.id;
    return `<div class="shield-pill-wrap${isWorn ? " is-worn" : ""}${isSel ? " is-selected" : ""}">` +
      `<button type="button" class="hangar-prep-chip shield-equip-btn${isWorn ? " is-active" : ""}" data-equip-shield="${s.id}">${s.emoji} ${tr(s.name)} ${isWorn ? "✓" + tr("已佩戴·卸下") : "×" + cnt}</button>` +
      `<button type="button" class="shield-bang-btn" data-shield-info="${s.id}" aria-label="${tr("获取说明")}">❗</button>` +
    `</div>`;
  }).join("");
  const sel = selectedShieldId ? SPECIES_SHIELDS[selectedShieldId] : null;
  const source = canExplore ? `<button type="button" class="locate-chip" data-go-shield="${sel?.zone}">🧭 ${tr("去{zone}获取", { zone: tr(sel?.zone || "") })}</button>` : `<small>🔒 ${tr("击败第 5 关首领后开放")} · ${tr("护盾不是必需品，可换装或走位应对。")}</small>`;
  const infoCard = sel ? `<div class="shield-info-card"><b>${sel.emoji} ${tr(sel.name)}（${tr("{zone}探险掉落", { zone: tr(sel.zone) })}）</b><p>${tr(sel.desc)}</p>${source}</div>` : "";
  return `<div class="ship-buff-row">${pills}</div>${infoCard}`;
}

export function togglePrepBuff(kind, ctx) {
  const j = ctx.getJourney?.();
  if (!j?.buffs) return null;
  const sfx = ctx.sfx || (() => {});
  if (kind === "fruit") {
    if (j.buffs.fruitPower) {
      j.buffs.fruitPower = false;
      j.garden.fruits = (j.garden.fruits || 0) + 1;
      sfx("click");
      return { key: "↩️ 已取消果实增益，果实 ×1 已退回背包。" };
    }
    if ((j.garden?.fruits || 0) <= 0) return null;
    j.garden.fruits--;
    j.buffs.fruitPower = true;
    sfx("victory");
    return { key: "✅ 已食用果实：下战火力 +4 · 开局护盾 +6！" };
  }
  if (kind === "shield") {
    if (j.buffs.glitchGuard) {
      j.buffs.glitchGuard = false;
      j.cards.shield = Math.min(5, (j.cards.shield || 0) + 1);
      sfx("click");
      return { key: "↩️ 已取消护盾卡，护盾卡 ×1 已退回。" };
    }
    if (!ctx.playTacticalCard?.("shield")) return null;
    return { key: "✅ 护盾卡已激活：下战开局 +15 护盾 · 围攻减伤 70%！" };
  }
  const overActive = (j.buffs.overchargeAtk || 0) >= 5 && !!j.buffs.firstStrikeCrit;
  if (kind === "overdrive") {
    if (overActive) {
      j.buffs.firstStrikeCrit = false;
      j.buffs.overchargeAtk = j.buffs.starOvercharge ? 4 : 0;
      j.cards.overdrive = Math.min(5, (j.cards.overdrive || 0) + 1);
      sfx("click");
      return { key: "↩️ 已取消过载卡，过载卡 ×1 已退回。" };
    }
    if (!ctx.playTacticalCard?.("overdrive")) return null;
    return { key: "✅ 过载卡已激活：下战火力 +5 且首击 1.5 倍暴击！" };
  }
  if (kind === "starOvercharge") {
    if (j.buffs.starOvercharge) {
      j.buffs.starOvercharge = false;
      ctx.addStars?.(4);
      j.buffs.overchargeAtk = j.buffs.firstStrikeCrit ? 5 : 0;
      sfx("click");
      return { key: "↩️ 已取消星币超频，4★ 已全额退还。" };
    }
    if (overActive || (ctx.getStars?.() || 0) < 4) return null;
    ctx.addStars?.(-4);
    j.buffs.starOvercharge = true;
    j.buffs.overchargeAtk = 4;
    sfx("assemble");
    return { key: "✅ 4★星币超频已开启：下战火力 +4！" };
  }
  if (kind === "repair") {
    if (!ctx.playTacticalCard?.("repair")) return null;
    return { key: j.islandIntegrity >= 100 ? "✅ 急修卡已转为补充 +3⚡ 体力！" : "✅ 急修卡生效：基地完好度 +20%！" };
  }
  return null;
}

export function renderPowerGuideHtml({ myPwr, bossPwr, boss, hull, engine, weapon, gadget, perks, buffs, slotLevels, elemMeta, tr = t }) {
  const wEm = elemMeta?.[weapon?.type || "pulse"] || { icon: "⚪", name: "脉冲", counters: null };
  const isCounter = wEm.id === boss?.weak || wEm.counters === boss?.type;
  const isWeak = elemMeta?.[boss?.type]?.counters === wEm.id;
  const sl = slotLevels || { 船体: 1, 引擎: 1, 武器: 1, 外挂: 1 };
  const slotSum = (sl.船体 || 1) + (sl.引擎 || 1) + (sl.武器 || 1) + (sl.外挂 || 1) - 4;
  return `<div class="hangar-power-guide">
    <div class="power-guide-head"><b>⚔️ ${tr("当前战力 {my} / 目标首领 {boss}", { my: myPwr, boss: bossPwr })}</b><span>${myPwr >= bossPwr ? "✅ " + tr("战力占优") : "⚠️ " + tr("建议先强化后再迎战")}</span></div>
    <div class="power-guide-list">
      <div class="power-guide-row"><span>⭐ ${tr("属性克制")}: ${wEm.icon} ${tr(wEm.name)} ${isCounter ? tr("(+50% 战力飙升!)") : isWeak ? tr("(-35% 被克制)") : tr("(未克制 · 推荐 {weak})", { weak: tr(elemMeta?.[boss?.weak]?.name || "克制属性") })}</span><button type="button" class="item-choice" data-power-go="weapon">${tr("换克制武器")}</button></div>
      <div class="power-guide-row"><span>⚡ ${tr("槽位强化 (已强化 +{n} 级)", { n: slotSum })}: ${tr("耐久+{hp} · 火力+{dmg} · 护盾+{sh}", { hp: perks?.bonusHp || 0, dmg: perks?.bonusDamage || 0, sh: perks?.bonusShield || 0 })}</span><button type="button" class="item-choice" data-power-go="slot">${tr("强化槽位")}</button></div>
      <div class="power-guide-row"><span>🏛️ ${tr("基地设施 & 家园等级")}: ${tr("永久加成生命/火力/护盾")}</span><button type="button" class="item-choice" data-power-go="base">${tr("升级基地")}</button></div>
      <div class="power-guide-row"><span>🧪 ${tr("战前果实与战术卡")}: ${(buffs?.fruitPower || buffs?.overchargeAtk || buffs?.glitchGuard) ? tr("已激活部分增益") : tr("尚未开启增益")}</span><button type="button" class="item-choice" data-power-go="prep">${tr("去补给")}</button></div>
    </div>
  </div>`;
}

window.BOSS_SPECIES = Object.freeze({ SPECIES_BOSSES, SPECIES_SHIELDS, SPECIES_SNARES, evaluateLoadoutRisk, renderShieldSectionHtml, togglePrepBuff, renderPowerGuideHtml });
