/* 全屏竖版街机太空射击战斗场景：护航编队 + 多阶段星舰首领 + 实弹弹道与手势拖控。 */
import {
  PLANET_SKY_THEMES, POWERUP_TYPES, SHOOTER_ELEMENTS, SHOOTER_COUNTERS,
  WEAPON_PROFILES, GADGET_PROFILES, STEAL_PICKUP_META, getElementMultiplier,
  fireWeaponVolley, spawnBossPattern, spawnTacticalEnemy, fireTempMashupAttack,
  updateTacticalSystems, drawTacticalSystems, drawBattleMisc, drawParticlesAndFloaters,
  drawSkyBackdrop, drawWarpPortals, pickSafeWarpPoint, fireBossStolenWeapon, drawBossStolenPods
} from "./shooter-weapons.js?v=cg-v58";
import {
  SPECIES_BOSSES,
  SPECIES_SHIELDS,
  SPECIES_SNARES,
  evaluateLoadoutRisk,
  initBattleSpeciesShield,
  spawnSpeciesBossAttack,
  updateSpeciesHazards,
  clearSpeciesHazardsByGadget,
  drawSpeciesHazards,
  drawShapedEnemyBullet,
  tapBreakSnare,
  shieldBreakSnare,
  drawPlayerSnare
} from "./boss-species.js?v=cg-v58";

const t = (...args) => (window.t ? window.t(...args) : args[0]);
const sfx = (name) => window.AUDIO_MANAGER?.play?.(name);

const WAVE_BOSSES = SPECIES_BOSSES;

function getBossForWave(wave = 1) {
  const w = Math.max(1, Math.floor(wave));
  const base = WAVE_BOSSES[(w - 1) % WAVE_BOSSES.length];
  const cycle = Math.floor((w - 1) / WAVE_BOSSES.length);
  return {
    ...base,
    wave: w,
    difficulty: "normal",
    difficultyLabel: "普通星舰",
    difficultyIcon: "🟢",
    rewardParts: 1,
    hp: base.hp + cycle * 22,
    shield: base.shield + cycle * 8,
    attack: base.attack + cycle * 4
  };
}

function getBossForPlanetFloor(planetId = 1, floor = 5) {
  const pid = Math.max(1, Math.floor(Number(planetId) || 1));
  const f = Math.max(5, Math.floor(Number(floor) || 5));
  const C = window.GAME_CATALOG;
  const tierKey = C?.getBossTierForFloor?.(f) || (f % 30 === 0 ? "extreme" : f % 15 === 0 ? "hard" : "normal");
  const tier = C?.BOSS_TIERS?.[tierKey] || {
    id: tierKey,
    icon: tierKey === "extreme" ? "🔴" : tierKey === "hard" ? "🟠" : "🟢",
    label: tierKey === "extreme" ? "超难旗舰" : tierKey === "hard" ? "困难母舰" : "普通星舰",
    hpMult: tierKey === "extreme" ? 1.95 : tierKey === "hard" ? 1.45 : 1.0,
    shieldMult: tierKey === "extreme" ? 1.85 : tierKey === "hard" ? 1.4 : 1.0,
    atkMult: tierKey === "extreme" ? 1.48 : tierKey === "hard" ? 1.25 : 1.0,
    rewardStars: tierKey === "extreme" ? 14 : tierKey === "hard" ? 9 : 5,
    rewardParts: tierKey === "extreme" ? 2 : 1
  };
  const stepIdx = Math.max(1, Math.ceil(f / 5));
  const archIdx = (pid + stepIdx - 2) % WAVE_BOSSES.length;
  const base = WAVE_BOSSES[archIdx];
  const planetScale = 1 + (pid - 1) * 0.32;
  const floorScale = 1 + Math.max(0, f - 5) * 0.055;
  const atkScale = (1 + (pid - 1) * 0.18) * (1 + Math.max(0, f - 5) * 0.025);
  const hp = Math.round(base.hp * planetScale * floorScale * tier.hpMult);
  const shield = Math.round(base.shield * planetScale * floorScale * tier.shieldMult);
  const attack = Math.round(base.attack * atkScale * tier.atkMult);
  const scale = Number((base.scale * (tierKey === "extreme" ? 1.18 : tierKey === "hard" ? 1.1 : 1.0)).toFixed(2));
  return {
    ...base,
    wave: stepIdx,
    planetId: pid,
    bossFloor: f,
    difficulty: tier.id,
    difficultyLabel: tier.label,
    difficultyIcon: tier.icon,
    hp,
    shield,
    attack,
    scale,
    rewardStars: tier.rewardStars + pid - 1,
    rewardParts: tier.rewardParts
  };
}

function loadShooterSprites() {
  const manifest = {
    player: "assets/shooter/player_ship.png?v=cg-v48",
    drone: "assets/shooter/enemy_drone.png?v=cg-v48",
    cruiser: "assets/shooter/enemy_cruiser.png?v=cg-v48",
    boss_bio: "assets/shooter/boss_bio.png?v=cg-v48",
    boss_magnetic: "assets/shooter/boss_magnetic.png?v=cg-v48",
    boss_gravity: "assets/shooter/boss_gravity.png?v=cg-v48",
    boss_thermal: "assets/shooter/boss_thermal.png?v=cg-v48",
    boss_cryo: "assets/shooter/boss_cryo.png?v=cg-v48",
    bg_1: "assets/shooter/space_bg_1.jpg?v=cg-v48",
    bg_2: "assets/shooter/space_bg_2.jpg?v=cg-v48",
    bg_3: "assets/shooter/space_bg_3.jpg?v=cg-v48",
    bg_4: "assets/shooter/space_bg_4.jpg?v=cg-v48"
  };
  const sprites = {};
  Object.entries(manifest).forEach(([key, src]) => {
    const img = new Image();
    img.src = src;
    sprites[key] = img;
  });
  return sprites;
}

function bossSpriteKey(type) {
  if (type === "bio") return "boss_bio";
  if (type === "magnetic") return "boss_magnetic";
  if (type === "thermal") return "boss_thermal";
  if (type === "cryo") return "boss_cryo";
  return "boss_gravity";
}

function mount({ container, modules, loadout, unlocked, battleNumber, buffs = null, enemyConfig = null, homePerks = null, shipDamaged = false, tempMashup = null, speciesShields = {}, onConsumeShield = null, onExit, onResult }) {
  window.ISLAND_MAP?.setPaused?.(true);
  window.AUDIO_MANAGER?.setBgmScene?.("battle");

  const enemy = enemyConfig || getBossForWave(1);
  const hull = modules.find((m) => m.id === loadout.船体) || modules.find((m) => m.slot === "船体");
  const engine = modules.find((m) => m.id === loadout.引擎) || modules.find((m) => m.slot === "引擎");
  let weapon = modules.find((m) => m.id === loadout.武器 && m.slot === "武器" && unlocked.includes(m.id)) || modules.find((m) => m.id === "weapon-basic");
  const gadget = loadout.外挂 ? modules.find((m) => m.id === loadout.外挂) : null;

  // Consume pre-battle buffs safely into real-time combat modifiers
  const bonusHp = homePerks?.bonusHp || 0;
  const bonusShield = homePerks?.bonusShield || 0;
  const overchargeAtk = buffs?.overchargeAtk || 0;
  if (buffs?.overchargeAtk) buffs.overchargeAtk = 0;
  if (buffs?.starOvercharge) buffs.starOvercharge = false;
  const hasFruitPower = !!buffs?.fruitPower;
  if (buffs?.fruitPower) buffs.fruitPower = false;
  const bonusDamage = (homePerks?.bonusDamage || 0) + overchargeAtk + (hasFruitPower ? 4 : 0);
  const bonusEnergy = homePerks?.bonusEnergy || 0;
  const challengeShield = buffs?.challengeShield || 0;
  if (buffs?.challengeShield) buffs.challengeShield = 0;
  const bossShieldBreak = buffs?.bossShieldBreak || 0;
  if (buffs?.bossShieldBreak) buffs.bossShieldBreak = 0;
  const firstCritReady = !!buffs?.firstStrikeCrit;
  if (buffs?.firstStrikeCrit) buffs.firstStrikeCrit = false;
  const glitchGuard = buffs?.glitchGuard ? 15 : 0;
  if (buffs?.glitchGuard) buffs.glitchGuard = false;
  const frostArmor = !!buffs?.frostArmor;
  if (buffs?.frostArmor) buffs.frostArmor = false;
  const flameShield = !!buffs?.flameShield;
  if (buffs?.flameShield) buffs.flameShield = false;

  const activeSpeciesShield = buffs?.activeSpeciesShield || null;
  if (buffs?.activeSpeciesShield) buffs.activeSpeciesShield = null;
  const HP_SCALE = 2.75;
  const SHIELD_SCALE = 2.3;
  const maxPlayerHp = Math.max(70, Math.round((hull.hp + bonusHp) * HP_SCALE * (shipDamaged ? 0.8 : 1)));
  const maxPlayerShield = Math.max(22, Math.round((8 + engine.speed + bonusShield + challengeShield + glitchGuard) * SHIELD_SCALE));
  const startShield = Math.min(
    maxPlayerShield,
    Math.round(maxPlayerShield * 0.52 + ((frostArmor ? 8 : 0) + (hasFruitPower ? 6 : 0) + challengeShield + glitchGuard) * SHIELD_SCALE * 0.5)
  );

  const lockedSet = new Set(enemy.lockedWeapons || []);
  if (lockedSet.has(weapon?.id)) {
    weapon = modules.find((m) => m.id === "weapon-basic");
  }
  const unlockedWeapons = [weapon].filter(Boolean);
  const ultProfile = GADGET_PROFILES[gadget?.id] || GADGET_PROFILES.default;
  const sprites = loadShooterSprites();
  const combatMode = enemy.combatMode || "boss";
  const isStarterFloor = (enemy.planetId || 1) === 1 && (enemy.bossFloor || 99) <= 2 && combatMode !== "boss";
  const isEarlyFloor = (enemy.planetId || 1) === 1 && (enemy.bossFloor || 99) <= 4 && combatMode !== "boss";
  const skyTheme = PLANET_SKY_THEMES[enemy.planetId || 1] || PLANET_SKY_THEMES[1];
  const shInit = initBattleSpeciesShield({ enemyType: enemy.type, loadout, modules, speciesShields, activeSpeciesShield, onConsumeShield, startShield, gadget });
  const { spInfo, initRisk } = shInit;
  const maxPlayerShieldEff = maxPlayerShield + shInit.maxShieldBonus;
  const isTouchUi = !!window.matchMedia?.("(pointer: coarse)")?.matches;
  const startBannerText = shInit.banner;
  const initShieldAdj = shInit.shieldAdj;
  const initShieldReserve = shInit.shieldReserve;
  const initShieldCharges = shInit.shieldCharges;
  const initDebuff = isStarterFloor ? null : shInit.debuff;
  const initRateM = isStarterFloor ? 1 : shInit.rateM;
  const initDmgM = isStarterFloor ? 1 : shInit.dmgM;
  const initGadBlocked = isStarterFloor ? false : shInit.gadBlocked;
  const initSlow = isStarterFloor ? 0 : shInit.slow;

  const hpFactor = combatMode === "elite" ? 14.0 : 23.5;
  const bossMaxHp = Math.max(460, Math.round(enemy.hp * hpFactor));
  const bossMaxShield = Math.max(0, Math.round(enemy.shield * (1 - bossShieldBreak) * (combatMode === "elite" ? 10.5 : 16.5)));

  container.innerHTML =
    '<div class="shooter-root">' +
      '<canvas class="shooter-canvas"></canvas>' +
      '<header class="shooter-hud-top">' +
        '<div class="shooter-boss-card">' +
          '<div class="shooter-boss-head">' +
            '<span class="shooter-tier-tag">' + (enemy.bossFloor ? t("第 {floor} 关", { floor: enemy.bossFloor }) : t("第 {wave} 波", { wave: enemy.wave || 1 })) + ' · #' + battleNumber + '</span>' +
            '<b id="shooter-target-name"></b>' +
            '<span class="shooter-pwr-chip" id="shooter-pwr-chip">🔥 Lv.1</span>' +
            '<span class="shooter-weak-pill" id="shooter-weak-pill"></span>' +
          '</div>' +
          '<div class="shooter-bars">' +
            '<div class="shooter-bar is-boss-hp"><i id="shooter-boss-hp-fill"></i><span id="shooter-boss-hp-text"></span></div>' +
            '<div class="shooter-bar is-boss-sh"><i id="shooter-boss-sh-fill"></i></div>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="shooter-retreat-btn" id="shooter-retreat">' + t("撤退") + '</button>' +
      '</header>' +
      '<div class="shooter-banner" id="shooter-banner"></div>' +
      (battleNumber <= 3 ? '<div class="shooter-ftue" id="shooter-ftue">' + (isTouchUi ? '👆 ' + t("拖动屏幕移动战机 · 自动射击 · 能量满点右下角放绝技") : '🖱️ ' + t("移动鼠标或 WASD 操控战机 · 自动射击 · 空格 [Space] 放绝技 · [1-4] 切武器")) + '</div>' : "") +
      '<div class="shooter-snare-alert" id="shooter-snare-alert" hidden>' +
        '<div class="snare-alert-title" id="snare-alert-title"></div><div class="snare-alert-sub" id="snare-alert-sub"></div>' +
        '<div class="snare-alert-actions"><button type="button" id="snare-tap-btn" class="snare-btn is-tap"></button><button type="button" id="snare-ult-btn" class="snare-btn is-ult" hidden></button><button type="button" id="snare-shield-btn" class="snare-btn is-shield" hidden></button></div>' +
      '</div>' +
      '<footer class="shooter-hud-bottom">' +
        '<div class="shooter-player-meters">' +
          '<div class="shooter-meter-chip"><span>❤️</span><div class="shooter-bar is-hp"><i id="shooter-p-hp"></i><b id="shooter-p-hp-val"></b></div></div>' +
          '<div class="shooter-meter-chip"><span>🛡️</span><div class="shooter-bar is-sh"><i id="shooter-p-sh"></i><b id="shooter-p-sh-val"></b></div></div>' +
          '<div class="shooter-meter-chip"><span>⚡</span><div class="shooter-bar is-en"><i id="shooter-p-en"></i><b id="shooter-p-en-val"></b></div></div>' +
        '</div>' +
        '<div class="shooter-controls-row">' +
          '<div class="shooter-weapons-strip" id="shooter-weapons"></div>' +
          '<button type="button" class="shooter-ult-btn" id="shooter-ult">' +
            '<span class="shooter-ult-icon">' + (gadget ? (window.SHIP_VISUALS?.renderModuleIcon ? window.SHIP_VISUALS.renderModuleIcon(gadget, "sm") : gadget.emoji) : "💥") + '</span>' +
            '<b id="shooter-ult-label">' + t(gadget ? gadget.name : "全弹超载") + '</b>' +
            '<small id="shooter-ult-cost"></small>' +
          '</button>' +
        '</div>' +
      '</footer>' +
      '<div class="shooter-result-modal" id="shooter-result" hidden>' +
        '<div class="shooter-result-card">' +
          '<div class="shooter-result-icon" id="shooter-res-icon">🏆</div>' +
          '<h3 id="shooter-res-title"></h3>' +
          '<p id="shooter-res-detail"></p>' +
          '<div class="shooter-res-stats" id="shooter-res-stats"></div>' +
          '<button type="button" class="primary-button" id="shooter-finish"></button>' +
        '</div>' +
      '</div>' +
    '</div>';

  const root = container.querySelector(".shooter-root");
  const canvas = container.querySelector(".shooter-canvas");
  const ctx = canvas.getContext("2d");

  let viewW = 390;
  let viewH = 844;
  let active = true;
  let ended = false;
  let resultSent = false;
  let tutorialPaused = false;
  let lessons = null;
  let rafId = 0;

  // Game simulation state
  const state = {
    elapsed: 0,
    phase: 1, // 1: escort wave 1, 2: escort wave 2, 3: boss battle
    waveTimer: 0,
    phaseBannerLeft: 2.6,
    phaseBannerText: startBannerText,
    kills: 0,
    orbsCollected: 0,
    powerLevel: 1,
    wingmen: 0,
    wingmanLeft: 0,
    volleyCounter: 0,
    shakeLeft: 0,
    shakeAmp: 0,
    fireCooldown: 0.08,
    bonusDamage,
    firstCritReady,
    hasFlameBuff: flameShield,
    overdriveLeft: 0,
    chillAllLeft: frostArmor ? 2.0 : 0,
    playerSlowLeft: initSlow,
    speciesDebuff: initDebuff,
    weaponRateMult: initRateM,
    weaponDmgMult: initDmgM,
    gadgetBlocked: initGadBlocked,
    gadgetFreeCharge: false,
    tempMashup, tempMashupCd: 2.2, enemyMines: [], enemyBoomerangs: [], playerWall: null, playerMines: [], playerBoomerangs: [],
    hazardPools: [], electricTethers: [], gravityRings: [], icicleLocks: [], lavaDrops: [], magPullLeft: 0,
    shieldReserve: initShieldReserve, shieldCharges: initShieldCharges, wornShieldColor: shInit.wornShieldColor, shieldBlockFlash: 0, snare: null, snareCd: 0,
    player: {
      x: 195,
      y: 640,
      hp: maxPlayerHp,
      maxHp: maxPlayerHp,
      shield: initShieldAdj,
      maxShield: maxPlayerShieldEff,
      energy: enemy.isIntroMicro ? 72 : Math.min(45, 25 + Math.round(bonusEnergy * 0.4)),
      invulnLeft: 0.55,
      hitFlash: 0,
      speed: 280 + engine.speed * 22
    },
    boss: null,
    enemies: [],
    asteroids: [],
    playerBullets: [],
    enemyBullets: [],
    telegraphs: [],
    warpPortals: [],
    pickups: [],
    particles: [],
    floaters: []
  };

  // Starfield + cosmic clouds (4-layer parallax)
  const starsFar = Array.from({ length: 75 }, () => ({ x: Math.random(), y: Math.random(), r: 0.8 + Math.random() * 1.1, spd: 26 + Math.random() * 24, a: 0.35 + Math.random() * 0.55 }));
  const starsFast = Array.from({ length: 34 }, () => ({ x: Math.random(), y: Math.random(), len: 8 + Math.random() * 14, spd: 130 + Math.random() * 110, a: 0.18 + Math.random() * 0.35 }));
  const nebulaClouds = [
    { x: 0.25, y: 0.18, rx: 0.45, spd: 12, col: (SHOOTER_ELEMENTS[enemy.type] || SHOOTER_ELEMENTS.gravity).color },
    { x: 0.78, y: 0.48, rx: 0.42, spd: 16, col: "#38bdf8" },
    { x: 0.36, y: 0.82, rx: 0.48, spd: 10, col: "#818cf8" }
  ];

  function resize() {
    const rect = root.getBoundingClientRect();
    viewW = Math.max(300, rect.width || window.innerWidth || 390);
    viewH = Math.max(480, rect.height || window.innerHeight || 844);
    const dpr = Math.min(window.devicePixelRatio || 1, viewW > 900 ? 1.25 : 1.5);
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (state.elapsed < 0.05) {
      state.player.x = viewW * 0.5;
      state.player.y = viewH - 185;
    } else {
      state.player.x = Math.max(28, Math.min(viewW - 28, state.player.x));
      state.player.y = Math.max(104, Math.min(viewH - 140, state.player.y));
    }
  }
  const ro = new ResizeObserver(resize);
  ro.observe(root);
  resize();

  function beginWarp(ent, isBoss = false) {
    const dest = pickSafeWarpPoint(viewW, viewH, state.player.x, state.player.y, Math.max(54, ent.radius + 16), 112, isBoss ? 0.56 : 0.62, 125);
    const dur = isBoss ? 0.68 : 0.65;
    state.warpPortals.push({ kind: "out", x: ent.x, y: ent.y, radius: ent.radius * 1.15, age: 0, duration: 0.42, color: "#c084fc" });
    state.warpPortals.push({ kind: "in", x: dest.x, y: dest.y, radius: ent.radius * 1.25, age: 0, duration: dur, color: "#38bdf8" });
    ent.blinkState = "warping";
    ent.blinkTimer = dur;
    ent.blinkDest = dest;
    sfx("shield");
  }

  function spawnEscortWave(waveNum) {
    state.enemies.length = 0;
    const margin = 46;
    const span = viewW - margin * 2;
    let wScale = 1 + ((enemy.planetId || 1) - 1) * 0.26 + ((enemy.wave || 1) - 1) * 0.22;
    if (isStarterFloor) wScale *= 0.48;
    else if (isEarlyFloor) wScale *= 0.72;
    if (waveNum === 1 && enemy.isIntroMicro) {
      for (let i = 0; i < 4; i++) { const hx = margin + (span * (i + 0.5)) / 4; state.enemies.push({ kind: "drone", sprite: "drone", hp: 42, maxHp: 42, shield: 0, x: hx, y: -40 - i * 16, homeX: hx, homeY: 138 + (i % 2) * 32, flankVx: 0, radius: 22, type: enemy.type, shootCd: 1.9 + i * 0.5, phase: i * 1.4, hitFlash: 0, blinkState: "idle" }); }
    } else if (waveNum === 1) {
      for (let i = 0; i < 3; i++) {
        const homeX = margin + (span * (i + 0.5)) / 3;
        const isSwarm = i === 1 && !isStarterFloor;
        state.enemies.push({
          kind: isSwarm ? "swarmer" : "drone",
          sprite: "drone",
          hp: Math.round((isSwarm ? 125 : 145) * wScale),
          maxHp: Math.round((isSwarm ? 125 : 145) * wScale),
          shield: 0,
          x: isSwarm ? -24 : homeX,
          y: isSwarm ? 110 : -45 - Math.abs(i - 1) * 28,
          homeX,
          homeY: 132 + (i % 2) * 38,
          flankVx: isSwarm ? 142 : 0,
          radius: 22,
          type: enemy.type,
          shootCd: isStarterFloor ? 1.45 + i * 0.45 : 0.8 + i * 0.25,
          phase: i * 1.4,
          hitFlash: 0,
          blinkState: "idle"
        });
      }
      if (!isStarterFloor) {
        spawnTacticalEnemy(state, "shielder", viewW * 0.5, 224, wScale, enemy.type, enemy.attack);
        if (!isEarlyFloor) spawnTacticalEnemy(state, "boomer", viewW * 0.78, 152, wScale, enemy.type, enemy.attack);
      }
      if (combatMode === "elite" || combatMode === "boss") {
        spawnAsteroidWave(2);
      }
    } else if (isStarterFloor) {
      [0.34, 0.66].forEach((xf, i) => {
        state.enemies.push({ kind: "drone", sprite: "drone", hp: Math.round(130 * wScale), maxHp: Math.round(130 * wScale), shield: 0, x: viewW * xf, y: -48 - i * 18, homeX: viewW * xf, homeY: 128, radius: 22, type: enemy.type, shootCd: 1.35 + i * 0.4, phase: i * 1.6, hitFlash: 0, blinkState: "idle" });
      });
      state.enemies.push({ kind: "cruiser", sprite: "cruiser", hp: Math.round(150 * wScale), maxHp: Math.round(150 * wScale), shield: Math.round(25 * wScale), x: viewW * 0.5, y: -85, homeX: viewW * 0.5, homeY: 196, radius: 29, type: enemy.type, shootCd: 1.5, blinkState: "idle", phase: 0, hitFlash: 0 });
    } else {
      // Wave 2 introduces Shielder + Mine Bomber + Homing Boomerang Sniper + Flanking Swarmers
      spawnTacticalEnemy(state, "shielder", viewW * 0.5, 224, wScale, enemy.type, enemy.attack);
      spawnTacticalEnemy(state, "bomber", viewW * 0.22, 146, wScale, enemy.type, enemy.attack);
      if (!isEarlyFloor || (enemy.bossFloor || 99) >= 4) spawnTacticalEnemy(state, "boomer", viewW * 0.78, 146, wScale, enemy.type, enemy.attack);
      // Wave 2 introduces Warp-Blink Snipers + Flanking Swarmers + Shielded Cruisers
      [0.18, 0.82].forEach((xf, i) => {
        state.enemies.push({
          kind: "sniper",
          sprite: "drone",
          hp: Math.round(180 * wScale),
          maxHp: Math.round(180 * wScale),
          shield: 0,
          x: viewW * xf,
          y: -55 - i * 18,
          homeX: viewW * xf,
          homeY: 130,
          radius: 23,
          type: enemy.type,
          shootCd: 1.15 + i * 0.6,
          blinkCd: 3.6 + i * 1.3,
          blinkState: "idle",
          phase: i * 2.1,
          hitFlash: 0
        });
      });
      [0, 1].forEach((idx) => {
        const fromLeft = idx === 0;
        state.enemies.push({
          kind: "swarmer",
          sprite: "drone",
          hp: Math.round(140 * wScale),
          maxHp: Math.round(140 * wScale),
          shield: 0,
          x: fromLeft ? -24 : viewW + 24,
          y: 96 + idx * 44,
          homeX: viewW * (fromLeft ? 0.35 : 0.65),
          homeY: 158,
          flankVx: fromLeft ? 148 : -148,
          radius: 21,
          type: enemy.type,
          shootCd: 0.85 + idx * 0.4,
          phase: idx * 1.9,
          hitFlash: 0,
          blinkState: "idle"
        });
      });
      const crSpots = combatMode === "skirmish" ? [0.5] : [0.33, 0.67];
      crSpots.forEach((xf, i) => {
        state.enemies.push({
          kind: "cruiser",
          sprite: "cruiser",
          hp: Math.round(350 * wScale),
          maxHp: Math.round(350 * wScale),
          shield: Math.round(75 * wScale),
          x: viewW * xf,
          y: -90,
          homeX: viewW * xf,
          homeY: 205,
          radius: 30,
          type: enemy.type,
          shootCd: 1.0 + i * 0.35,
          blinkCd: 4.4 + i * 1.2,
          blinkState: "idle",
          phase: i * Math.PI,
          hitFlash: 0
        });
      });
      spawnAsteroidWave(combatMode === "skirmish" ? 1 : 3);
    }
  }

  function spawnAsteroidWave(count = 2) {
    for (let i = 0; i < count; i++) {
      state.asteroids.push({
        x: 42 + ((i + 0.5) / count) * (viewW - 84) + (Math.random() - 0.5) * 32,
        y: -40 - i * 55,
        vy: 58 + Math.random() * 28,
        vx: (Math.random() - 0.5) * 26,
        radius: 20 + (i % 2) * 5,
        hp: Math.round(45 + (enemy.planetId || 1) * 14),
        maxHp: Math.round(45 + (enemy.planetId || 1) * 14),
        rot: Math.random() * Math.PI * 2,
        rotSpd: (Math.random() - 0.5) * 1.8,
        type: "gravity",
        hitFlash: 0
      });
    }
  }

  function spawnBoss() {
    state.phase = 3;
    const isMini = combatMode === "elite";
    const boss = {
      name: enemy.name,
      wave: enemy.wave || 1,
      difficulty: enemy.difficulty || "normal",
      type: enemy.type,
      sprite: isMini ? "cruiser" : bossSpriteKey(enemy.type),
      x: viewW * 0.5,
      y: -110,
      targetY: isMini ? 162 : 168,
      anchorX: viewW * 0.5,
      anchorY: isMini ? 162 : 168,
      radius: isMini ? 42 : Math.round(54 * Math.min(1.22, enemy.scale || 1)),
      hp: bossMaxHp,
      maxHp: bossMaxHp,
      shield: bossMaxShield,
      maxShield: bossMaxShield,
      bulletDamage: Math.min(30, Math.max(14, Math.round(10 + enemy.attack * (isMini ? 0.65 : 0.72)))),
      bulletColor: enemy.domeColor || "#f43f5e",
      patternCd: isMini ? 1.0 : 1.12,
      patternIdx: 0,
      stolenWeapons: [...(enemy.stolenWeapons || [])],
      stolenCd: 2.5,
      stolenIdx: 0,
      blinkCd: 5.2,
      blinkState: "idle",
      phaseInvuln: 0,
      enraged: false,
      hitFlash: 0
    };
    state.boss = boss;
    state.phaseBannerText = boss.stolenWeapons.length
      ? "⚠️ " + t(enemy.name) + " · " + t("敌舰已挂载你被缴获的武装！击败夺回！")
      : "⚠️ " + t("迎战：{boss}", { boss: t(enemy.name) });
    state.phaseBannerLeft = 2.6;
    triggerShake(0.32, 6);
    sfx("click");
  }

  spawnEscortWave(1);

  function triggerShake(dur, amp) {
    state.shakeLeft = Math.max(state.shakeLeft, dur);
    state.shakeAmp = Math.max(state.shakeAmp, amp);
  }

  function addExplosion(x, y, col = "#fb923c", count = 16, shock = true) {
    if (state.particles.length > 120) state.particles.splice(0, state.particles.length - 96);
    if (shock) state.particles.push({ kind: "ring", x, y, r: 8, maxR: 54, col, age: 0, life: 0.36 });
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, sp = 55 + Math.random() * 195;
      state.particles.push({ kind: "spark", x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 2 + Math.random() * 3.5, col, age: 0, life: 0.3 + Math.random() * 0.32 });
    }
  }

  function addFloater(x, y, text, color = "#fde047") {
    if (state.floaters.length > 24) state.floaters.shift();
    state.floaters.push({ x: x + (Math.random() - 0.5) * 26, y, vx: (Math.random() - 0.5) * 22, text, color, age: 0, life: 0.72 });
  }

  function spawnPowerUp(x, y, forcedKind = null) {
    const pool = state.powerLevel < 2
      ? (state.wingmen < 1 ? ["power", "wingman", "shield", "overdrive"] : ["power", "shield", "overdrive"])
      : (state.wingmen < 1 ? ["wingman", "shield", "overdrive"] : ["shield", "overdrive"]);
    const kind = forcedKind || pool[Math.floor(Math.random() * pool.length)];
    state.pickups.push({
      kind,
      isPowerUp: true,
      x,
      y,
      vx: (Math.random() - 0.5) * 42,
      vy: -65,
      age: 0
    });
  }

  function dropOrbs(x, y, count = 3) {
    for (let i = 0; i < count; i++) {
      const isEnergy = i % 2 === 1;
      state.pickups.push({
        kind: isEnergy ? "energy" : "star",
        x: x + (Math.random() - 0.5) * 26,
        y: y + (Math.random() - 0.5) * 18,
        vx: (Math.random() - 0.5) * 75,
        vy: -55 + Math.random() * 35,
        age: 0
      });
    }
  }

  function damageTarget(target, rawDmg, elemType, isBoss = false) {
    if (target.phaseInvuln > 0) return;
    const mult = getElementMultiplier(elemType, target.type);
    const dmg = Math.max(2, Math.round(rawDmg * mult));
    let rem = dmg;
    target.hitFlash = 0.09;
    if (target.shield > 0) {
      const shieldMult = mult > 1.2 ? 1.55 : 1;
      const shHit = Math.min(target.shield, Math.round(rem * shieldMult));
      target.shield = Math.max(0, target.shield - shHit);
      rem = Math.max(0, rem - Math.round(shHit / shieldMult));
    }
    if (rem > 0) target.hp = Math.max(0, target.hp - rem);
    if (Math.random() < (isBoss ? 0.45 : 0.75)) {
      const label = mult > 1.2 ? "🔥 " + dmg : mult < 0.8 ? dmg : "-" + dmg;
      const col = mult > 1.2 ? "#4ade80" : mult < 0.8 ? "#94a3b8" : "#fde047";
      addFloater(target.x + (Math.random() - 0.5) * 28, target.y - 12, label, col);
    }
  }

  function hitPlayer(rawDmg) {
    const p = state.player;
    if (p.invulnLeft > 0 || ended) return;
    p.invulnLeft = 0.42;
    p.hitFlash = 0.2;
    triggerShake(0.22, 5.5);
    sfx("fault");
    let dmg = Math.max(6, Math.round(rawDmg));
    if (p.shield > 0) {
      const absorb = Math.min(p.shield, dmg);
      p.shield -= absorb;
      dmg -= absorb;
    }
    if (dmg > 0) p.hp = Math.max(0, p.hp - dmg);
    addExplosion(p.x, p.y, "#f43f5e", 10, false);
    addFloater(p.x, p.y - 24, "-" + Math.round(rawDmg), "#fda4af");
    if (p.hp <= 0) finishCombat(false);
  }

  function triggerUltimate() {
    if (ended || tutorialPaused || lessons?.paused) return;
    const canFreeGadget = state.gadgetFreeCharge && gadget;
    if (!canFreeGadget && state.player.energy < 100) return;
    if (canFreeGadget) {
      state.gadgetFreeCharge = false;
    } else {
      state.player.energy = 0;
    }
    sfx("victory");
    triggerShake(0.4, 8);
    state.enemyBullets.length = 0;
    state.telegraphs.length = 0;
    state.chillAllLeft = Math.max(state.chillAllLeft, ultProfile.freezeSec);
    state.overdriveLeft = Math.max(state.overdriveLeft, ultProfile.overdriveSec);
    state.player.shield = Math.min(state.player.maxShield, state.player.shield + ultProfile.shieldGain);
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + Math.round(state.player.maxHp * ultProfile.healRatio));
    state.phaseBannerText = state.gadgetBlocked ? ("⚠️ " + t("外挂管路受克震裂，威力减半！")) : t(ultProfile.banner);
    state.phaseBannerLeft = 2.4;
    addExplosion(state.player.x, state.player.y, ultProfile.color, 26, true);

    const ultType = ultProfile.type || weapon.type;
    const effScale = state.gadgetBlocked ? 0.52 : 1;
    const blast = Math.max(45, Math.round((weapon.damage + state.bonusDamage) * 5.2 * effScale));
    state.enemies.forEach((foe) => {
      if (ultProfile.skill === "hotMic" && foe.wallHp) foe.wallHp = 0;
      damageTarget(foe, blast * (ultProfile.skill === "hotMic" ? 1.3 : 1), ultType, false);
      addExplosion(foe.x, foe.y, ultProfile.color, 10, false);
    });
    if (ultProfile.skill === "disco") {
      for (let i = 0; i < 8; i++) {
        const a = -Math.PI * 0.85 + (i / 7) * Math.PI * 0.7;
        state.playerBullets.push({
          x: state.player.x, y: state.player.y - 20, vx: Math.cos(a) * 560, vy: Math.sin(a) * 560, r: 8,
          damage: Math.round(blast * 0.42), type: "magnetic", color: "#f472b6", shape: "disco", bouncesLeft: 3, age: 0, maxAge: 2.2
        });
      }
    }
    if (state.boss) {
      damageTarget(state.boss, Math.max(blast, Math.round(state.boss.maxHp * ultProfile.blastRatio * effScale)), ultType, true);
      addExplosion(state.boss.x, state.boss.y, ultProfile.color, 22, true);
    }
    if (!state.gadgetBlocked) clearSpeciesHazardsByGadget(ultProfile.skill, enemy.type, state, { addFloater, addExplosion });
    renderHudDynamic();
  }

  function finishCombat(won) {
    if (ended) return;
    ended = true;
    const payload = { won, wave: enemy.wave || 1, rounds: Math.max(1, Math.round(state.elapsed)) };
    if (won) {
      sfx("victory");
      if (state.boss) addExplosion(state.boss.x, state.boss.y, "#fde047", 36, true);
    }
    if (!resultSent) {
      resultSent = true;
      onResult?.(payload);
    }
    const modal = container.querySelector("#shooter-result");
    container.querySelector("#shooter-res-icon").textContent = won ? "🏆" : "🛠️";
    container.querySelector("#shooter-res-title").textContent =
      payload.rewardHeadline || t(won ? "🏆 战斗胜利 · 击退第 {wave} 波外星舰！" : "飞船受损 · 本次没有战利品", { wave: enemy.wave || 1 });
    container.querySelector("#shooter-res-detail").textContent =
      payload.rewardDetail || t(won ? "战利品已带回基地，准备继续星球拓荒！" : "浮岛护盾受冲击并争取到 3 步重整时间，可回基地工坊打造克制武器后再战。");
    container.querySelector("#shooter-res-stats").innerHTML =
      '<span>⏱️ ' + state.elapsed.toFixed(1) + 's</span>' +
      '<span>👾 ' + state.kills + '</span>' +
      '<span>✨ ' + state.orbsCollected + '</span>';
    container.querySelector("#shooter-finish").textContent = t(won ? "返回星球地图" : "返回停机坪整备");
    modal.hidden = false;
  }

  // Input handlers: 1-finger relative touch/mouse drag + keyboard
  let activePointerId = null, lastPtrX = 0, lastPtrY = 0, ptrDownX = 0, ptrDownY = 0, mouseGoal = null, mouseDist = 0, lastMousePt = null;
  const keysDown = new Set(), ftueEl = container.querySelector("#shooter-ftue");
  lessons = window.PLAY_EXPERIENCE.battleLessons({ container, canvas, state, enemy, onPause: () => { keysDown.clear(); mouseGoal = null; activePointerId = null; }, onResume: () => { prevMs = performance.now(); } });

  function onPointerDown(e) {
    if (ended || tutorialPaused || lessons.paused || e.target.closest("button") || e.pointerType === "mouse") return;
    activePointerId = e.pointerId; lastPtrX = e.clientX; lastPtrY = e.clientY; ptrDownX = e.clientX; ptrDownY = e.clientY;
    canvas.setPointerCapture?.(e.pointerId);
  }
  function onPointerMove(e) {
    if (ended || tutorialPaused || lessons.paused) return;
    if (e.pointerType === "mouse") {
      const rect = canvas.getBoundingClientRect();
      mouseGoal = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      if (lastMousePt) mouseDist += Math.hypot(e.clientX - lastMousePt.x, e.clientY - lastMousePt.y);
      lastMousePt = { x: e.clientX, y: e.clientY };
      if (ftueEl && !ftueEl.hidden && mouseDist > 24) ftueEl.hidden = true;
      return;
    }
    if (e.pointerId !== activePointerId) return;
    const sm = state.snare ? 0.34 : state.playerSlowLeft > 0 ? 0.68 : 1;
    const dx = (e.clientX - lastPtrX) * 1.12 * sm, dy = (e.clientY - lastPtrY) * 1.12 * sm;
    lastPtrX = e.clientX; lastPtrY = e.clientY;
    if (ftueEl && !ftueEl.hidden && Math.hypot(e.clientX - ptrDownX, e.clientY - ptrDownY) > 12) ftueEl.hidden = true;
    state.player.x = Math.max(26, Math.min(viewW - 26, state.player.x + dx));
    state.player.y = Math.max(106, Math.min(viewH - 138, state.player.y + dy));
  }
  function onPointerUp(e) { if (e.pointerId === activePointerId) activePointerId = null; }
  function onPointerLeave() { mouseGoal = null; }
  function onKeyDown(e) {
    if (!active || ended || tutorialPaused || lessons.paused) return;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(e.key)) e.preventDefault();
    keysDown.add(e.key.toLowerCase());
    if (e.key === " " || e.key.toLowerCase() === "e") triggerUltimate();
    const num = Number(e.key);
    if (num >= 1 && num <= unlockedWeapons.length) selectWeapon(unlockedWeapons[num - 1].id);
  }
  function onKeyUp(e) { keysDown.delete(e.key.toLowerCase()); }

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);
  canvas.addEventListener("pointerleave", onPointerLeave);
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  function selectWeapon(weaponId) {
    if (lockedSet.has(weaponId)) { sfx("error"); return; }
    const nextW = unlockedWeapons.find((w) => w.id === weaponId);
    if (!nextW || nextW.id === weapon.id) return;
    weapon = nextW;
    sfx("click");
    renderWeaponButtons();
  }

  function renderWeaponButtons() {
    const strip = container.querySelector("#shooter-weapons");
    if (!strip) return;
    strip.innerHTML = unlockedWeapons.map((w) => {
      const isLocked = lockedSet.has(w.id);
      const mult = getElementMultiplier(w.type, enemy.type);
      const badge = isLocked ? '<em class="is-weak">🔒' + t("被缴") + '</em>'
        : mult > 1.2 ? '<em class="is-super">+50%</em>' : mult < 0.8 ? '<em class="is-weak">-35%</em>' : "";
      return (
        '<button type="button" class="shooter-wpn-btn' + (w.id === weapon.id ? " is-active" : "") + (isLocked ? " is-locked-stolen" : "") + '" data-wpn="' + w.id + '"' + (isLocked ? " disabled" : "") + '>' +
          '<span>' + (window.SHIP_VISUALS?.renderModuleIcon ? window.SHIP_VISUALS.renderModuleIcon(w, "sm") : w.emoji) + '</span>' +
          '<small>' + t(w.name) + '</small>' +
          badge +
        '</button>'
      );
    }).join("");
    strip.querySelectorAll("[data-wpn]").forEach((btn) => {
      btn.onclick = () => selectWeapon(btn.dataset.wpn);
    });
  }

  function renderHudStatic() {
    const weakEl = SHOOTER_ELEMENTS[enemy.weak] || SHOOTER_ELEMENTS.bio;
    container.querySelector("#shooter-target-name").textContent = t(enemy.name);
    container.querySelector("#shooter-weak-pill").textContent = t("弱点：{weak}", { weak: weakEl.icon + t(weakEl.name) });
    container.querySelector("#shooter-retreat").textContent = t("撤退");
    container.querySelector("#shooter-ult-label").textContent = t(gadget ? gadget.name : "全弹超载");
    renderWeaponButtons();
  }

  function renderHudDynamic() {
    const boss = state.boss;
    const hpEl = container.querySelector("#shooter-boss-hp-fill");
    const shEl = container.querySelector("#shooter-boss-sh-fill");
    const hpTxt = container.querySelector("#shooter-boss-hp-text");
    if (boss) {
      hpEl.style.width = `${Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100)).toFixed(1)}%`;
      shEl.style.width = `${boss.maxShield > 0 ? Math.max(0, Math.min(100, (boss.shield / boss.maxShield) * 100)).toFixed(1) : 0}%`;
      hpTxt.textContent = `${boss.hp} / ${boss.maxHp}`;
    } else {
      const aliveHp = state.enemies.reduce((s, e) => s + e.hp, 0);
      const totalHp = Math.max(1, state.enemies.reduce((s, e) => s + e.maxHp, 0));
      hpEl.style.width = `${Math.max(0, Math.min(100, (aliveHp / totalHp) * 100)).toFixed(1)}%`;
      shEl.style.width = "0%";
      hpTxt.textContent = t("护航编队 {n}/2", { n: state.phase });
    }

    const pwrEl = container.querySelector("#shooter-pwr-chip");
    if (pwrEl) {
      pwrEl.textContent = `🔥 Lv.${state.powerLevel}` + (state.wingmen > 0 ? ` · 🤖${Math.ceil(state.wingmanLeft)}s` : "");
    }
    const p = state.player;
    container.querySelector("#shooter-p-hp").style.width = `${Math.max(0, (p.hp / p.maxHp) * 100).toFixed(1)}%`;
    container.querySelector("#shooter-p-hp-val").textContent = `${Math.ceil(p.hp)}`;
    container.querySelector("#shooter-p-sh").style.width = `${Math.max(0, (p.shield / p.maxShield) * 100).toFixed(1)}%`;
    container.querySelector("#shooter-p-sh-val").textContent = `${Math.ceil(p.shield)}`;
    container.querySelector("#shooter-p-en").style.width = `${Math.max(0, Math.min(100, p.energy)).toFixed(0)}%`;
    container.querySelector("#shooter-p-en-val").textContent = `${Math.floor(p.energy)}%`;

    const ultBtn = container.querySelector("#shooter-ult");
    const ready = (state.gadgetFreeCharge && gadget) || p.energy >= 100;
    ultBtn.disabled = !ready;
    ultBtn.classList.toggle("is-ready", !!ready);
    container.querySelector("#shooter-ult-cost").textContent =
      (state.gadgetFreeCharge && gadget) ? t(isTouchUi ? "免费绝技就绪" : "免费就绪 [Space]") : p.energy >= 100 ? t(isTouchUi ? "点击释放！" : "空格[Space]释放") : `${Math.floor(p.energy)}/100 ⚡`;

    const bannerEl = container.querySelector("#shooter-banner");
    if (state.phaseBannerLeft > 0) {
      bannerEl.textContent = state.phaseBannerText;
      bannerEl.classList.add("is-visible");
    } else {
      bannerEl.classList.remove("is-visible");
    }
    const snBox = container.querySelector("#shooter-snare-alert");
    if (snBox) {
      const sn = state.snare;
      snBox.hidden = !sn;
      if (sn) {
        const snMeta = SPECIES_SNARES[sn.type] || SPECIES_SNARES.bio;
        container.querySelector("#snare-alert-title").textContent = "⚠️ " + t(snMeta.title);
        container.querySelector("#snare-alert-sub").textContent = t("移速大幅下降 · 点击按钮挣脱 ({hp}/{max})", { hp: sn.hp, max: sn.maxHp });
        container.querySelector("#snare-tap-btn").textContent = `👋 ${t(snMeta.breakVerb)} (${sn.maxHp - sn.hp}/${sn.maxHp})`;
        const ultSnBtn = container.querySelector("#snare-ult-btn");
        ultSnBtn.hidden = !ready;
        ultSnBtn.textContent = `⚡ ${t("外挂绝技秒解")}`;
        const shSnBtn = container.querySelector("#snare-shield-btn");
        shSnBtn.hidden = (state.shieldReserve || 0) <= 0;
        shSnBtn.textContent = `🛡️ ${t("启用「{shield}」秒解", { shield: t(initRisk.shieldMeta.name) })}`;
      }
    }
  }

  function updateSim(dt) {
    state.elapsed += dt;
    state.waveTimer += dt;
    if (ftueEl && !ftueEl.hidden && state.elapsed >= 4.5) ftueEl.hidden = true;
    if (state.phaseBannerLeft > 0) state.phaseBannerLeft = Math.max(0, state.phaseBannerLeft - dt);
    if (state.shakeLeft > 0) state.shakeLeft = Math.max(0, state.shakeLeft - dt);
    if (state.overdriveLeft > 0) state.overdriveLeft = Math.max(0, state.overdriveLeft - dt);
    if (state.chillAllLeft > 0) state.chillAllLeft = Math.max(0, state.chillAllLeft - dt);
    if (state.playerSlowLeft > 0) state.playerSlowLeft = Math.max(0, state.playerSlowLeft - dt);
    if (state.wingmen > 0) {
      state.wingmanLeft = Math.max(0, (state.wingmanLeft || 0) - dt);
      if (state.wingmanLeft <= 0) state.wingmen = 0;
    }

    const p = state.player;
    if (p.invulnLeft > 0) p.invulnLeft = Math.max(0, p.invulnLeft - dt);
    if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt);

    // Keyboard movement
    let kx = 0;
    let ky = 0;
    if (keysDown.has("arrowleft") || keysDown.has("a")) kx -= 1;
    if (keysDown.has("arrowright") || keysDown.has("d")) kx += 1;
    if (keysDown.has("arrowup") || keysDown.has("w")) ky -= 1;
    if (keysDown.has("arrowdown") || keysDown.has("s")) ky += 1;
    if (kx || ky) {
      mouseGoal = null;
      if (ftueEl && !ftueEl.hidden) ftueEl.hidden = true;
      const len = Math.hypot(kx, ky) || 1;
      const slowM = state.snare ? 0.34 : state.playerSlowLeft > 0 ? 0.62 : 1;
      p.x = Math.max(26, Math.min(viewW - 26, p.x + (kx / len) * p.speed * slowM * dt));
      p.y = Math.max(106, Math.min(viewH - 138, p.y + (ky / len) * p.speed * slowM * dt));
    } else if (mouseGoal && !isTouchUi) {
      const gx = Math.max(26, Math.min(viewW - 26, mouseGoal.x)), gy = Math.max(106, Math.min(viewH - 138, mouseGoal.y));
      const k = (1 - Math.exp(-15 * dt)) * (state.snare ? 0.45 : state.playerSlowLeft > 0 ? 0.72 : 1);
      const dx = (gx - p.x) * k, dy = (gy - p.y) * k;
      p.x += dx; p.y += dy;
    }

    // Parallax stars & clouds
    const speedFactor = state.overdriveLeft > 0 ? 1.45 : 1;
    starsFar.forEach((s) => { s.y = (s.y + (s.spd * speedFactor * dt) / viewH) % 1; });
    starsFast.forEach((s) => { s.y = (s.y + (s.spd * speedFactor * dt) / viewH) % 1; });
    nebulaClouds.forEach((cl) => { cl.y = (cl.y + (cl.spd * dt) / viewH) % 1.3; });

    // Auto-fire + Temp Mashup Sidekick
    state.fireCooldown -= dt;
    if (state.fireCooldown <= 0) {
      state.fireCooldown = fireWeaponVolley(weapon, state);
      p.energy = Math.min(100, p.energy + 1.35);
    }
    if (state.tempMashup) {
      state.tempMashupCd -= dt;
      if (state.tempMashupCd <= 0) { state.tempMashupCd = 1.9; fireTempMashupAttack(state, viewW); }
    }

    const foeTimeScale = state.chillAllLeft > 0 ? 0.35 : 1;

    // Update Escort Enemies (drone / swarmer / sniper / cruiser / seeker)
    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const foe = state.enemies[i];
      if (foe.hitFlash > 0) foe.hitFlash = Math.max(0, foe.hitFlash - dt);
      if (foe.kind === "seeker") {
        const ang = Math.atan2(p.y - foe.y, p.x - foe.x);
        foe.x += Math.cos(ang) * 105 * dt * foeTimeScale;
        foe.y += Math.max(85, Math.sin(ang) * 130) * dt * foeTimeScale;
        if (Math.hypot(foe.x - p.x, foe.y - p.y) <= foe.radius + 20) {
          addExplosion(foe.x, foe.y, "#fb7185", 12, false);
          hitPlayer(foe.damage || Math.round(enemy.attack * 1.4));
          state.enemies.splice(i, 1);
          if (ended) return;
          continue;
        }
        if (foe.y > viewH + 30) { state.enemies.splice(i, 1); continue; }
      } else if (foe.kind === "egg" || foe.kind === "orbitRock") {
        // Handled by updateSpeciesHazards
      } else if (foe.blinkState === "warping") {
        foe.blinkTimer -= dt * Math.max(0.55, foeTimeScale);
        if (foe.blinkTimer <= 0 && foe.blinkDest) {
          foe.x = foe.blinkDest.x; foe.y = foe.blinkDest.y;
          foe.homeX = foe.blinkDest.x; foe.homeY = foe.blinkDest.y;
          foe.blinkState = "idle";
          foe.blinkCd = foe.kind === "sniper" ? 4.6 : 5.2;
          foe.shootCd = 0.12;
          addExplosion(foe.x, foe.y, "#38bdf8", 10, true);
        }
        continue;
      } else {
        if (foe.kind === "swarmer") {
          foe.x += (foe.flankVx || 0) * dt * foeTimeScale;
          if (foe.x < 28 && foe.flankVx < 0) foe.flankVx = Math.abs(foe.flankVx || 125);
          else if (foe.x > viewW - 28 && foe.flankVx > 0) foe.flankVx = -Math.abs(foe.flankVx || 125);
          foe.y += (88 + (enemy.planetId || 1) * 9) * dt * foeTimeScale;
          if (foe.y > viewH - 130) {
            foe.y = -32;
            foe.x = Math.random() < 0.5 ? -20 : viewW + 20;
            foe.flankVx = foe.x < 0 ? 135 : -135;
          }
        } else {
          const swayAmp = foe.kind === "cruiser" ? 56 : foe.kind === "sniper" ? 28 : 42;
          const swayX = Math.sin(state.elapsed * 1.55 + foe.phase) * swayAmp;
          foe.x += (Math.max(32, Math.min(viewW - 32, foe.homeX + swayX)) - foe.x) * Math.min(1, dt * 4.5);
          foe.y += (foe.homeY - foe.y) * Math.min(1, dt * 3.8);
        }
        if ((foe.kind === "sniper" || foe.kind === "cruiser") && foe.y > 70) {
          foe.blinkCd -= dt * foeTimeScale;
          if (foe.blinkCd <= 0) {
            beginWarp(foe, false);
            continue;
          }
        }
        foe.shootCd -= dt * foeTimeScale;
        if (foe.shootCd <= 0 && foe.y > 65 && foe.x > 16 && foe.x < viewW - 16) {
          const hazardDmg = Math.min(36, Math.max(18, Math.round(12 + enemy.attack * 0.85)));
          const regularDmg = Math.min(26, Math.max(12, Math.round(8 + enemy.attack * 0.62)));
          if (foe.kind === "bomber") {
            foe.shootCd = 2.75;
            state.enemyMines.push({ x: foe.x, y: foe.y + 18, vy: 118, vx: 0, hp: 38, maxHp: 38, timer: 2.85, radius: 16, damage: foe.damage || hazardDmg });
          } else if (foe.kind === "boomer") {
            foe.shootCd = 2.65;
            state.enemyBoomerangs.push({ x: foe.x, y: foe.y + 16, vx: (p.x >= foe.x ? 1 : -1) * 110, vy: 215, phase: "out", outLeft: 0.34, huntLeft: 2.3, speed: 225, hp: 34, maxHp: 34, radius: 13, damage: foe.damage || hazardDmg, age: 0, trail: [] });
          } else if (foe.kind === "sniper") {
            foe.shootCd = 2.4;
            state.telegraphs.push({
              x: p.x, y0: foe.y + 18, width: 30, warnDuration: 0.92, fireDuration: 0.38,
              age: 0, damage: hazardDmg, color: "#fb7185", ticked: false
            });
          } else {
            foe.shootCd = foe.kind === "cruiser" ? 1.45 : foe.kind === "shielder" ? 1.9 : foe.kind === "swarmer" ? 1.25 : 1.7;
            const aim = Math.atan2(p.y - foe.y, p.x - foe.x);
            const spd = 195 + (enemy.wave || 1) * 10;
            const shots = foe.kind === "cruiser" ? [-0.26, 0, 0.26] : foe.kind === "shielder" ? [-0.14, 0.14] : [0];
            shots.forEach((off) => {
              state.enemyBullets.push({
                x: foe.x, y: foe.y + 18, vx: Math.cos(aim + off) * spd, vy: Math.sin(aim + off) * spd,
                r: 6, shape: spInfo.bulletShape, color: foe.kind === "cruiser" ? "#fb923c" : foe.kind === "swarmer" ? "#fde047" : (spInfo.domeColor || "#f43f5e"),
                damage: regularDmg, age: 0
              });
            });
          }
        }
      }
      if (foe.hp <= 0) {
        state.kills++;
        addExplosion(foe.x, foe.y, "#fb923c", 18, true);
        dropOrbs(foe.x, foe.y, foe.kind === "cruiser" ? 4 : foe.kind === "seeker" ? 1 : 2);
        const stealKind = foe.kind === "shielder" ? "steal_shield" : foe.kind === "bomber" ? "steal_bomb" : foe.kind === "boomer" ? "steal_boomerang" : null;
        if (stealKind) {
          state.pickups.push({ kind: stealKind, isSteal: true, x: foe.x, y: foe.y, vx: 0, vy: -50, age: 0 });
        } else if ((foe.kind === "cruiser" || foe.kind === "sniper") && Math.random() < 0.26) {
          spawnPowerUp(foe.x, foe.y);
        }
        p.energy = Math.min(100, p.energy + (foe.kind === "cruiser" ? 8 : 4));
        sfx("assemble");
        state.enemies.splice(i, 1);
      }
    }

    // Drifting Destructible Asteroids
    for (let i = state.asteroids.length - 1; i >= 0; i--) {
      const ast = state.asteroids[i];
      if (ast.hitFlash > 0) ast.hitFlash = Math.max(0, ast.hitFlash - dt);
      ast.x += ast.vx * dt * foeTimeScale;
      ast.y += ast.vy * dt * foeTimeScale;
      ast.rot += ast.rotSpd * dt;
      if (ast.x < ast.radius || ast.x > viewW - ast.radius) ast.vx *= -1;
      if (Math.hypot(ast.x - p.x, ast.y - p.y) <= ast.radius + 20) {
        addExplosion(ast.x, ast.y, "#94a3b8", 14, false);
        hitPlayer(Math.max(18, Math.round(enemy.attack * 1.4)));
        state.asteroids.splice(i, 1);
        if (ended) return;
        continue;
      }
      if (ast.hp <= 0) {
        state.kills++;
        addExplosion(ast.x, ast.y, "#cbd5e1", 14, true);
        dropOrbs(ast.x, ast.y, 2);
        if (Math.random() < 0.16) spawnPowerUp(ast.x, ast.y);
        sfx("dismantle");
        state.asteroids.splice(i, 1);
        continue;
      }
      if (ast.y > viewH + 40) state.asteroids.splice(i, 1);
    }

    // Wave transition
    if (state.phase === 1 && state.enemies.length === 0) {
      if (enemy.isIntroMicro) { finishCombat(true); return; }
      state.phase = 2;
      state.phaseBannerText = t("⚠ 第二波精英突防 · 敌军火力升级！");
      state.phaseBannerLeft = 2.2;
      spawnEscortWave(2);
    } else if (state.phase === 2 && state.enemies.length === 0) {
      if (combatMode === "skirmish") {
        finishCombat(true);
        return;
      }
      spawnBoss();
    }

    // Boss logic (with Phase-2 shift & Quantum Warp Blink)
    const boss = state.boss;
    if (boss) {
      if (boss.hitFlash > 0) boss.hitFlash = Math.max(0, boss.hitFlash - dt);
      if (boss.phaseInvuln > 0) boss.phaseInvuln = Math.max(0, boss.phaseInvuln - dt);
      if (!boss.enraged && boss.hp < boss.maxHp * 0.48) {
        boss.enraged = true;
        boss.phaseInvuln = 0.9;
        state.enemyBullets.length = 0;
        state.phaseBannerText = t("🔥 敌舰进入二阶段 · 空间跃迁突袭！");
        state.phaseBannerLeft = 2.4;
        addExplosion(boss.x, boss.y, "#c084fc", 24, true);
        beginWarp(boss, true);
        if (combatMode === "boss" && state.enemies.length < 2) {
          [0, 1].forEach((idx) => {
            const fromLeft = idx === 0;
            state.enemies.push({
              kind: "swarmer", sprite: "drone", hp: 96, maxHp: 96, shield: 0,
              x: fromLeft ? -22 : viewW + 22, y: 120 + idx * 36, homeX: viewW * (fromLeft ? 0.3 : 0.7), homeY: 145,
              flankVx: fromLeft ? 135 : -135, radius: 21, type: enemy.type, shootCd: 0.9 + idx * 0.4, phase: idx * 1.5, hitFlash: 0, blinkState: "idle"
            });
          });
        }
      }
      if (boss.blinkState === "warping") {
        boss.blinkTimer -= dt * Math.max(0.55, foeTimeScale);
        if (boss.blinkTimer <= 0 && boss.blinkDest) {
          boss.x = boss.blinkDest.x;
          boss.y = boss.blinkDest.y;
          boss.anchorX = boss.blinkDest.x;
          boss.anchorY = boss.blinkDest.y;
          boss.blinkState = "idle";
          boss.blinkCd = boss.enraged ? 4.0 : 5.2;
          boss.patternCd = 0.22;
          addExplosion(boss.x, boss.y, "#38bdf8", 20, true);
        }
      } else {
        const ampX = Math.max(36, Math.min(72, viewW * 0.5 - boss.radius - 26));
        const tx = Math.max(boss.radius + 20, Math.min(viewW - boss.radius - 20, (boss.anchorX ?? viewW * 0.5) + Math.sin(state.elapsed * (boss.enraged ? 1.1 : 0.75)) * ampX * 0.65));
        boss.x += (tx - boss.x) * Math.min(1, dt * 3.8);
        boss.y += ((boss.anchorY ?? boss.targetY) - boss.y) * Math.min(1, dt * 3.2);
        if (boss.y > 90) {
          boss.blinkCd -= dt * foeTimeScale;
          if (boss.blinkCd <= 0) {
            beginWarp(boss, true);
          } else {
            boss.patternCd -= dt * foeTimeScale;
            if (boss.patternCd <= 0) {
              spawnSpeciesBossAttack(boss, state, boss.patternIdx++, viewW, viewH, { hitPlayer, addExplosion, addFloater, sfx, onConsumeShield });
              boss.patternCd = boss.enraged ? 1.05 : 1.32;
            }
            if (boss.stolenWeapons?.length) {
              boss.stolenCd -= dt * foeTimeScale;
              if (boss.stolenCd <= 0) {
                boss.stolenCd = boss.enraged ? 2.1 : 2.7;
                fireBossStolenWeapon(boss, state, { addFloater, sfx });
              }
            }
          }
        }
      }
      if (boss.hp <= 0) {
        if (boss.stolenWeapons?.length) addFloater(boss.x, boss.y, t("⚡ 夺回缴获武装！"), "#fde047");
        state.kills++;
        finishCombat(true);
        return;
      }
    }

    // Update Warp Portals
    for (let i = state.warpPortals.length - 1; i >= 0; i--) {
      const wp = state.warpPortals[i];
      wp.age += dt * foeTimeScale;
      if (wp.age >= wp.duration) state.warpPortals.splice(i, 1);
    }

    updateTacticalSystems(state, dt, viewW, viewH, foeTimeScale, { damageTarget, hitPlayer, addExplosion, addFloater, sfx });
    updateSpeciesHazards(state, dt, viewW, viewH, foeTimeScale, { hitPlayer, addExplosion, addFloater, sfx });
    if (ended) return;

    // Update Player Bullets & Collisions (Visible Enemies + Asteroids + Visible Boss)
    const allTargets = [
      ...state.enemies.filter((e) => e.blinkState !== "warping"),
      ...state.asteroids,
      ...(boss && boss.blinkState !== "warping" ? [boss] : [])
    ];
    for (let i = state.playerBullets.length - 1; i >= 0; i--) {
      const b = state.playerBullets[i];
      b.age += dt;
      if (b.wave) b.x += Math.cos(b.age * 16 + b.wavePhase) * 95 * dt;
      if (b.homing && allTargets.length > 0) {
        let best = allTargets[0];
        let bestD = Infinity;
        allTargets.forEach((tg) => {
          const d = (tg.x - b.x) ** 2 + (tg.y - b.y) ** 2;
          if (d < bestD) { bestD = d; best = tg; }
        });
        const desired = Math.atan2(best.y - b.y, best.x - b.x);
        const cur = Math.atan2(b.vy, b.vx);
        let diff = desired - cur;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const turn = Math.max(-b.homing * dt, Math.min(b.homing * dt, diff));
        const spd = Math.hypot(b.vx, b.vy);
        b.vx = Math.cos(cur + turn) * spd;
        b.vy = Math.sin(cur + turn) * spd;
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.age > b.maxAge || b.y < -40 || b.x < -40 || b.x > viewW + 40) {
        state.playerBullets.splice(i, 1);
        continue;
      }
      for (let j = 0; j < allTargets.length; j++) {
        const tg = allTargets[j];
        if (Math.hypot(tg.x - b.x, tg.y - b.y) <= tg.radius + b.r) {
          const isB = tg === boss;
          damageTarget(tg, b.damage, b.type, isB);
          if (b.chillSec) state.chillAllLeft = Math.max(state.chillAllLeft, b.chillSec * 0.45);
          if (b.splash) {
            state.particles.push({ kind: "ring", x: b.x, y: b.y, r: 4, maxR: b.splash * 0.65, col: b.color, age: 0, life: 0.2 });
          } else {
            state.particles.push({ kind: "spark", x: b.x, y: b.y, vx: (Math.random() - 0.5) * 90, vy: 45, r: 2.5, col: b.color, age: 0, life: 0.16 });
          }
          if (b.bouncesLeft > 0 && allTargets.length > 1) {
            b.bouncesLeft--;
            const nxt = allTargets.find((q) => q !== tg) || allTargets[0];
            const ang = Math.atan2(nxt.y - b.y, nxt.x - b.x);
            const spd = Math.hypot(b.vx, b.vy) || 560;
            b.vx = Math.cos(ang) * spd; b.vy = Math.sin(ang) * spd;
          } else {
            state.playerBullets.splice(i, 1);
          }
          break;
        }
      }
    }

    // Update Enemy Bullets (supports boss stolen-weapon wave, homing & chill effects)
    for (let i = state.enemyBullets.length - 1; i >= 0; i--) {
      const eb = state.enemyBullets[i];
      eb.age += dt;
      if (eb.wave) eb.x += Math.cos(eb.age * 12 + (eb.wavePhase || 0)) * 75 * dt * foeTimeScale;
      if (eb.homing && eb.age < 1.8) {
        const want = Math.atan2(p.y - eb.y, p.x - eb.x);
        const cur = Math.atan2(eb.vy, eb.vx);
        let diff = want - cur;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const turn = Math.max(-eb.homing * dt * foeTimeScale, Math.min(eb.homing * dt * foeTimeScale, diff));
        const spd = Math.hypot(eb.vx, eb.vy);
        eb.vx = Math.cos(cur + turn) * spd;
        eb.vy = Math.sin(cur + turn) * spd;
      }
      eb.x += eb.vx * dt * foeTimeScale;
      eb.y += eb.vy * dt * foeTimeScale;
      if (eb.y > viewH + 30 || eb.y < -30 || eb.x < -30 || eb.x > viewW + 30) {
        state.enemyBullets.splice(i, 1);
        continue;
      }
      if (Math.hypot(eb.x - p.x, eb.y - p.y) <= eb.r + 20) {
        if (eb.slowSec) state.playerSlowLeft = Math.max(state.playerSlowLeft || 0, eb.slowSec);
        state.enemyBullets.splice(i, 1);
        hitPlayer(eb.damage);
        if (ended) return;
      }
    }

    // Update Telegraphed Laser Beams
    for (let i = state.telegraphs.length - 1; i >= 0; i--) {
      const tl = state.telegraphs[i];
      tl.age += dt * foeTimeScale;
      const total = tl.warnDuration + tl.fireDuration;
      if (tl.age >= tl.warnDuration && !tl.ticked) {
        tl.ticked = true;
        triggerShake(0.18, 4.5);
        const hit = tl.horiz ? (Math.abs(p.y - tl.y) <= tl.width * 0.5 + 14) : (Math.abs(p.x - tl.x) <= tl.width * 0.5 + 14);
        if (hit) hitPlayer(tl.damage);
      }
      if (tl.age >= total) state.telegraphs.splice(i, 1);
    }

    // Magnetic Pickups
    const magDist = 96 + (WEAPON_PROFILES[weapon.id]?.magnetBonus || 0);
    for (let i = state.pickups.length - 1; i >= 0; i--) {
      const pk = state.pickups[i];
      pk.age += dt;
      pk.vy = Math.min(130, pk.vy + 165 * dt);
      const dx = p.x - pk.x;
      const dy = p.y - pk.y;
      const dist = Math.hypot(dx, dy);
      if (dist < magDist) {
        const pull = 390 * dt;
        pk.x += (dx / Math.max(1, dist)) * pull;
        pk.y += (dy / Math.max(1, dist)) * pull;
      } else {
        pk.x += pk.vx * dt;
        pk.y += pk.vy * dt;
      }
      if (dist < 24) {
        state.orbsCollected++;
        if (pk.isSteal) {
          const meta = STEAL_PICKUP_META[pk.kind] || STEAL_PICKUP_META.steal_shield;
          sfx("victory");
          if (pk.kind === "steal_shield") {
            state.playerWall = { x: p.x, y: Math.max(96, p.y - 58), halfW: 48, hits: 4, maxHits: 4, life: 5.0, maxLife: 5.0 };
          } else if (pk.kind === "steal_bomb") {
            state.playerMines.push({ x: p.x, y: p.y - 32, vy: -175, timer: 1.5, damage: Math.max(58, Math.round((weapon.damage + state.bonusDamage) * 3.1)) });
          } else {
            [-1, 1].forEach((s) => state.playerBoomerangs.push({ x: p.x + s * 16, y: p.y - 20, vx: s * 160, vy: -290, hitsLeft: 4, hitCd: 0, lastTarget: null, trail: [], damage: Math.max(22, Math.round((weapon.damage + state.bonusDamage) * 1.3)), age: 0 }));
          }
          addFloater(p.x, p.y - 28, t(meta.label), meta.color);
          state.particles.push({ kind: "ring", x: p.x, y: p.y, r: 8, maxR: 54, col: meta.color, age: 0, life: 0.34 });
        } else if (pk.isPowerUp) {
          const meta = POWERUP_TYPES[pk.kind] || POWERUP_TYPES.overdrive;
          sfx("victory");
          if (pk.kind === "power") {
            state.powerLevel = Math.min(2, (state.powerLevel || 1) + 1);
            addFloater(p.x, p.y - 26, t(meta.label, { lv: state.powerLevel }), meta.color);
          } else if (pk.kind === "wingman") {
            state.wingmen = 1;
            state.wingmanLeft = 10;
            addFloater(p.x, p.y - 26, t(meta.label, { n: 1 }), meta.color);
          } else if (pk.kind === "shield") {
            p.shield = Math.min(p.maxShield, p.shield + Math.round(p.maxShield * 0.32));
            addFloater(p.x, p.y - 26, t(meta.label), meta.color);
          } else {
            state.overdriveLeft = Math.max(state.overdriveLeft, 4.0);
            addFloater(p.x, p.y - 26, t(meta.label), meta.color);
          }
          state.particles.push({ kind: "ring", x: p.x, y: p.y, r: 8, maxR: 48, col: meta.color, age: 0, life: 0.3 });
        } else {
          p.energy = Math.min(100, p.energy + (pk.kind === "energy" ? 10 : 5));
          if (pk.kind === "energy") p.shield = Math.min(p.maxShield, p.shield + 2);
        }
        state.pickups.splice(i, 1);
      } else if (pk.y > viewH + 30) {
        state.pickups.splice(i, 1);
      }
    }

    // Particles & Floaters
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.age += dt;
      if (pt.age >= pt.life) { state.particles.splice(i, 1); continue; }
      if (pt.kind === "spark") { pt.x += pt.vx * dt; pt.y += pt.vy * dt; }
    }
    for (let i = state.floaters.length - 1; i >= 0; i--) {
      const fl = state.floaters[i];
      fl.age += dt;
      fl.x += (fl.vx || 0) * dt;
      fl.y -= 36 * dt;
      if (fl.age >= fl.life) state.floaters.splice(i, 1);
    }
  }

  function drawSprite(key, x, y, size, hitFlash = 0, chilled = false) {
    const img = sprites[key];
    ctx.save();
    ctx.translate(x, y);
    if (hitFlash > 0) ctx.filter = "brightness(1.85)";
    else if (chilled) ctx.filter = "hue-rotate(15deg) saturate(1.4) brightness(1.15)";
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, -size * 0.5, -size * 0.5, size, size);
    } else {
      ctx.fillStyle = key === "player" ? "#38bdf8" : "#f43f5e";
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.36, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawFrame() {
    ctx.save();
    if (state.shakeLeft > 0) {
      ctx.translate((Math.random() - 0.5) * state.shakeAmp * 2, (Math.random() - 0.5) * state.shakeAmp * 2);
    }

    // 1. Planet-themed orbital deep-space backdrop + aurora + frost overlay
    const bgKey = "bg_" + (((enemy.planetId || 1) - 1) % 4 + 1);
    drawSkyBackdrop(ctx, viewW, viewH, skyTheme, state, starsFar, starsFast, nebulaClouds, sprites[bgKey]);
    drawWarpPortals(ctx, state.warpPortals, state.elapsed);

    // 2-5a. Telegraphs, Hazards, Pickups, Player Bullets & Asteroids
    drawBattleMisc(ctx, viewH, state, viewW);
    drawSpeciesHazards(ctx, state, state.elapsed);

    state.enemies.forEach((foe) => {
      if (foe.blinkState === "warping") return;
      if (foe.kind === "egg" || foe.kind === "orbitRock") {
        ctx.save();
        ctx.translate(foe.x, foe.y);
        ctx.fillStyle = foe.hitFlash > 0 ? "#fff" : (foe.kind === "egg" ? "#16a34a" : "#78716c");
        ctx.strokeStyle = foe.kind === "egg" ? "#bbf7d0" : "#fbbf24";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, foe.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.font = "14px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(foe.kind === "egg" ? "🥚" : "🪨", 0, 1);
        ctx.restore();
        return;
      }
      if (foe.kind === "seeker") {
        ctx.save();
        ctx.translate(foe.x, foe.y);
        ctx.fillStyle = foe.hitFlash > 0 ? "#fff" : "#fb7185";
        ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, 14, state.elapsed * 4, state.elapsed * 4 + Math.PI * 1.4); ctx.stroke();
        ctx.restore();
        return;
      }
      const sz = foe.kind === "cruiser" ? 72 : 52;
      drawSprite(foe.sprite, foe.x, foe.y, sz, foe.hitFlash, state.chillAllLeft > 0);
      if (foe.shield > 0) {
        ctx.strokeStyle = "rgba(125,211,252,0.58)";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(foe.x, foe.y, foe.radius + 5, 0, Math.PI * 2); ctx.stroke();
      }
      if (foe.kind === "sniper") {
        ctx.fillStyle = "#fb7185";
        ctx.beginPath(); ctx.arc(foe.x, foe.y + 8, 4.5, 0, Math.PI * 2); ctx.fill();
      } else if (foe.kind === "swarmer") {
        ctx.strokeStyle = "rgba(253,224,71,0.55)";
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(foe.x, foe.y, 16, 0, Math.PI * 2); ctx.stroke();
      } else if (foe.kind === "bomber" || foe.kind === "boomer" || foe.kind === "shielder") {
        ctx.font = "12px sans-serif"; ctx.textAlign = "center";
        ctx.fillText(foe.kind === "bomber" ? "💣" : foe.kind === "boomer" ? "🪃" : "🛡️", foe.x, foe.y - sz * 0.56);
      }
      if (foe.hp < foe.maxHp) {
        const w = 36;
        ctx.fillStyle = "rgba(15,23,42,0.75)";
        ctx.fillRect(foe.x - w * 0.5, foe.y - sz * 0.52, w, 4);
        ctx.fillStyle = "#fb7185";
        ctx.fillRect(foe.x - w * 0.5, foe.y - sz * 0.52, w * Math.max(0, foe.hp / foe.maxHp), 4);
      }
    });
    if (state.boss && state.boss.blinkState !== "warping") {
      const b = state.boss;
      ctx.save();
      if (b.phaseInvuln > 0) ctx.globalAlpha = 0.65 + 0.3 * Math.sin(state.elapsed * 30);
      drawSprite(b.sprite, b.x, b.y, b.radius * 2.35, b.hitFlash, state.chillAllLeft > 0);
      drawBossStolenPods(ctx, b, state.elapsed);
      if (b.shield > 0) {
        ctx.strokeStyle = "rgba(125, 211, 252, 0.55)";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius + 8, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawTacticalSystems(ctx, state, state.elapsed);

    // 6. Player Ship + Wingman Drones + Modular Overlays + Shield Aura
    const p = state.player;
    const wingCount = Math.max(0, Math.min(1, state.wingmen || 0));
    if (wingCount > 0) {
      [-42].forEach((ox, idx) => {
        const wx = p.x + ox;
        const wy = p.y + 8 + Math.sin(state.elapsed * 5 + idx * 2) * 3;
        ctx.save();
        ctx.translate(wx, wy);
        ctx.fillStyle = "#0ea5e9";
        ctx.strokeStyle = "#bae6fd";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, -10); ctx.lineTo(8, 7); ctx.lineTo(-8, 7); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
      });
    }
    if (p.invulnLeft <= 0 || Math.floor(state.elapsed * 20) % 2 === 0) {
      drawSprite("player", p.x, p.y, 70, p.hitFlash, false);
      window.SHIP_VISUALS?.drawBattleShipOverlays?.(ctx, p.x, p.y, 70, { loadout, damaged: shipDamaged, tempMashup, elapsed: state.elapsed });
    }
    if (p.shield > 0) {
      ctx.strokeStyle = state.overdriveLeft > 0 ? "rgba(250, 204, 21, 0.65)" : "rgba(56, 189, 248, 0.42)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 35, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawPlayerSnare(ctx, state, state.elapsed);

    // 7. Enemy Bullets (shaped per monster species)
    state.enemyBullets.forEach((eb) => {
      drawShapedEnemyBullet(ctx, eb, state.elapsed);
    });

    // 8. Particles & Floating Damage Numbers
    drawParticlesAndFloaters(ctx, state);
    ctx.restore();
  }

  let prevMs = performance.now();
  function loop(now) {
    if (!active) return;
    rafId = requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0.001, (now - prevMs) / 1000));
    prevMs = now;
    try {
      if (tutorialPaused && !window.TUTORIAL_SPOTLIGHT?.isActive?.()) tutorialPaused = false;
      if (!ended && !tutorialPaused && !window.SDK_MANAGER?.isPaused?.()) { lessons.check(); if (!lessons.paused) { updateSim(dt); renderHudDynamic(); } }
      drawFrame();
    } catch (err) { console.error("Battle frame error:", err); }
  }

  function exit() {
    if (!active) return;
    active = false;
    lessons.dispose();
    window.TUTORIAL_SPOTLIGHT?.dismiss?.();
    cancelAnimationFrame(rafId);
    ro.disconnect();
    canvas.removeEventListener("pointerdown", onPointerDown);
    canvas.removeEventListener("pointermove", onPointerMove);
    canvas.removeEventListener("pointerup", onPointerUp);
    canvas.removeEventListener("pointercancel", onPointerUp);
    canvas.removeEventListener("pointerleave", onPointerLeave);
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    unsubscribeLang?.();
    window.ISLAND_MAP?.setPaused?.(false);
    window.AUDIO_MANAGER?.setBgmScene?.("hangar");
    onExit?.();
  }

  container.querySelector("#shooter-retreat").onclick = () => { sfx("click"); exit(); };
  container.querySelector("#shooter-ult").onclick = () => triggerUltimate();
  container.querySelector("#shooter-finish").onclick = () => { sfx("click"); exit(); };
  container.querySelector("#snare-tap-btn").onclick = () => tapBreakSnare(state, { hitPlayer, addExplosion, addFloater, sfx, onConsumeShield });
  container.querySelector("#snare-ult-btn").onclick = () => triggerUltimate();
  container.querySelector("#snare-shield-btn").onclick = () => shieldBreakSnare(state, { hitPlayer, addExplosion, addFloater, sfx, onConsumeShield });

  const unsubscribeLang = window.onLanguageChange?.(() => {
    renderHudStatic();
    renderHudDynamic();
  });

  renderHudStatic();
  renderHudDynamic();
  if (window.TUTORIAL_SPOTLIGHT?.shouldRunBattle?.()) {
    tutorialPaused = true; if (ftueEl) ftueEl.hidden = true;
    requestAnimationFrame(() => {
      if (!active) return;
      resize(); renderHudDynamic(); drawFrame();
      window.TUTORIAL_SPOTLIGHT?.onBattleStart?.({ canvasEl: canvas, getPlayerPos: () => ({ x: state.player.x, y: state.player.y }), isTouchUi, onComplete: () => { tutorialPaused = false; prevMs = performance.now(); } });
    });
  }
  rafId = requestAnimationFrame(loop);

  return { exit };
}

window.BATTLE_SCENE = { mount, getBossForWave, getBossForPlanetFloor };
