(() => {
const D = window.GAME_DATA, C = window.GAME_CATALOG, $ = x => document.getElementById(x);
const t = (...args) => (window.t ? window.t(...args) : args[0]);
const sfx = name => window.AUDIO_MANAGER?.play(name);
const sdk = window.SDK_MANAGER;
let sdkPauseStart = 0;
const kinds = D.boardKinds;
const {
  ICONS: icons,
  SHIP_PARTS_META: shipPartsMeta,
  SHIP_MODULES: shipModules,
  RECIPE_CATALOG: recipeCatalog,
  FALLBACK_BOSSES,
  TACTICAL_CARDS,
  CHAPTERS,
  HOMES: homes,
  FURNITURE_CATALOG: furnitureCatalog,
  TILE_DESCRIPTIONS: tileDescriptions,
  TILE_UPGRADES: tileUpgrades
} = C;
let pos = 0, stars = 8, bag = [], selected = null, challengeCount = 0, discoveries = new Set(), nextRollPenalty = 0, lap = 1, visitedZones = new Set(), codexTab = "works";
const zoneNames = kinds.map((_, index) => index < 5 ? "森林" : index < 10 ? "海岸" : "遗迹");
const materials = { 木料: 3, 导线: 2, 齿轮: 2 };
const tools = { magnifier: 0, repairKit: 0 };
const shipUnlocked = new Set(["hull-basic", "engine-basic", "weapon-basic"]);
let shipLoadout = { 船体: "hull-basic", 引擎: "engine-basic", 武器: "weapon-basic", 外挂: null }, battleCount = 0;
const previewMode = new URLSearchParams(location.search).get("preview") === "1";
const SAVE_KEY = previewMode ? "拆拆奇遇试玩存档-v1" : "拆拆奇遇存档-v1";
let guideRegions = new Set(), guideCraftedTool = false, guideUsedTool = false, isMoving = false, returnBaseTab = null, isResetting = false;
const J = window.JOURNEY_RULES;
const ORCHARD_CYCLE_MS = window.HOME_SYSTEM?.ORCHARD_CYCLE_MS || (10 * 60 * 1000);
const getAlienPartBonus = () => {
  const parts = journey?.threat?.alienParts || [];
  const effects = C.ALIEN_PART_EFFECTS || {};
  return parts.reduce((acc, pk) => {
    const ef = effects[pk];
    if (ef) {
      acc.atk += ef.atk || 0;
      acc.siege += ef.siege || 0;
      acc.shield += ef.shield || 0;
      acc.hp += ef.hp || 0;
      acc.stepCut += ef.stepCut || 0;
    }
    return acc;
  }, { atk: 0, siege: 0, shield: 0, hp: 0, stepCut: 0 });
};
const getWaveMaxSteps = (wave) => {
  const base = wave <= 1 ? 8 : wave === 2 ? 9 : 10;
  const cut = typeof journey !== "undefined" ? getAlienPartBonus().stepCut : 0;
  return Math.max(4, base - cut);
};
const DEFAULT_YARD_SPOTS = [
  [-2.7, 0.9], [2.7, 0.9], [-2.7, -0.9], [2.7, -0.9],
  [-1.8, 1.8], [1.8, 1.8], [-1.8, -1.8], [1.8, -1.8],
  [-3.6, 0.0], [3.6, 0.0], [0.0, 2.7], [0.0, -2.7],
  [-3.6, 1.8], [3.6, 1.8], [0.9, 2.7]
];

function createDefaultPlacements() {
  return [{ uid: "yd-init-1", id: "flowerbed", x: -2.7, z: 0.9, rot: 0 }];
}

let journey = {
  routeVersion: 2, energy: J.normalizeEnergy(null), restUntil: 0, restPetted: false, homeLevel: 0, homeStyle: "teal",
  furniture: [], goalId: "home", avoidRareNext: false, lastDie: 1, lastAdvance: 0, pending: null,
  forestVisits: 0, forestSeason: 0, forestRun: null,
  garden: { saplings: 0, flowers: 0, fruits: 0, planted: 0, plots: [] },
  shipParts: { plasmaCore: 0, titaniumPlate: 0, warpCoil: 0, alloyBeam: 0 },
  islandIntegrity: 100,
  threat: { wave: 1, stepsLeft: 8, maxSteps: 8, alertActive: false, wins: 0, overdueRolls: 0, alienParts: [], stolenWeapons: [] },
  campaignCleared: false,
  activePlanetId: 1,
  unlockedPlanets: [1],
  conqueredPlanets: {},
  planetProgress: { 1: { highestFloor: 1, currentFloor: 1, focusFloor: 1, floorLevels: {}, clearedBossFloors: [], clearedFloors: [] } },
  baseBuildings: { forge: 0, hangar: 0, greenhouse: 0 },
  exploreLevels: { 森林: 1, 海岸: 1, 遗迹: 1 }, speciesShields: { vineBuffer: 0, seaInsulator: 0, runePurifier: 0 }, slotLevels: { 船体: 1, 引擎: 1, 武器: 1, 外挂: 1 }, starTech: { hpLv: 0, atkLv: 0 }, shipDamaged: false, tempMashup: null,
  highestFloor: 1,
  currentFloor: 1,
  focusFloor: 1,
  floorLevels: {},
  teleportTickets: 2,
  freeDiceRolls: 1,
  tileLevels: Array(kinds.length).fill(1),
  yardGrid: Array(15).fill(null),
  ownedDecors: ["flowerbed", "sakura"],
  decorStock: { flowerbed: 0, sakura: 1 },
  yardPlacements: createDefaultPlacements(),
  cards: { shield: 1, overdrive: 1, repair: 1 },
  tutStep: 0, tutDone: false,
  mashupBadges: [], buffs: { rollBonus: 0, flameShield: false, glitchGuard: false, frostArmor: false, fruitPower: false, bossShieldBreak: 0, challengeShield: 0, firstStrikeCrit: false, starOvercharge: false, overchargeAtk: 0, pendingLeap: 0, doubleLootOnce: false, activeSpeciesShield: null }
};
let restView = null, forestView = null, regionView = null, mashupStage = null, salvageView = null, faultView = null, decorView = null, baseHubView = null;
let remotePickerOpen = false;
let teleportMode = false;
let pendingIslandEffect = null;
let activeFloorNum = 1;

// Live-refresh state for dynamic UI
let boardMessageState = { key: "点击攀登第 {floor} 层，开启无尽云端探险", params: { floor: 1 } };
let diceResultState = { key: "第 {tier} 天域 · {sky} · 第 {floor} 层", params: { tier: 1, sky: "春日樱云", floor: 1 } };
let discoveryState = null; // null | { key, params }
let tileTipIndex = null;
let activeEventRefresh = null;

function resolveParams(params) {
  if (!params) return undefined;
  const out = {};
  const translatable = new Set(["kind", "zone", "item", "name", "partName", "toolName", "seasonItem", "source", "where", "slot", "feature", "title", "boss", "card", "element", "weak", "sky"]);
  for (const [k, v] of Object.entries(params)) {
    out[k] = typeof v === "string" && translatable.has(k) ? t(v) : v;
  }
  return out;
}

function setBoardMessage(key, params) {
  boardMessageState = { key, params };
  const el = $("board-message");
  if (el) el.textContent = t(key, resolveParams(params));
}

function setDiceResult(key, params) {
  diceResultState = { key, params };
  const el = $("dice-result");
  if (el) el.textContent = t(key, resolveParams(params));
}

function refreshDiscoveryText() {
  const el = $("discovery-count");
  if (!el) return;
  if (discoveryState) el.textContent = t(discoveryState.key, resolveParams(discoveryState.params));
  else el.textContent = discoveries.size ? t("已发现 {count} 种作品配方", { count: discoveries.size }) : t("尚未发现隐藏配方");
}

function getResName(key) { return shipPartsMeta[key]?.name || key; }
function getResCount(key) { return key in materials ? materials[key] : (key in journey.shipParts ? journey.shipParts[key] : 0); }
function spendResCost(cost) { if (cost) Object.entries(cost).forEach(([k, v]) => { if (k in materials) materials[k] -= v; else if (k in journey.shipParts) journey.shipParts[k] -= v; }); }
function formatCost(cost) { return Object.entries(cost).map(([n, v]) => t("{item} ×{count}", { item: t(getResName(n)), count: v })).join(" + "); }
function formatMissingCost(cost) { return Object.entries(cost).filter(([n, v]) => getResCount(n) < v).map(([n, v]) => t("{item} 还差 {count}", { item: t(getResName(n)), count: v - getResCount(n) })).join(t("、")); }
function formatMissingItems(missingEntries, missingStars) {
  const list = missingEntries.map(([name, count]) => t("{item} ×{count}", { item: t(getResName(name)), count: count - getResCount(name) }));
  if (missingStars > 0) list.push(t("星币 ×{count}", { count: missingStars }));
  return list.join(t("、"));
}
function readSaveRaw() { return sdk?.loadCloudData ? sdk.loadCloudData(SAVE_KEY) : localStorage.getItem(SAVE_KEY); }
function saveGame() { if (isResetting) return; try { const r = JSON.stringify({ ...progressSnapshot(), journey }); sdk?.saveCloudData ? sdk.saveCloudData(SAVE_KEY, r) : localStorage.setItem(SAVE_KEY, r); } catch (e) {} }
function loadGame() {
  try {
    const s = JSON.parse(readSaveRaw() || "null");
    if (!s) return;
    if (Number.isInteger(s.pos) && s.pos >= 0 && s.pos < kinds.length) pos = s.pos;
    if (Number.isFinite(s.stars)) stars = Math.max(0, s.stars);
    if (Array.isArray(s.bag)) { const all = D.items.flatMap(x => x.parts); bag = s.bag.map(id => all.find(p => p.id === id)).filter(Boolean); }
    if (Number.isInteger(s.challengeCount)) challengeCount = Math.max(0, s.challengeCount);
    if (Array.isArray(s.discoveries)) discoveries = new Set(s.discoveries.filter(x => typeof x === "string"));
    if (Number.isInteger(s.nextRollPenalty)) nextRollPenalty = Math.max(0, s.nextRollPenalty);
    if (Number.isInteger(s.lap)) lap = Math.max(1, s.lap);
    if (Array.isArray(s.visitedZones)) visitedZones = new Set(s.visitedZones.filter(x => zoneNames.includes(x)));
    for (const n of Object.keys(materials)) if (Number.isFinite(s.materials?.[n])) materials[n] = Math.max(0, s.materials[n]);
    for (const n of Object.keys(tools)) if (Number.isFinite(s.tools?.[n])) tools[n] = Math.max(0, s.tools[n]);
    if (Array.isArray(s.shipUnlocked)) s.shipUnlocked.filter(id => shipModules.some(m => m.id === id)).forEach(id => shipUnlocked.add(id));
    if (s.shipLoadout) for (const slot of Object.keys(shipLoadout)) {
      const id = s.shipLoadout[slot];
      if (slot === "外挂" && id === null) shipLoadout.外挂 = null;
      else if (shipModules.some(m => m.id === id && m.slot === slot)) shipLoadout[slot] = id;
    }
    if (Number.isInteger(s.battleCount)) battleCount = Math.max(0, s.battleCount);
    if (Array.isArray(s.guide?.regions)) guideRegions = new Set(s.guide.regions.filter(x => zoneNames.includes(x)));
    guideCraftedTool = !!s.guide?.craftedTool;
    guideUsedTool = !!s.guide?.usedTool;
  } catch (e) {}
}

function renderGuide() { window.HUD_PANELS?.renderGuide(getSystemCtx()); }
function renderCodex() { window.HUD_PANELS?.renderCodex(getSystemCtx()); }

function progressSnapshot() {
  return {
    pos, stars, bag: bag.map(p => p.id), challengeCount, discoveries: [...discoveries], nextRollPenalty, lap,
    visitedZones: [...visitedZones], materials: { ...materials }, tools: { ...tools },
    shipUnlocked: [...shipUnlocked], shipLoadout: { ...shipLoadout }, battleCount,
    guide: { regions: [...guideRegions], craftedTool: guideCraftedTool, usedTool: guideUsedTool }
  };
}

function loadJourney() {
  try {
    const saved = JSON.parse(readSaveRaw() || "null"), data = saved?.journey || {};
    journey.energy = J.normalizeEnergy(data.energy);
    journey.restUntil = Number.isFinite(data.restUntil) ? Math.min(data.restUntil, Date.now() + J.REST_MS) : 0;
    journey.homeLevel = Number.isInteger(data.homeLevel) ? Math.max(0, Math.min(5, data.homeLevel)) : 0;
    journey.homeStyle = ["teal", "rose", "violet"].includes(data.homeStyle) ? data.homeStyle : "teal";
    const allowedFurniture = new Set(["cat-bed", "reading-chair", "ship-lamp", "hull-sofa"]);
    journey.furniture = Array.isArray(data.furniture) ? data.furniture.filter(id => allowedFurniture.has(id)) : [];
    for (const key of ["saplings", "flowers", "fruits", "planted"]) if (Number.isInteger(data.garden?.[key])) journey.garden[key] = Math.max(0, data.garden[key]);
    if (Array.isArray(data.garden?.plots)) {
      journey.garden.plots = data.garden.plots.slice(0, 6).map((p, idx) => ({
        id: p.id || idx + 1,
        plantedAt: Number.isFinite(p.plantedAt) ? p.plantedAt : Date.now(),
        cycleMs: Number.isFinite(p.cycleMs) ? p.cycleMs : ORCHARD_CYCLE_MS
      }));
    } else if (journey.garden.planted > 0) {
      const n = Math.min(journey.garden.planted, 6);
      journey.garden.plots = Array.from({ length: n }, (_, idx) => ({
        id: Date.now() + idx,
        plantedAt: Date.now() - Math.floor(ORCHARD_CYCLE_MS * 0.4),
        cycleMs: ORCHARD_CYCLE_MS
      }));
    }
    if (data.shipParts && typeof data.shipParts === "object") {
      for (const k of Object.keys(journey.shipParts)) {
        if (Number.isInteger(data.shipParts[k])) journey.shipParts[k] = Math.max(0, data.shipParts[k]);
      }
    }
    if (Number.isInteger(data.islandIntegrity)) journey.islandIntegrity = Math.max(0, Math.min(100, data.islandIntegrity));
    journey.forestVisits = Number.isInteger(data.forestVisits) ? Math.max(0, data.forestVisits) : 0;
    journey.forestSeason = Number.isInteger(data.forestSeason) ? ((data.forestSeason % 4) + 4) % 4 : (journey.forestVisits % 4);
    if (data.forestRun && Number.isInteger(data.forestRun.season) && data.forestRun.season >= 0 && data.forestRun.season < 4) {
      const savedRun = data.forestRun;
      journey.forestRun = {
        season: savedRun.season, phase: savedRun.phase === "active" ? "active" : "prepare",
        gear: Array.isArray(savedRun.gear) ? [...new Set(savedRun.gear.filter(value => value === "blanket" || value === "spray"))] : [],
        loot: Math.max(0, Math.min(5, Number(savedRun.loot) || 0)),
        hits: Math.max(0, Math.min(2, Number(savedRun.hits) || 0)),
        warmth: typeof savedRun.warmth === "number" ? Math.max(0, Math.min(100, savedRun.warmth)) : 100
      };
    }
    journey.goalId = typeof data.goalId === "string" ? data.goalId : "home";
    journey.avoidRareNext = !!data.avoidRareNext;
    journey.restPetted = !!data.restPetted;
    journey.campaignCleared = !!data.campaignCleared; journey.floor1AmbushDone = !!data.floor1AmbushDone;
    journey.mashupBadges = Array.isArray(data.mashupBadges) ? [...new Set(data.mashupBadges.filter(x => typeof x === "string"))] : [];
    shipModules.forEach(m => { if (m.mashupId && journey.mashupBadges.includes(m.mashupId)) shipUnlocked.add(m.id); });
    window.MASHUP_DATA?.hydrateJourney?.(journey, data);
    if (data.speciesShields && typeof data.speciesShields === "object") {
      ["vineBuffer", "seaInsulator", "runePurifier"].forEach(k => { if (Number.isInteger(data.speciesShields[k])) journey.speciesShields[k] = Math.max(0, Math.min(5, data.speciesShields[k])); });
    }
    if (data.slotLevels && typeof data.slotLevels === "object") {
      ["船体", "引擎", "武器", "外挂"].forEach(s => { if (Number.isInteger(data.slotLevels[s])) journey.slotLevels[s] = Math.max(1, Math.min(C.SLOT_UPGRADE_MAX || 10, data.slotLevels[s])); });
    }
    if (data.buffs && typeof data.buffs === "object") {
      journey.buffs.rollBonus = Number.isInteger(data.buffs.rollBonus) ? Math.max(0, data.buffs.rollBonus) : 0;
      journey.buffs.flameShield = !!data.buffs.flameShield;
      journey.buffs.glitchGuard = !!data.buffs.glitchGuard;
      journey.buffs.frostArmor = !!data.buffs.frostArmor;
      journey.buffs.fruitPower = !!data.buffs.fruitPower;
      journey.buffs.bossShieldBreak = Number.isFinite(data.buffs.bossShieldBreak) ? Math.max(0, Math.min(0.8, data.buffs.bossShieldBreak)) : 0;
      journey.buffs.challengeShield = Number.isInteger(data.buffs.challengeShield) ? Math.max(0, data.buffs.challengeShield) : 0;
      journey.buffs.firstStrikeCrit = !!data.buffs.firstStrikeCrit;
      journey.buffs.starOvercharge = !!data.buffs.starOvercharge;
      journey.buffs.overchargeAtk = Number.isInteger(data.buffs.overchargeAtk) ? Math.max(0, data.buffs.overchargeAtk) : 0;
      journey.buffs.pendingLeap = Number.isInteger(data.buffs.pendingLeap) ? Math.max(0, data.buffs.pendingLeap) : 0;
      journey.buffs.doubleLootOnce = !!data.buffs.doubleLootOnce;
      journey.buffs.activeSpeciesShield = ["vineBuffer", "seaInsulator", "runePurifier"].includes(data.buffs.activeSpeciesShield) ? data.buffs.activeSpeciesShield : null;
    }
    if (data.threat && typeof data.threat === "object") {
      const w = Number.isInteger(data.threat.wave) && data.threat.wave >= 1 ? data.threat.wave : 1;
      const ms = Number.isInteger(data.threat.maxSteps) && data.threat.maxSteps >= 3 ? data.threat.maxSteps : getWaveMaxSteps(w);
      const validParts = new Set(Object.keys(shipPartsMeta));
      journey.threat = {
        wave: w,
        maxSteps: ms,
        stepsLeft: Number.isInteger(data.threat.stepsLeft) ? Math.max(0, Math.min(ms, data.threat.stepsLeft)) : ms,
        alertActive: false,
        wins: Number.isInteger(data.threat.wins) ? Math.max(0, data.threat.wins) : 0,
        overdueRolls: Number.isInteger(data.threat.overdueRolls) ? Math.max(0, data.threat.overdueRolls) : 0,
        alienParts: Array.isArray(data.threat.alienParts) ? data.threat.alienParts.filter(k => validParts.has(k)).slice(0, 6) : [],
        stolenWeapons: Array.isArray(data.threat.stolenWeapons) ? [...new Set(data.threat.stolenWeapons.filter(id => shipModules.some(m => m.id === id && m.slot === "武器" && m.id !== "weapon-basic")))].slice(0, 3) : [],
        recraftedWeapons: Array.isArray(data.threat.recraftedWeapons) ? [...new Set(data.threat.recraftedWeapons.filter(id => shipModules.some(m => m.id === id && m.slot === "武器")))] : []
      };
      const lockedSet = new Set(journey.threat.stolenWeapons.filter(id => !journey.threat.recraftedWeapons.includes(id)));
      if (lockedSet.has(shipLoadout.武器)) {
        const alt = shipModules.find(m => m.slot === "武器" && shipUnlocked.has(m.id) && !lockedSet.has(m.id));
        shipLoadout.武器 = alt ? alt.id : "weapon-basic";
      }
    }
    if (data.cards && typeof data.cards === "object") {
      const legacyStep1 = Number.isInteger(data.cards.step1) ? Math.max(0, data.cards.step1) : 0;
      const legacyDash3 = Number.isInteger(data.cards.dash3) ? Math.max(0, data.cards.dash3) : 0;
      const legacyRemote = Number.isInteger(data.cards.remote) ? Math.max(0, data.cards.remote) : 0;
      const hasNew = ["shield", "overdrive", "repair"].some(k => Number.isInteger(data.cards[k]));
      journey.cards.shield = Math.max(0, Math.min(5, Number.isInteger(data.cards.shield) ? data.cards.shield : 1));
      journey.cards.overdrive = Math.max(0, Math.min(5, (Number.isInteger(data.cards.overdrive) ? data.cards.overdrive : (hasNew ? 0 : 1)) + legacyDash3 + legacyRemote));
      journey.cards.repair = Math.max(0, Math.min(5, (Number.isInteger(data.cards.repair) ? data.cards.repair : (hasNew ? 0 : 1)) + legacyStep1));
    }
    if (Array.isArray(data.tileLevels) && data.tileLevels.length === kinds.length) {
      journey.tileLevels = data.tileLevels.map(v => Math.max(1, Math.min(3, Number(v) || 1)));
    }
    if (Array.isArray(data.yardGrid) && data.yardGrid.length === 15) {
      journey.yardGrid = data.yardGrid.map(v => typeof v === "string" ? v : null);
    }
    if (Array.isArray(data.ownedDecors) && data.ownedDecors.length) {
      journey.ownedDecors = [...new Set(data.ownedDecors.filter(v => typeof v === "string"))];
    }
    const validDecorIds = new Set((C.YARD_DECORS || []).map(d => d.id));
    if (Array.isArray(data.yardPlacements)) {
      journey.yardPlacements = data.yardPlacements
        .filter(p => p && validDecorIds.has(p.id) && Number.isFinite(p.x) && Number.isFinite(p.z))
        .map((p, idx) => ({
          uid: typeof p.uid === "string" ? p.uid : `yd-${idx}-${Date.now()}`,
          id: p.id,
          x: Math.max(-3.6, Math.min(3.6, Math.round(p.x / 0.9) * 0.9)),
          z: Math.max(-2.7, Math.min(2.7, Math.round(p.z / 0.9) * 0.9)),
          rot: Number.isFinite(p.rot) ? p.rot : 0
        }));
    } else if (Array.isArray(data.yardGrid)) {
      const migrated = [];
      data.yardGrid.forEach((did, idx) => {
        if (did && validDecorIds.has(did)) {
          const [sx, sz] = DEFAULT_YARD_SPOTS[idx % DEFAULT_YARD_SPOTS.length];
          migrated.push({ uid: `yd-m-${idx}`, id: did, x: sx, z: sz, rot: 0 });
        }
      });
      journey.yardPlacements = migrated;
    }
    if (data.decorStock && typeof data.decorStock === "object") {
      journey.decorStock = {};
      Object.entries(data.decorStock).forEach(([k, v]) => {
        if (validDecorIds.has(k) && Number.isFinite(v)) journey.decorStock[k] = Math.max(0, Math.floor(v));
      });
    } else {
      const stock = {};
      (journey.ownedDecors || []).forEach(id => {
        if (!validDecorIds.has(id)) return;
        const placedCount = journey.yardPlacements.filter(p => p.id === id).length;
        if (placedCount === 0) stock[id] = 1;
      });
      journey.decorStock = stock;
    }
    journey.lastDie = Number.isInteger(data.lastDie) && data.lastDie >= 1 && data.lastDie <= 6 ? data.lastDie : 1;
    journey.lastAdvance = Number.isInteger(data.lastAdvance) ? Math.max(0, Math.min(6, data.lastAdvance)) : 0;
    if (Number.isInteger(data.highestFloor) && data.highestFloor >= 1) {
      journey.highestFloor = data.highestFloor;
      journey.currentFloor = Number.isInteger(data.currentFloor) && data.currentFloor >= 1 ? data.currentFloor : data.highestFloor;
      journey.focusFloor = Number.isInteger(data.focusFloor) && data.focusFloor >= 0 ? data.focusFloor : journey.currentFloor;
      journey.teleportTickets = Number.isInteger(data.teleportTickets) ? Math.max(0, data.teleportTickets) : 2;
      journey.freeDiceRolls = Number.isInteger(data.freeDiceRolls) ? Math.max(0, data.freeDiceRolls) : 1;
      if (data.floorLevels && typeof data.floorLevels === "object") {
        journey.floorLevels = {};
        Object.entries(data.floorLevels).forEach(([fl, lv]) => {
          const n = Number(fl);
          if (Number.isInteger(n) && n >= 1) journey.floorLevels[n] = Math.max(1, Math.min(3, Number(lv) || 1));
        });
      }
    } else {
      // Legacy 15-tile ring migration -> Endless Ascending Sky Tower
      const wins = journey.threat?.wins || 0;
      journey.highestFloor = Math.max(1, wins * 5 + 1);
      journey.currentFloor = journey.highestFloor;
      journey.focusFloor = journey.highestFloor;
      const bonusTp = (journey.cards.step1 || 0) + (journey.cards.dash3 || 0) + (journey.cards.remote || 0);
      journey.teleportTickets = Math.max(2, Math.min(12, bonusTp));
      journey.freeDiceRolls = Math.max(1, wins);
      journey.floorLevels = {};
      (journey.tileLevels || []).forEach((lv, i) => {
        if (lv > 1) journey.floorLevels[i + 1] = lv;
      });
    }
    if (data.baseBuildings && typeof data.baseBuildings === "object") {
      ["forge", "hangar", "greenhouse"].forEach((k) => { if (Number.isInteger(data.baseBuildings[k])) journey.baseBuildings[k] = Math.max(0, Math.min(3, data.baseBuildings[k])); });
    }
    if (data.starTech && typeof data.starTech === "object") journey.starTech = { hpLv: Math.max(0, Number(data.starTech.hpLv) || 0), atkLv: Math.max(0, Number(data.starTech.atkLv) || 0) };
    if (data.exploreLevels && typeof data.exploreLevels === "object") ["森林", "海岸", "遗迹"].forEach((z) => { if (Number.isFinite(data.exploreLevels[z])) journey.exploreLevels[z] = Math.max(1, Math.min(3, Math.floor(data.exploreLevels[z]))); });
    if (data.conqueredPlanets && typeof data.conqueredPlanets === "object") journey.conqueredPlanets = { ...data.conqueredPlanets };
    journey.shipDamaged = !!data.shipDamaged; journey.welcomeClaimed = !!data.welcomeClaimed;
    journey.tutStep = Number.isInteger(data.tutStep) ? data.tutStep : 0;
    journey.tutDone = typeof data.tutDone === "boolean" ? data.tutDone : (battleCount > 0 || (journey.highestFloor || 1) > 1 || !!journey.welcomeClaimed);
    journey.tempMashup = data.tempMashup?.baseId ? data.tempMashup : null;
    if (data.pavilionClaims && typeof data.pavilionClaims === "object") journey.pavilionClaims = { ...data.pavilionClaims };
    if (Array.isArray(data.unlockedPlanets) && data.unlockedPlanets.length) {
      journey.unlockedPlanets = [...new Set(data.unlockedPlanets.map(Number).filter((n) => Number.isInteger(n) && n >= 1))];
    }
    if (data.planetProgress && typeof data.planetProgress === "object") {
      journey.planetProgress = {};
      Object.entries(data.planetProgress).forEach(([k, st]) => {
        const pid = Number(k);
        if (!Number.isInteger(pid) || pid < 1 || !st || typeof st !== "object") return;
        const pSpec = C.getPlanetSpec ? C.getPlanetSpec(pid) : { floors: 15 };
        const hi = Math.max(1, Math.min(pSpec.floors, Number(st.highestFloor) || 1));
        let cf = Array.isArray(st.clearedFloors) ? [...new Set(st.clearedFloors.map(Number))] : null;
        if (!cf) { cf = []; for (let fl = 1; fl < hi; fl++) if (!isCombatFloor(getFloorSpec(fl, pid))) cf.push(fl); }
        journey.planetProgress[pid] = {
          highestFloor: hi,
          currentFloor: Math.max(1, Math.min(pSpec.floors, Number(st.currentFloor) || 1)),
          focusFloor: Math.max(0, Math.min(pSpec.floors, Number(st.focusFloor) || 1)),
          floorLevels: (st.floorLevels && typeof st.floorLevels === "object") ? { ...st.floorLevels } : {},
          clearedBossFloors: Array.isArray(st.clearedBossFloors) ? [...new Set(st.clearedBossFloors.map(Number))] : [],
          clearedFloors: cf
        };
      });
      journey.activePlanetId = Number.isInteger(data.activePlanetId) && data.activePlanetId >= 1 ? data.activePlanetId : 1;
    } else {
      const p1 = C.getPlanetSpec ? C.getPlanetSpec(1) : { floors: 15 };
      const clearedP1 = journey.highestFloor > p1.floors;
      const hi1 = Math.min(p1.floors, journey.highestFloor || 1);
      const cf1 = []; for (let fl = 1; fl < hi1; fl++) if (!isCombatFloor(getFloorSpec(fl, 1))) cf1.push(fl);
      journey.planetProgress = {
        1: {
          highestFloor: hi1,
          currentFloor: Math.min(p1.floors, journey.currentFloor || 1),
          focusFloor: Math.min(p1.floors, journey.focusFloor || 1),
          floorLevels: { ...(journey.floorLevels || {}) },
          clearedBossFloors: clearedP1 ? [5, 10, 15] : [],
          clearedFloors: cf1
        }
      };
      if (clearedP1) {
        journey.conqueredPlanets[1] = { conqueredAt: Date.now() };
        if (!journey.unlockedPlanets.includes(2)) journey.unlockedPlanets.push(2);
        journey.activePlanetId = 2;
        journey.planetProgress[2] = { highestFloor: 1, currentFloor: 1, focusFloor: 1, floorLevels: {}, clearedBossFloors: [], clearedFloors: [] };
      } else {
        journey.activePlanetId = 1;
      }
    }
    syncActivePlanetMirrors();
    pos = Math.max(0, (journey.currentFloor - 1) % kinds.length);
  } catch (e) {}
}

const timeLabel = milliseconds => {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
};

function energyPanel(adStatusKey = null) { window.HUD_PANELS?.energyPanel(getSystemCtx(), adStatusKey); }

function setDie(face) {
  const cube = $("dice-cube");
  if (!cube) return;
  const rotations = { 1: "rotateX(0deg) rotateY(0deg)", 2: "rotateX(0deg) rotateY(-90deg)", 3: "rotateX(0deg) rotateY(-180deg)", 4: "rotateX(0deg) rotateY(90deg)", 5: "rotateX(-90deg) rotateY(0deg)", 6: "rotateX(90deg) rotateY(0deg)" };
  cube.style.setProperty("--die-rotation", rotations[face]);
  cube.dataset.face = face;
  cube.parentElement?.setAttribute("aria-label", t("骰子点数：{face}", { face }));
}

function showRest() { window.TILE_EVENTS?.showRest(getSystemCtx()); }

function getActivePlanet() {
  return C.getPlanetSpec ? C.getPlanetSpec(journey.activePlanetId || 1) : { id: 1, name: "漂流樱云母星", floors: 15, season: 0, emoji: "🌸", color: "#f472b6" };
}

function getPlanetState(pid = journey.activePlanetId || 1) {
  if (!journey.planetProgress || typeof journey.planetProgress !== "object") journey.planetProgress = {};
  if (!journey.planetProgress[pid]) {
    journey.planetProgress[pid] = { highestFloor: 1, currentFloor: 1, focusFloor: 1, floorLevels: {}, clearedBossFloors: [], clearedFloors: [] };
  }
  if (!Array.isArray(journey.planetProgress[pid].clearedFloors)) journey.planetProgress[pid].clearedFloors = [];
  return journey.planetProgress[pid];
}

function syncActivePlanetMirrors() {
  const p = getActivePlanet();
  const st = getPlanetState(p.id);
  st.highestFloor = Math.max(1, Math.min(p.floors, st.highestFloor || 1));
  st.currentFloor = Math.max(1, Math.min(p.floors, st.currentFloor || 1));
  st.focusFloor = Math.max(0, Math.min(p.floors, st.focusFloor ?? st.currentFloor));
  journey.highestFloor = st.highestFloor;
  journey.currentFloor = st.currentFloor;
  journey.focusFloor = st.focusFloor;
  journey.floorLevels = st.floorLevels;
  journey.clearedFloors = st.clearedFloors;
  journey.forestSeason = p.season;
}

function getNextBossFloorForPlanet(pid = journey.activePlanetId || 1) {
  const p = C.getPlanetSpec ? C.getPlanetSpec(pid) : { floors: 15 };
  const st = getPlanetState(pid);
  const f = Math.min(p.floors, Math.max(1, st.highestFloor || 1));
  return Math.min(p.floors, Math.ceil(f / 5) * 5);
}

function getGalaxyBonuses() {
  const out = { hp: 0, mat: 0, atk: 0, shield: 0 };
  Object.keys(journey.conqueredPlanets || {}).forEach((k) => {
    const p = C.getPlanetSpec?.(Number(k));
    if (p?.bonusType && p.bonusType in out) out[p.bonusType] += p.bonusVal || 0;
  });
  return out;
}

function getTotalBaseUpgrades() {
  const bSum = Object.values(journey.baseBuildings || {}).reduce((a, b) => a + (Number(b) || 0), 0);
  const eSum = Object.values(journey.exploreLevels || {}).reduce((a, b) => a + Math.max(0, (Number(b) || 1) - 1), 0);
  return bSum + eSum;
}

function getBaseFacilityBonus() {
  const out = { bonusHp: 0, bonusDamage: 0, bonusShield: 0, bonusEnergy: 0 };
  const b = journey.baseBuildings || {};
  (C.BASE_FACILITIES || []).forEach((fac) => {
    const lv = b[fac.id] || 0;
    const spec = fac.levels?.[lv];
    if (!spec) return;
    out.bonusHp += spec.bonusHp || 0;
    out.bonusDamage += spec.bonusDamage || 0;
    out.bonusShield += spec.bonusShield || 0;
    out.bonusEnergy += spec.bonusEnergy || 0;
  });
  return out;
}

function switchPlanet(pid) {
  const targetId = Math.max(1, Number(pid) || 1);
  if (!journey.unlockedPlanets.includes(targetId)) journey.unlockedPlanets.push(targetId);
  journey.activePlanetId = targetId;
  getPlanetState(targetId);
  syncActivePlanetMirrors();
  const p = getActivePlanet();
  const pName = p.nameParams ? t(p.name, p.nameParams) : t(p.name);
  board();
  renderThreatBar();
  tickJourney();
  saveGame();
  setBoardMessage("🛸 已抵达「{planet}」第 {floor}/{max} 关！", { planet: pName, floor: journey.highestFloor, max: p.floors });
}

function onBossVictory(waveBoss) {
  const p = getActivePlanet();
  const st = getPlanetState(p.id);
  const bFloor = waveBoss?.bossFloor || getNextBossFloorForPlanet(p.id);
  if (!Array.isArray(st.clearedBossFloors)) st.clearedBossFloors = [];
  if (!st.clearedBossFloors.includes(bFloor)) st.clearedBossFloors.push(bFloor);
  markFloorCleared(bFloor, p.id);
  let conqueredPlanet = null;
  if (bFloor >= p.floors) {
    st.highestFloor = p.floors;
    st.currentFloor = p.floors;
    st.focusFloor = p.floors;
    conqueredPlanet = p;
    if (!journey.conqueredPlanets[p.id]) {
      journey.conqueredPlanets[p.id] = { conqueredAt: Date.now() };
    }
    const nextId = p.id + 1;
    if (!journey.unlockedPlanets.includes(nextId)) journey.unlockedPlanets.push(nextId);
  } else {
    st.highestFloor = Math.min(p.floors, Math.max(st.highestFloor || 1, bFloor + 1));
    st.currentFloor = st.highestFloor;
    st.focusFloor = st.highestFloor;
  }
  syncActivePlanetMirrors();
  return { conqueredPlanet, unlockedPlanetId: p.id + 1, nextFloor: st.highestFloor, bossFloor: bFloor };
}

function getHomePerks() {
  const lv = journey.homeLevel || 0;
  const f = new Set(journey.furniture || []);
  const fac = getBaseFacilityBonus();
  const gal = getGalaxyBonuses();
  const st = journey.starTech || { hpLv: 0, atkLv: 0 };
  const sl = C.getSlotUpgradeBonus?.(journey.slotLevels) || { hp: 0, dmg: 0, shield: 0, armor: 0 };
  return {
    bonusHp: (lv >= 5 ? 18 : lv >= 4 ? 14 : lv >= 3 ? 10 : lv >= 2 ? 6 : lv >= 1 ? 4 : 0) + fac.bonusHp + (st.hpLv || 0) * 4 + sl.hp,
    bonusDamage: (lv >= 5 ? 8 : lv >= 4 ? 6 : lv >= 3 ? 4 : lv >= 2 ? 2 : 0) + fac.bonusDamage + gal.atk + (st.atkLv || 0) * 2 + sl.dmg,
    bonusShield: (lv >= 5 ? 8 : lv >= 4 ? 4 : 0) + (f.has("hull-sofa") ? 6 : 0) + fac.bonusShield + gal.shield + sl.shield,
    bonusArmor: sl.armor || 0,
    bonusEnergy: (lv >= 5 ? 20 : lv >= 3 ? 15 : 0) + (f.has("ship-lamp") ? 15 : 0) + fac.bonusEnergy,
    fastWake: f.has("cat-bed"),
    lapBonusCard: f.has("reading-chair"),
    bossIntel: f.has("ship-lamp")
  };
}

function getCurrentBoss() {
  const p = getActivePlanet(), bossFloor = getNextBossFloorForPlanet(p.id);
  const base = window.BATTLE_SCENE?.getBossForPlanetFloor ? window.BATTLE_SCENE.getBossForPlanetFloor(p.id, bossFloor) : (() => { const w = Math.ceil(bossFloor / 5), b = FALLBACK_BOSSES[(p.id + w - 2) % FALLBACK_BOSSES.length], ps = 1 + (p.id - 1) * 0.32, fs = 1 + Math.max(0, bossFloor - 5) * 0.055; return { ...b, hp: Math.round(b.hp * ps * fs), shield: Math.round(b.shield * ps * fs), attack: Math.round(b.attack * (1 + (p.id - 1) * 0.18) * (1 + Math.max(0, bossFloor - 5) * 0.025)), wave: w, bossFloor, difficulty: "normal", difficultyLabel: "普通星舰", difficultyIcon: "🟢", rewardParts: 1 }; })();
  return window.PLAY_EXPERIENCE.profile({ ...base, alienParts: [], stolenWeapons: [] });
}

function grantAlienVictoryPart() {
  if (!Array.isArray(journey.threat.alienParts)) journey.threat.alienParts = [];
  const keys = ["plasmaCore", "titaniumPlate", "warpCoil", "alloyBeam"];
  const ownedKey = keys.find(k => (journey.shipParts[k] || 0) > 0);
  let partKey = ownedKey;
  let stolenFromPlayer = false;
  if (ownedKey) {
    journey.shipParts[ownedKey]--;
    stolenFromPlayer = true;
  } else {
    partKey = keys[((journey.threat?.wave || 1) - 1) % keys.length];
  }
  if (journey.threat.alienParts.length < 6) {
    journey.threat.alienParts.push(partKey);
  }
  const effect = C.ALIEN_PART_EFFECTS?.[partKey] || { label: "战力强化" };
  return { partKey, stolenFromPlayer, effect };
}

function grantTacticalCard(preferredId = null) {
  const card = (preferredId && TACTICAL_CARDS.find(c => c.id === preferredId))
    || TACTICAL_CARDS[Math.floor(Math.random() * TACTICAL_CARDS.length)];
  journey.cards[card.id] = Math.min(5, (journey.cards[card.id] || 0) + 1);
  renderTacticalCards();
  saveGame();
  return card;
}

const getProsperityBonus = () => Math.floor((window.HOME_SYSTEM?.getYardProsperity(journey) || 0) / 20);
const getIslandMaxHp = () => (homes[journey.homeLevel || 0]?.maxHp || 100) + getProsperityBonus() * 5 + getGalaxyBonuses().hp;
const getIslandArmor = () => (journey.homeLevel || 0) * 2 + getProsperityBonus();
const getFloorSpec = (floor = journey.currentFloor || 1, planetId = journey.activePlanetId || 1) => C.getFloorSpec
  ? C.getFloorSpec(floor, planetId)
  : { planetId, maxFloors: 15, floor, tier: 1, step: 1, season: 0, skyName: "漂流樱云母星", kind: "补给岛", zone: "森林", icon: "💎", isInstant: true, isBoss: false };
const getFloorZone = (floor = journey.currentFloor || 1) => getFloorSpec(floor).zone;
const isCombatFloor = (sp) => C.isCombatFloor ? C.isCombatFloor(sp) : !!(sp && (sp.isBoss || sp.kind === "敌机巡逻" || sp.kind === "精英护航"));
const isFloorCleared = (f, pid = journey.activePlanetId || 1) => getPlanetState(pid).clearedFloors.includes(Number(f));
const markFloorCleared = (f, pid = journey.activePlanetId || 1) => { const st = getPlanetState(pid); if (!st.clearedFloors.includes(f)) st.clearedFloors.push(f); };
const getTileLevel = (floorOrIdx) => {
  const f = Math.max(1, Number(floorOrIdx) || 1);
  return Math.max(1, Math.min(3, journey.floorLevels?.[f] || 1));
};
const getTileNextUpgrade = (floorNum) => {
  const f = Math.max(1, Number(floorNum) || 1);
  const curLv = getTileLevel(f);
  if (curLv >= 3) return null;
  const targetLv = curLv + 1;
  const spec = tileUpgrades[targetLv];
  const fSpec = getFloorSpec(f);
  const z = fSpec.zone;
  const zoneMat = ({ 森林: "木料", 海岸: "导线", 遗迹: "齿轮" })[z] || "木料";
  const partKey = (spec.partCount || 0) > 0
    ? (fSpec.kind === "物品关" || fSpec.kind === "工坊关" ? "plasmaCore" : ({ 森林: "alloyBeam", 海岸: "warpCoil", 遗迹: "titaniumPlate" })[z] || "alloyBeam")
    : null;
  return {
    targetLv,
    stars: spec.stars,
    matName: zoneMat,
    matCount: spec.matCount,
    partKey,
    partCount: spec.partCount || 0,
    reqHomeLevel: spec.reqHomeLevel || 0,
    bonusStars: spec.bonusStars || 0,
    bonusMat: spec.bonusMat || 0,
    label: spec.label
  };
};
function upgradeTileAt(floorNum) {
  const f = Math.max(1, Number(floorNum) || 1);
  const up = getTileNextUpgrade(f);
  if (!up) return false;
  if ((journey.homeLevel || 0) < up.reqHomeLevel) return false;
  if (stars < up.stars || (up.matCount > 0 && materials[up.matName] < up.matCount)) return false;
  if (up.partKey && (journey.shipParts[up.partKey] || 0) < (up.partCount || 1)) return false;
  sfx("victory"); sdk?.happytime?.();
  stars -= up.stars;
  if (up.matCount > 0) materials[up.matName] -= up.matCount;
  if (up.partKey) journey.shipParts[up.partKey] -= (up.partCount || 1);
  if (!journey.floorLevels || typeof journey.floorLevels !== "object") journey.floorLevels = {};
  journey.floorLevels[f] = up.targetLv;
  if (up.bonusStars > 0) stars += up.bonusStars;
  if (up.bonusMat > 0) materials[up.matName] += up.bonusMat;
  $("star-count").textContent = stars;
  pendingIslandEffect = "upgrade-glow";
  window.ISLAND_MAP?.playFloorBurst?.(f, `⬆️ +${up.bonusStars}★ +${up.bonusMat}${t(up.matName)}`, "#fde047");
  renderInventory(); board(); saveGame();
  return true;
}
const getIslandCurHp = () => {
  const maxHp = getIslandMaxHp();
  return Math.max(0, Math.min(maxHp, Math.round((journey.islandIntegrity / 100) * maxHp)));
};
const getSiegeDamage = () => Math.max(8, ((journey.threat?.wave || 1) <= 1 ? 15 : 20) + getAlienPartBonus().siege - getIslandArmor());
const getEffectiveSiegeDamage = () => {
  const raw = getSiegeDamage();
  const shielded = !!journey.buffs.glitchGuard;
  const dmg = shielded ? Math.max(2, Math.round(raw * 0.3)) : raw;
  return { raw, dmg, shielded };
};
const getCurrentChapter = () => {
  const w = journey.threat?.wave || 1;
  return CHAPTERS[Math.min(CHAPTERS.length - 1, Math.max(0, w - 1))];
};
const getActiveTileCount = () => Math.max(journey.highestFloor || 1, 5);
const getUnlockStage = () => {
  if (previewMode || (journey.highestFloor || 1) >= 10 || (journey.threat?.wins || 0) >= 2) return 3;
  if ((journey.highestFloor || 1) >= 4 || (journey.threat?.wins || 0) >= 1 || (journey.homeLevel || 0) >= 1) return 2;
  return 1;
};

function getPlayerCombatPower(targetBoss = getCurrentBoss()) {
  const hull = shipModules.find(m => m.id === shipLoadout.船体) || shipModules[0];
  const engine = shipModules.find(m => m.id === shipLoadout.引擎) || shipModules[3];
  const weapon = shipModules.find(m => m.id === shipLoadout.武器) || shipModules[6];
  const gadget = shipLoadout.外挂 ? shipModules.find(m => m.id === shipLoadout.外挂) : null;
  const boss = targetBoss || {};
  const em = C.ELEMENT_META || {};
  const wCounters = !!boss.type && (weapon.type === boss.weak || em[weapon.type]?.counters === boss.type);
  const wWeak = !!boss.type && em[boss.type]?.counters === weapon.type;
  const gCounters = !!boss.type && gadget && (gadget.type === boss.weak || em[gadget.type]?.counters === boss.type);
  const perks = getHomePerks(), b = journey.buffs || {};
  const weaponAtk = (weapon.damage + perks.bonusDamage + (b.overchargeAtk || 0) + (b.fruitPower ? 4 : 0)) * (wCounters ? 1.5 : wWeak ? 0.65 : 1);
  return Math.round(
    (hull.hp + perks.bonusHp) * 0.42 + (hull.armor + (perks.bonusArmor || 0)) * 1.85 +
    engine.speed * 1.45 + perks.bonusShield * 0.85 + weaponAtk * 1.42 +
    (gadget ? (gCounters ? 18 : 7) : 0) + (b.bossShieldBreak ? 6 : 0) + (b.challengeShield ? 5 : 0) + (b.glitchGuard ? 6 : 0) + (b.firstStrikeCrit ? 5 : 0)
  );
}

function getBossCombatPower(boss) {
  return Math.round(boss.hp * 0.5 + boss.shield * 0.75 + boss.attack * 1.8);
}

function showIslandCrash() { window.HUD_PANELS?.showIslandCrash(getSystemCtx()); }

function getIdleBoardHint() {
  const h = journey.highestFloor || 1;
  const fSpec = getFloorSpec(h);
  const boss = getCurrentBoss();
  const myPwr = getPlayerCombatPower();
  const bossPwr = getBossCombatPower(boss);
  if (teleportMode) {
    return { key: "🌀 传送模式：点击立体塔上任意一层（或下方楼层按钮）免体力直达！", params: {} };
  }
  if (fSpec.isBoss) {
    return { key: "🛸 已抵近第 {floor} 层守门母舰「{boss}」（战力 {myPwr}/{bossPwr}），准备好了就迎战！", params: { floor: h, boss: boss.name, myPwr, bossPwr } };
  }
  return { key: "☁️ 第 {tier} 天域「{sky}」· 前方第 {floor} 层「{kind}」，点击下方按钮向上攀登！", params: { tier: fSpec.tier, sky: fSpec.skyName, floor: h, kind: fSpec.kind } };
}

function renderThreatBar() { window.HUD_PANELS?.renderThreatBar(getSystemCtx()); }
function renderRemotePicker() { window.HUD_PANELS?.renderRemotePicker(getSystemCtx()); }
function renderTacticalCards() { window.HUD_PANELS?.renderTacticalCards(getSystemCtx()); }

function playTacticalCard(cardId) { return window.HUD_PANELS?.playTacticalCard?.(getSystemCtx(), cardId); }
function playShieldCard() { return playTacticalCard("shield"); }

function advanceThreatAfterTurn() {
  renderThreatBar();
}

function renderGoal() { window.HUD_PANELS?.renderGoal(getSystemCtx()); }

function closeEventOverlay() {
  window.FEATURE_PROGRESS?.leave();
  salvageView?.dispose?.(); salvageView = null;
  regionView?.dispose?.(); regionView = null;
  forestView?.dispose?.(); forestView = null;
  mashupStage?.dispose?.(); mashupStage = null;
  faultView?.dispose?.(); faultView = null;
  decorView?.dispose?.(); decorView = null;
  baseHubView?.dispose?.(); baseHubView = null;
  sdk?.gameplayStop?.();
  window.AUDIO_MANAGER?.setBgmScene?.("island");
  $("event-card").hidden = true; $("event-card").dataset.kind = "";
  $("event-card").classList.remove("is-fullscreen-3d", "is-workshop-3d", "is-hangar-3d");
  $("event-content").innerHTML = "";
  activeEventRefresh = null;
  selected = null; saveGame(); tickJourney();
  if (pendingIslandEffect) {
    const fx = pendingIslandEffect;
    pendingIslandEffect = null;
    window.ISLAND_MAP?.playEffect?.(fx);
  }
  window.TUTORIAL_SPOTLIGHT?.onIslandState?.({ highestFloor: journey.highestFloor || 1, eventOpen: false });
}

function returnToOrigin() {
  const back = returnBaseTab;
  returnBaseTab = null;
  closeEventOverlay();
  if (back) openBaseHub3D(back === "hub" ? null : back);
  else {
    const idleHint = getIdleBoardHint();
    setBoardMessage(idleHint.key, idleHint.params);
  }
}

function locateResource(resKey) { return window.HUD_PANELS?.locateResource?.(getSystemCtx(), resKey); }

function getSystemCtx() {
  return {
    t, sfx, sdk, C, D, J, $, resolveParams, timeLabel,
    getStars: () => stars,
    addStars: (n) => { stars = Math.max(0, stars + n); $("star-count").textContent = stars; },
    getPos: () => pos,
    getLap: () => lap,
    getKinds: () => kinds,
    zoneAt,
    getFloorSpec, getFloorZone, isCombatFloor, isFloorCleared,
    getActiveFloorNum: () => activeFloorNum, setActiveFloorNum: (f) => { activeFloorNum = f; },
    climbFloor, panTower, openHomeDiceArcade,
    getTeleportMode: () => teleportMode, setTeleportMode: (v) => { teleportMode = !!v; board(); },
    getJourney: () => journey, getMaterials: () => materials, getTools: () => tools, getBag: () => bag,
    getDiscoveries: () => discoveries, getShipUnlocked: () => shipUnlocked, getShipLoadout: () => shipLoadout,
    getBattleCount: () => battleCount, incBattleCount: () => { battleCount++; },
    getCodexTab: () => codexTab, setCodexTab: (tab) => { codexTab = tab; },
    getGuideState: () => ({ regions: guideRegions, craftedTool: guideCraftedTool, usedTool: guideUsedTool }),
    addGuideRegion: (r) => { guideRegions.add(r); },
    setGuideCraftedTool: (v) => { guideCraftedTool = !!v; }, setGuideUsedTool: (v) => { guideUsedTool = !!v; },
    getChallengeCount: () => challengeCount, incChallengeCount: () => challengeCount++,
    setNextRollPenalty: (n) => { nextRollPenalty = n; }, getIsMoving: () => isMoving,
    getRemotePickerOpen: () => remotePickerOpen, setRemotePickerOpen: (v) => { remotePickerOpen = !!v; },
    setTileTipIndex: (i) => { tileTipIndex = i; }, getPreviewMode: () => previewMode, enterPreviewTile,
    setDiscoveryState: (s) => { discoveryState = s; }, refreshDiscoveryText,
    getResName, getResCount, spendResCost, formatCost, formatMissingCost, formatMissingItems,
    getHomePerks, getIslandMaxHp, getIslandCurHp, getIslandArmor, getCurrentBoss,
    getAlienPartBonus, grantAlienVictoryPart, openHomeDecor3D, syncHomeRipeBadge,
    getActivePlanet, getPlanetState, getNextBossFloorForPlanet, switchPlanet, onBossVictory, getGalaxyBonuses, getTotalBaseUpgrades,
    openBaseHub3D, openWorkshopForModule,
    showPlanetConqueredModal: (planet) => window.HUD_PANELS?.showPlanetConqueredModal?.(getSystemCtx(), planet),
    getTileLevel, getTileNextUpgrade, formatTileUpgradeCost, canAffordTileUpgrade, upgradeTileAt,
    getPlayerCombatPower, getBossCombatPower, getUnlockStage, getCurrentChapter, getActiveTileCount, getWaveMaxSteps,
    grantTacticalCard, renderInventory, renderGuide, renderCodex, renderTacticalCards, board, tickJourney, saveGame,
    finish, closeEventOverlay, returnToOrigin, getReturnBaseTab: () => returnBaseTab, setReturnBaseTab: (tab) => { returnBaseTab = tab || null; },
    advanceThreatAfterTurn, playTacticalCard, playShieldCard, open,
    setActiveEventRefresh: (fn) => { activeEventRefresh = fn; }, refreshCurrentEvent: () => activeEventRefresh?.(), setPendingIslandEffect: (fx) => { pendingIslandEffect = fx; },
    locateResource, setBoardMessage, getIdleBoardHint, showIslandCrash, runLeap,
    setMashupStage: (s) => { mashupStage = s; }, getMashupStage: () => mashupStage, recordDailyAction: () => { journey.energy = J.recordDailyAction(journey.energy); if (getHomePerks().fastWake && journey.energy.rolls % 3 === 0) journey.energy = J.addEnergy(journey.energy, 1); tickJourney(); saveGame(); },
    consumeBattleEnergy: () => { if (journey.buffs?.pendingTeleportBattle) { journey.buffs.pendingTeleportBattle = false; journey.energy = J.recordDailyAction(journey.energy); tickJourney(); return true; } const sp = J.spendEnergy(journey.energy); journey.energy = sp.state; if (!sp.ok) { sfx("error"); energyPanel(); $("energy-dialog").showModal(); tickJourney(); return false; } journey.energy = J.recordDailyAction(journey.energy); if (getHomePerks().fastWake && journey.energy.rolls % 3 === 0) journey.energy = J.addEnergy(journey.energy, 1); tickJourney(); saveGame(); return true; },
    getRestView: () => restView, setRestView: (v) => { restView = v; },
    getForestView: () => forestView, setForestView: (v) => { forestView = v; },
    getRegionView: () => regionView, setRegionView: (v) => { regionView = v; },
    getSalvageView: () => salvageView, setSalvageView: (v) => { salvageView = v; },
    setFaultView: (v) => { faultView = v; },
    claimWelcomeGift: () => {
      if (journey.welcomeClaimed) return;
      journey.welcomeClaimed = true; stars += 12; materials.木料 += 4; materials.导线 += 3; materials.齿轮 += 3;
      journey.cards.shield = Math.min(5, (journey.cards.shield || 0) + 1);
      $("star-count").textContent = stars; sfx("victory"); renderInventory(); board(); saveGame();
    },
    performHardReset: () => { window.FEATURE_PROGRESS?.reset(); window.PLAY_EXPERIENCE?.reset(); isResetting = true; sdk?.removeCloudData ? sdk.removeCloudData(SAVE_KEY) : localStorage.removeItem(SAVE_KEY); location.reload(); }
  };
}

function openHomeDiceArcade() {
  if (!window.TILE_EVENTS && window.__SUBSCENES_READY__) {
    return window.__SUBSCENES_READY__.then(() => openHomeDiceArcade());
  }
  window.TILE_EVENTS?.showHomeDiceArcade?.(getSystemCtx());
}

function openHomeDecor3D(returnToHome = true) {
  if (!window.FEATURE_PROGRESS.require(getSystemCtx(), "plaza")) return;
  if (!window.HOME_DECOR_3D && window.__SUBSCENES_READY__) {
    return window.__SUBSCENES_READY__.then(() => openHomeDecor3D(returnToHome));
  }
  const card = $("event-card");
  decorView?.dispose?.(); decorView = null;
  card.hidden = false;
  card.dataset.kind = "家园装扮";
  card.classList.add("is-fullscreen-3d");
  card.classList.remove("is-workshop-3d");
  $("event-type").textContent = t("庭院装扮");
  $("event-title").textContent = t("庭院装扮");
  $("event-description").textContent = "";
  $("finish-event").hidden = true;
  document.querySelectorAll(".replay-levels,.challenge-skip,.tile-upgrade-bar").forEach(x => x.remove());
  sdk?.gameplayStart?.();
  window.AUDIO_MANAGER?.setBgmScene?.("island");
  activeEventRefresh = () => decorView?.refreshLang?.();
  decorView = window.HOME_DECOR_3D?.mount({
    container: $("event-content"),
    journey,
    materials,
    getStars: () => stars,
    addStars: (n) => { stars = Math.max(0, stars + n); $("star-count").textContent = stars; },
    spendResCost,
    getResCount,
    formatCost,
    formatMissingItems,
    onUpdate: () => {
      renderInventory();
      board();
      saveGame();
    },
    onClose: () => {
      decorView = null;
      card.classList.remove("is-fullscreen-3d");
      renderInventory();
      board();
      saveGame();
      if (returnToHome || returnBaseTab) {
        const back = returnBaseTab;
        returnBaseTab = null;
        openBaseHub3D(back && back !== "hub" ? back : null);
      } else {
        closeEventOverlay();
      }
    }
  });
  window.FEATURE_PROGRESS.enter("plaza");
}

function openBaseHub3D(initialTab = "command") {
  const locks = window.HUD_PANELS?.getFeatureLocks?.(journey, previewMode);
  if (locks && !locks.base) {
    if (!$("event-card").hidden) closeEventOverlay();
    sfx("error");
    setBoardMessage("🔒 第 3 关起开放星际基地与制造工坊！");
    return;
  }
  if (!window.BASE_HUB_3D && window.__SUBSCENES_READY__) {
    return window.__SUBSCENES_READY__.then(() => openBaseHub3D(initialTab));
  }
  if (!window.BASE_HUB_3D) {
    showHome(true);
    return;
  }
  const card = $("event-card");
  journey.ftueBaseSeen = true;
  baseHubView?.dispose?.(); baseHubView = null;
  decorView?.dispose?.(); decorView = null;
  card.hidden = false;
  card.dataset.kind = "家园";
  card.classList.add("is-fullscreen-3d");
  card.classList.remove("is-workshop-3d");
  $("event-type").textContent = t("星际基地");
  $("event-title").textContent = t("星际基地");
  $("event-description").textContent = "";
  $("finish-event").hidden = true;
  document.querySelectorAll(".replay-levels,.challenge-skip,.tile-upgrade-bar").forEach(x => x.remove());
  sdk?.gameplayStop?.();
  window.AUDIO_MANAGER?.setBgmScene?.("island");
  activeEventRefresh = () => baseHubView?.refreshLang?.();
  baseHubView = window.BASE_HUB_3D.mount({
    container: $("event-content"),
    ctx: getSystemCtx(),
    initialTab,
    onClose: (res) => {
      baseHubView?.dispose?.(); baseHubView = null;
      card.classList.remove("is-fullscreen-3d");
      closeEventOverlay();
      board(); saveGame();
      if (res?.nextAction) res.nextAction();
    }
  });
}

function openWorkshopForModule(moduleId = null) {
  if (!window.FEATURE_PROGRESS.require(getSystemCtx(), "base")) return;
  if (!window.SHIP_WORKSHOP && window.__SUBSCENES_READY__) {
    return window.__SUBSCENES_READY__.then(() => openWorkshopForModule(moduleId));
  }
  open("工坊关", 0, { focusModuleId: moduleId });
}

function showHome(_canBuild = true, homeFb = null, decorFb = null, orchardFb = null) {
  if (window.BASE_HUB_3D) { openBaseHub3D(null); return; }
  window.HOME_SYSTEM?.showHome(getSystemCtx(), homeFb, decorFb, orchardFb);
}

function tickJourney() {
  window.FEATURE_PROGRESS?.tick();
  if (sdk?.isPaused?.()) {
    $("roll-button").disabled = true;
    return;
  }
  const previous = journey.energy;
  journey.energy = J.normalizeEnergy(previous);
  if (previous.value !== journey.energy.value || previous.day !== journey.energy.day) {
    saveGame();
    if ($("energy-dialog").open) energyPanel();
  }
  $("energy-count").textContent = journey.energy.value;
  renderGoal();
  renderThreatBar();
  renderTacticalCards();
  syncHomeRipeBadge();
  const rest = Math.max(0, journey.restUntil - Date.now());
  const rollBtn = $("roll-button");
  rollBtn.disabled = isMoving || rest > 0 || journey.energy.value === 0;
  const p = getActivePlanet();
  const hFloor = journey.highestFloor || 1;
  const hSpec = getFloorSpec(hFloor, p.id);
  rollBtn.classList.toggle("is-siege", false);
  rollBtn.classList.toggle("is-shielded", false);
  const flSp = (hSpec.combatMode === "skirmish" || hSpec.combatMode === "elite") ? C.getFloorEnemySpecies?.(p.id, hFloor) : null;
  rollBtn.textContent = rest > 0
    ? t("休息 {time}", { time: timeLabel(rest) })
    : journey.energy.value === 0 ? t("体力不足")
    : hSpec.isBoss ? t("🛸 迎战第{floor}层首领", { floor: hFloor })
    : flSp ? t("🚀 攀登第 {floor} 层 · {icon}{label} · ⚡1", { floor: hFloor, icon: flSp.elemIcon, label: t(hSpec.combatMode === "elite" ? "精英" : "巡逻") })
    : t("🚀 攀登第 {floor} 层 · ⚡1", { floor: hFloor });
  setDiceResult("{emoji} {sky} · 第 {floor}/{max} 关 ({kind})", { emoji: p.emoji, sky: p.nameParams ? t(p.name, p.nameParams) : p.name, floor: hFloor, max: p.floors, kind: hSpec.kind });
  if ($("energy-dialog").open) {
    const clock = $("recovery-clock");
    if (clock) clock.textContent = journey.energy.value >= J.CAP ? t("体力已满") : t("下一点体力：{time}", { time: timeLabel(J.remaining(journey.energy)) });
    const number = document.querySelector(".energy-total b");
    if (number) number.textContent = journey.energy.value;
  }
  if ($("event-card").dataset.kind === "悠闲格" && !$("event-card").hidden) {
    $("rest-countdown").textContent = rest ? t("距离休息结束 {time}", { time: timeLabel(rest) }) : t("休息结束，小修又精神起来了。");
    $("finish-event").disabled = rest > 0;
    $("finish-event").textContent = t(rest ? "休息中…" : "休息好了，继续冒险");
  }
  if ($("event-card").dataset.kind === "家园" && !$("event-card").hidden) {
    const now = Date.now();
    (journey.garden.plots || []).forEach(p => {
      const el = document.querySelector('.orchard-plot-clock[data-plot-id="' + p.id + '"]');
      if (el) {
        const st = window.HOME_SYSTEM.orchardPlotStatus(p, now);
        el.textContent = st.mature ? t("可收获！") : t("成熟倒计时：{time}", { time: timeLabel(st.remain) });
      }
    });
  }
}

const pause = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

function triggerInstantFloor(fSpec) {
  const f = fSpec.floor;
  const matName = ({ 森林: "木料", 海岸: "导线", 遗迹: "齿轮" })[fSpec.zone] || "木料";

  if (fSpec.kind === "炮台岛") {
    const gainStars = 2;
    stars += gainStars;
    $("star-count").textContent = stars;
    journey.buffs.bossShieldBreak = Math.min(0.75, (journey.buffs.bossShieldBreak || 0) + 0.30);
    sfx("shield");
    window.ISLAND_MAP?.playEffect?.("turret-beam", f);
    window.ISLAND_MAP?.playFloorBurst?.(f, t("⚡ 轰击敌舰! 护盾-30% +{stars}★", { stars: gainStars }), "#38bdf8");
    setBoardMessage("⚡ 轨道支援主炮齐射！已轰碎下场首领 30% 初始护盾，收获 +{stars} 星！", { floor: f, stars: gainStars });
  } else {
    const galMat = getGalaxyBonuses().mat || 0;
    const gainStars = 2 + Math.floor(fSpec.tier / 2);
    const gainMats = 2 + galMat;
    stars += gainStars;
    materials[matName] += gainMats;
    $("star-count").textContent = stars;
    sfx("victory");
    sdk?.happytime?.();
    window.ISLAND_MAP?.playEffect?.("upgrade-glow");
    window.ISLAND_MAP?.playFloorBurst?.(f, `💎 +${gainStars}★ +${gainMats}${t(matName)}`, "#fde047");
    setBoardMessage("💎 第 {floor} 层补给直收！获得 +{stars} 星与 {item} ×{cnt}。", { floor: f, stars: gainStars, item: matName, cnt: gainMats });
  }
  const p = getActivePlanet();
  const st = getPlanetState(p.id);
  markFloorCleared(f, p.id);
  if (f >= st.highestFloor && f < p.floors) {
    st.highestFloor = f + 1;
    st.focusFloor = st.highestFloor;
    if (st.highestFloor % 3 === 1 && st.highestFloor > 1) {
      journey.freeDiceRolls = Math.min(5, (journey.freeDiceRolls || 0) + 1);
    }
    syncActivePlanetMirrors();
  }
  renderInventory();
  board();
  tickJourney();
  saveGame();
}

async function climbFloor(floorNum, { useTeleport = false } = {}) {
  if (sdk?.isPaused?.() || isMoving || !$("event-card").hidden || journey.restUntil > Date.now()) return;
  returnBaseTab = null;
  const p = getActivePlanet();
  const st = getPlanetState(p.id);
  const f = Math.max(1, Math.min(p.floors, Math.floor(Number(floorNum) || 1)));
  const fSpec = getFloorSpec(f, p.id);
  if (!isCombatFloor(fSpec) && isFloorCleared(f, p.id)) {
    sfx("error");
    setBoardMessage("✅ 第 {floor} 层已通过！如需继续采集材料，可前往基地「野外探险」或重战战斗层。", { floor: f });
    return;
  }
  journey.buffs.pendingTeleportBattle = !!(useTeleport && isCombatFloor(fSpec));
  if (useTeleport) {
    if ((journey.teleportTickets || 0) <= 0 || f > (st.highestFloor || 1)) { sfx("error"); return; }
    journey.teleportTickets--;
    if (isCombatFloor(fSpec)) journey.buffs.doubleLootOnce = true;
    teleportMode = false; remotePickerOpen = false; sfx("shield");
  } else {
    if (f > (st.highestFloor || 1)) return;
    const deferEnergy = !fSpec.isBoss && isCombatFloor(fSpec);
    if (deferEnergy) {
      journey.energy = J.normalizeEnergy(journey.energy);
      if (journey.energy.value < 1) { sfx("error"); sdk?.gameplayStop?.(); energyPanel(); $("energy-dialog").showModal(); tickJourney(); return; }
    } else if (!fSpec.isBoss) {
      const spent = J.spendEnergy(journey.energy); journey.energy = spent.state;
      if (!spent.ok) { sfx("error"); sdk?.gameplayStop?.(); energyPanel(); $("energy-dialog").showModal(); tickJourney(); return; }
      journey.energy = J.recordDailyAction(journey.energy);
      if (getHomePerks().fastWake && journey.energy.rolls % 3 === 0) journey.energy = J.addEnergy(journey.energy, 1);
    }
    sfx("step");
  }
  isMoving = true;
  sdk?.gameplayStart?.();
  try {
    st.currentFloor = f;
    st.focusFloor = f;
    syncActivePlanetMirrors();
    activeFloorNum = f;
    pos = (f - 1) % kinds.length;
    board();
    await pause(window.ISLAND_MAP?.stepDuration || 320);
    if (useTeleport) window.ISLAND_MAP?.playFloorBurst?.(f, "🌀 " + t("传送直达!"), "#7dd3fc");
    board();
    if (journey.islandIntegrity <= 0) {
      showIslandCrash();
      saveGame();
      return;
    }
    if (fSpec.isInstant) {
      triggerInstantFloor(fSpec);
    } else if (fSpec.isBoss) {
      open("飞船工坊", f);
    } else {
      open(fSpec.kind, f);
    }
    saveGame();
  } finally {
    isMoving = false;
    tickJourney();
  }
}

function panTower(deltaFloors) {
  const p = getActivePlanet();
  const st = getPlanetState(p.id);
  st.focusFloor = Math.max(0, Math.min(p.floors, (st.focusFloor ?? st.currentFloor ?? 1) + deltaFloors));
  syncActivePlanetMirrors();
  window.ISLAND_MAP?.focusFloor?.(journey.focusFloor);
  saveGame();
}

async function runLeap(steps) {
  const target = (journey.highestFloor || 1) + Math.max(1, Number(steps) || 2);
  journey.highestFloor = Math.max(journey.highestFloor || 1, target);
  await climbFloor(target, { useTeleport: false });
}

function zoneAt(i) {
  if (Number.isInteger(i) && i >= 0 && i < zoneNames.length) return zoneNames[i];
  return getFloorZone(journey.currentFloor || 1);
}

function renderInventory() { window.HUD_PANELS?.renderInventory(getSystemCtx()); }

function syncHomeRipeBadge() {
  const btn = $("home-button");
  if (!btn) return;
  const now = Date.now();
  const ripeCount = (journey.garden?.plots || []).filter(p => now - p.plantedAt >= (p.cycleMs || ORCHARD_CYCLE_MS)).length;
  let badge = btn.querySelector(".home-ripe-badge");
  if (ripeCount > 0) {
    if (!badge) {
      badge = document.createElement("span");
      badge.className = "home-ripe-badge";
      btn.appendChild(badge);
    }
    badge.textContent = "🍎 " + ripeCount;
    badge.title = t("果园有 {n} 株果实已成熟可采摘", { n: ripeCount });
  } else if (badge) {
    badge.remove();
  }
}

function exploreRegion(forcedZone = null) { window.AUDIO_MANAGER?.setBgmScene?.("explore"); return window.TILE_EVENTS?.exploreRegion(getSystemCtx(), forcedZone); }

// The map scene and its movement animation live in the dedicated island-map module.
function board() {
  const map = $("board");
  const animate = map.dataset.ready === "1";
  const now = Date.now();
  const matureTrees = (journey.garden.plots || []).filter(p => now - p.plantedAt >= (p.cycleMs || ORCHARD_CYCLE_MS)).length;
  const th = journey.threat;
  const boss = getCurrentBoss();
  const threatRatio = th.alertActive ? 1 : Math.max(0, Math.min(1, (th.maxSteps - th.stepsLeft) / Math.max(1, th.maxSteps)));
  const p = getActivePlanet();
  const st = getPlanetState(p.id);
  const curF = st.currentFloor || 1;
  const fSpec = getFloorSpec(st.highestFloor || 1, p.id);
  window.ISLAND_MAP.render(map, {
    kinds, icons, zoneAt,
    planetId: p.id,
    maxFloors: p.floors,
    currentFloor: curF,
    highestFloor: st.highestFloor || 1,
    focusFloor: st.focusFloor ?? curF,
    floorLevels: st.floorLevels || {},
    clearedFloors: [...(st.clearedFloors || []), ...(st.clearedBossFloors || [])],
    baseUpgradesCount: getTotalBaseUpgrades(),
    getFloorSpec,
    teleportMode,
    animate,
    homeLevel: journey.homeLevel, homeStyle: journey.homeStyle,
    furniture: journey.furniture, gardenTrees: Math.max(journey.garden.planted, (journey.garden.plots || []).length),
    islandIntegrity: journey.islandIntegrity, matureTrees,
    yardDecors: journey.yardGrid,
    yardPlacements: journey.yardPlacements,
    season: p.season ?? fSpec.season, planetCleared: !!(journey.conqueredPlanets?.[p.id] || st.cleared),
    threatWave: th.wave, threatRatio, threatAlert: !!th.alertActive, threatColor: boss.domeColor || "#a855f7", bossSprite: boss.sprite || "boss_gravity"
  });
  renderThreatBar();
  renderTacticalCards();
  renderFtueCoach();
  syncHomeRipeBadge();
  window.TUTORIAL_SPOTLIGHT?.onIslandState?.({ highestFloor: journey.highestFloor || 1, eventOpen: !$("event-card").hidden });
}

function renderFtueCoach() {
  const el = $("ftue-coach");
  if (!el) return;
  if (!journey.tutDone || window.TUTORIAL_SPOTLIGHT?.isActive?.()) { el.hidden = true; return; }
  el.hidden = true;
}

function formatTileUpgradeCost(u) {
  const parts = [];
  if (u.matCount > 0) parts.push(t("{item} ×{count}", { item: t(u.matName), count: u.matCount }));
  if (u.partKey && u.partCount > 0) parts.push(t("{item} ×{count}", { item: t(getResName(u.partKey)), count: u.partCount }));
  parts.push(t("星币 ×{count}", { count: u.stars }));
  return parts.join(" + ");
}

function canAffordTileUpgrade(u) {
  if (!u) return false;
  if ((journey.homeLevel || 0) < (u.reqHomeLevel || 0)) return false;
  if (stars < u.stars) return false;
  if (u.matCount > 0 && materials[u.matName] < u.matCount) return false;
  if (u.partKey && (journey.shipParts[u.partKey] || 0) < (u.partCount || 1)) return false;
  return true;
}

function renderTileUpgradeBar(earnedStars = 0) {
  window.HUD_PANELS?.renderTileUpgradeBar(getSystemCtx(), earnedStars);
}

function finish(earnedStars = 0, opts = {}) {
  const cleared = opts.cleared !== false;
  const skipped = !!opts.skipped;
  const floorNum = opts.floorNum ?? activeFloorNum;
  const cardKind = $("event-card")?.dataset.kind;
  const combatConfirmed = !isCombatFloor(getFloorSpec(floorNum)) || opts.combatWon === true;
  const isFloorEvent = cleared && combatConfirmed && floorNum > 0 && !["家园", "家园装扮", "飞船工坊", "幸运骰子", "急救", "悠闲格"].includes(cardKind);
  let bonusStars = 0;
  if (isFloorEvent) {
    const p = getActivePlanet();
    const st = getPlanetState(p.id);
    const fSpec = getFloorSpec(floorNum, p.id);
    markFloorCleared(floorNum, p.id);
    if (floorNum >= (st.highestFloor || 1) && floorNum < p.floors && !fSpec.isBoss) {
      st.highestFloor = floorNum + 1;
      st.focusFloor = st.highestFloor;
      if (st.highestFloor % 3 === 1 && st.highestFloor > 1) {
        journey.freeDiceRolls = Math.min(5, (journey.freeDiceRolls || 0) + 1);
      }
      syncActivePlanetMirrors();
    }
  }
  if (!opts.deferUi) {
    $("finish-event").hidden = false;
    if (isFloorEvent && !skipped) renderTileUpgradeBar(earnedStars);
  }
  sdk?.gameplayStop?.();
  board();
  saveGame();
}

function showForest(resume = false, selectedSeason = null) {
  return window.TILE_EVENTS?.showForest(getSystemCtx(), resume, selectedSeason);
}

function open(k, floorOverride = null, openOpts = {}) {
  if (!(window.SHIP_SALVAGE_3D && window.CHALLENGE_GAMES && window.MASHUP_STAGE && window.BATTLE_SCENE && window.GAME_QUIZ_BANK) && window.__SUBSCENES_READY__) {
    return window.__SUBSCENES_READY__.then(() => open(k, floorOverride, openOpts));
  }
  if (floorOverride !== null) activeFloorNum = floorOverride;
  else if (["家园", "建筑格", "飞船工坊", "幸运骰子", "工坊关"].includes(k)) activeFloorNum = 0;
  else activeFloorNum = journey.currentFloor || 1;
  remotePickerOpen = false;
  renderRemotePicker();
  salvageView?.dispose?.(); salvageView = null;
  regionView?.dispose?.(); regionView = null;
  forestView?.dispose?.(); forestView = null;
  mashupStage?.dispose?.(); mashupStage = null;
  restView?.dispose?.(); restView = null;
  faultView?.dispose?.(); faultView = null;
  decorView?.dispose?.(); decorView = null;
  baseHubView?.dispose?.(); baseHubView = null;
  if (k === "建筑格" || k === "家园") {
    const locks = window.HUD_PANELS?.getFeatureLocks?.(journey, previewMode);
    if (locks && !locks.base) { sfx("error"); setBoardMessage("🔒 第 3 关起开放星际基地与制造工坊！"); return; }
  }
  $("event-card").hidden = false; $("event-card").dataset.kind = k;
  $("event-card").classList.remove("is-fullscreen-3d", "is-workshop-3d");
  $("event-content").innerHTML = "";
  $("finish-event").hidden = true; $("finish-event").disabled = false; $("finish-event").textContent = t("完成并返回浮岛");
  if (k === "悠闲格") sdk?.gameplayStop?.();
  else sdk?.gameplayStart?.();
  const bgmMode = ["森林关", "探险格", "物品关", "挑战关", "星门机关", "解答关", "故障格"].includes(k)
    ? "explore"
    : ["工坊关", "飞船工坊", "星舰首领", "敌机巡逻", "精英护航"].includes(k)
      ? "hangar"
      : "island";
  window.AUDIO_MANAGER?.setBgmScene?.(bgmMode);
  document.querySelectorAll(".replay-levels,.challenge-skip,.tile-upgrade-bar").forEach(x => x.remove());
  const zone = getFloorZone(activeFloorNum);
  const sysCtx = getSystemCtx();
  if (k === "森林关") { showForest(false); renderGuide(); return; }
  if (k === "悠闲格") { journey.restUntil = Date.now() + J.REST_MS; journey.restPetted = false; showRest(); return; }
  if (k === "建筑格" || k === "家园") { openBaseHub3D(openOpts.baseTab || null); return; }
  if (k === "探险格") { window.TILE_EVENTS?.showExploreHub(sysCtx); return; }

  let titleState = { key: k };
  let descState = { key: "" };
  let finishLabelKey = "返回云端浮岛";
  const applyEventHeader = () => {
    $("event-type").textContent = activeFloorNum > 0 ? t("第 {floor} 层 · {kind}", { floor: activeFloorNum, kind: t(k) }) : t(k);
    $("event-title").textContent = t(titleState.key, resolveParams(titleState.params));
    const baseDesc = descState.key ? t(descState.key, resolveParams(descState.params)) : "";
    $("event-description").textContent = baseDesc ? baseDesc + " · " + t("区域：{zone}", { zone: t(zone) }) : t("区域：{zone}", { zone: t(zone) });
    $("finish-event").textContent = t(finishLabelKey);
  };
  const hooks = {
    applyEventHeader,
    setTitleState: (next) => { titleState = next; },
    setDescState: (next) => { descState = next; },
    zone
  };

  if (k === "物品关") {
    window.TILE_EVENTS?.showSalvageEvent(sysCtx);
  } else if (k === "工坊关") {
    window.SHIP_WORKSHOP?.showWorkshop(sysCtx, applyEventHeader, descState, (next) => { descState = next; }, openOpts);
  } else if (k === "解答关") {
    window.TILE_EVENTS?.showQuizEvent(sysCtx, hooks);
  } else if (k === "挑战关" || k === "星门机关") {
    window.TILE_EVENTS?.showChallengeEvent(sysCtx, hooks, { gatePuzzleOnly: k === "星门机关" });
  } else if (k === "奇遇格") {
    window.TILE_EVENTS?.showEncounterEvent(sysCtx, hooks);
  } else if (k === "故障格") {
    window.TILE_EVENTS?.showFaultEvent(sysCtx, hooks);
  } else if (k === "飞船工坊" || k === "星舰首领" || k === "敌机巡逻" || k === "精英护航") {
    window.SHIP_WORKSHOP?.showShipyard(
      sysCtx,
      applyEventHeader,
      (next) => { titleState = next; },
      (next) => { descState = next; },
      (lbl) => { finishLabelKey = lbl; },
      k
    );
  } else {
    sfx("victory");
    stars += 2; $("star-count").textContent = stars;
    applyEventHeader();
    finish(2);
  }
  renderGuide(); saveGame();
}

$("ship-button").onclick = () => { if (sdk?.isPaused?.() || isMoving || !$("event-card").hidden) return; returnBaseTab = null; sfx("click"); open("飞船工坊"); };
$("roll-button").onclick = async () => {
  if (sdk?.isPaused?.() || isMoving || !$("event-card").hidden || journey.restUntil > Date.now()) return;
  window.TUTORIAL_SPOTLIGHT?.advanceTo?.((journey.highestFloor || 1) === 1 ? 1 : 3);
  window.TUTORIAL_SPOTLIGHT?.dismiss?.();
  journey.ftueClimbDismissed = true; $("ftue-coach") && ($("ftue-coach").hidden = true);
  await climbFloor(journey.highestFloor || 1, { useTeleport: false });
};
$("tower-home-btn")?.addEventListener("click", () => { if (sdk?.isPaused?.() || isMoving || !$("event-card").hidden) return; window.TUTORIAL_SPOTLIGHT?.advanceTo?.(7); window.TUTORIAL_SPOTLIGHT?.dismiss?.(); sfx("click"); open("家园"); });
$("home-button")?.addEventListener("click", () => { if (sdk?.isPaused?.() || isMoving || !$("event-card").hidden) return; sfx("click"); open("家园"); });
$("explore-button")?.addEventListener("click", () => { if (sdk?.isPaused?.() || isMoving || !$("event-card").hidden || journey.restUntil > Date.now()) return; returnBaseTab = null; sfx("click"); sdk?.gameplayStart?.(); exploreRegion(); });

window.addEventListener("island-home-selected", () => {
  if (sdk?.isPaused?.() || isMoving || !$("event-card").hidden) return;
  sfx("click");
  open("家园");
});
window.addEventListener("island-threat-selected", () => {
  if (sdk?.isPaused?.() || isMoving || !$("event-card").hidden) return;
  returnBaseTab = null; sfx("click");
  open("飞船工坊");
});
window.addEventListener("island-pavilion-selected", () => { if (sdk?.isPaused?.() || isMoving || !$("event-card").hidden) return; sfx("click"); window.HUD_PANELS?.openHiddenPavilion?.(getSystemCtx()); });

const enterPreviewTile = floorOrIndex => {
  if (isMoving || !$("event-card").hidden) return;
  returnBaseTab = null;
  const f = Math.max(1, Number(floorOrIndex) || 1);
  journey.currentFloor = f;
  journey.highestFloor = Math.max(journey.highestFloor || 1, f);
  journey.focusFloor = f;
  activeFloorNum = f;
  const spec = getFloorSpec(f);
  board();
  if (spec.kind === "森林关") {
    const rawSeason = document.getElementById("preview-season")?.value ?? "auto";
    showForest(false, rawSeason === "auto" ? spec.season : Number(rawSeason));
  } else if (spec.isInstant) {
    triggerInstantFloor(spec);
  } else {
    open(spec.kind, f);
  }
  saveGame();
};

function renderTileTip(floorOrIndex) { window.HUD_PANELS?.renderTileTip(getSystemCtx(), floorOrIndex); }

window.addEventListener("map-tile-selected", event => {
  if (sdk?.isPaused?.() || isMoving || !$("event-card").hidden) return;
  const floorNum = event.detail.floor || ((event.detail.index ?? 0) + 1);
  if (teleportMode) {
    if (floorNum > (journey.highestFloor || 1)) { sfx("error"); setBoardMessage("🔒 传送翼仅可直达已解锁楼层，请逐层攻克前置关卡！"); return; }
    climbFloor(floorNum, { useTeleport: true });
    return;
  }
  renderTileTip(floorNum);
});

let previewPanelEl = null;
function renderPreviewPanel() {
  if (!previewPanelEl) return;
  const currentVal = previewPanelEl.querySelector("#preview-season")?.value ?? "auto";
  previewPanelEl.innerHTML = '<b>🛠 ' + t("管理员试玩模式") + '</b><p>' + t("独立存档，不影响正式进度。点击格子说明中的\"进入此格试玩\"即可测试该格。") + '</p><label>' + t("森林季节") + ' <select id="preview-season"><option value="auto">' + t("自动轮换") + '</option><option value="0">' + t("春季") + '</option><option value="1">' + t("夏季") + '</option><option value="2">' + t("秋季") + '</option><option value="3">' + t("冬季") + '</option></select></label>';
  previewPanelEl.querySelector("#preview-season").value = currentVal;
}

if (previewMode) {
  previewPanelEl = document.createElement("div");
  previewPanelEl.className = "preview-panel";
  renderPreviewPanel();
  document.querySelector(".hud-settings .hud-actions").append(previewPanelEl);
}

const goalSel = $("goal-select");
if (goalSel) goalSel.onchange = event => { journey.goalId = event.target.value; renderGoal(); saveGame(); };
$("energy-button").onclick = () => { if (sdk?.isPaused?.() || isMoving) return; sfx("click"); sdk?.gameplayStop?.(); energyPanel(); $("energy-dialog").showModal(); tickJourney(); };
$("close-energy").onclick = () => { sfx("click"); $("energy-dialog").close(); };
$("finish-event").onclick = () => {
  if (sdk?.isPaused?.()) return;
  if ($("event-card").dataset.kind === "悠闲格") {
    if (journey.restUntil > Date.now()) return;
    journey.restUntil = 0; restView?.dispose(); restView = null;
  }
  sfx("click");
  returnToOrigin();
};

loadGame(); loadJourney();
window.TUTORIAL_SPOTLIGHT?.bind?.({ getJourney: () => journey, saveGame, isPreview: () => previewMode });
window.FEATURE_PROGRESS.bind(getSystemCtx(), SAVE_KEY + "_feature_guides");
window.PLAY_EXPERIENCE.bind(getSystemCtx(), SAVE_KEY + "_play_experience");
$("star-count").textContent = stars;
renderInventory(); board(); renderGuide(); setDie(journey.lastDie);
{
  const idleHint = getIdleBoardHint();
  setBoardMessage(idleHint.key, idleHint.params);
}
const activeP = getActivePlanet();
const highest = Math.max(1, journey.highestFloor || 1);
const nextBossFloor = getNextBossFloorForPlanet(activeP.id);
setDiceResult("{emoji} {sky} · 第 {highest}/{max} 关 · 首领第 {bossFloor} 关", { emoji: activeP.emoji, sky: activeP.nameParams ? t(activeP.name, activeP.nameParams) : activeP.name, highest, max: activeP.floors, bossFloor: nextBossFloor });
refreshDiscoveryText();
if (journey.forestRun) showForest(true);
else if (journey.restUntil) showRest();
else if (!journey.welcomeClaimed && battleCount === 0 && Math.max(1, journey.highestFloor || 1) === 1 && !previewMode) window.HUD_PANELS?.showWelcomeGiftModal?.(getSystemCtx());
tickJourney(); setInterval(tickJourney, 1000);
window.addEventListener("focus", tickJourney);
let resumeGameplayOnVisible = false;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    const activeKind = !$("event-card").hidden ? $("event-card").dataset.kind : "";
    resumeGameplayOnVisible = Boolean(activeKind && activeKind !== "悠闲格" && activeKind !== "家园");
    sdk?.gameplayStop?.();
  } else if (resumeGameplayOnVisible && !sdk?.isPaused?.() && !$("event-card").hidden) {
    resumeGameplayOnVisible = false;
    sdk?.gameplayStart?.();
  }
  tickJourney();
});
sdk?.onPauseChange?.(paused => {
  if (paused) {
    sdkPauseStart = Date.now();
  } else if (sdkPauseStart) {
    const delta = Date.now() - sdkPauseStart;
    sdkPauseStart = 0;
    if (journey.restUntil > 0) journey.restUntil += delta;
    if (journey.forestRun) {
      if (journey.forestRun.deadline > 0) journey.forestRun.deadline += delta;
      if (journey.forestRun.nextBug > 0) journey.forestRun.nextBug += delta;
    }
    saveGame();
  }
  tickJourney();
});
sdk?.onAccountChange?.(() => renderGuide());
$("reset-button").onclick = () => { sfx("click"); window.HUD_PANELS?.showResetConfirmModal?.(getSystemCtx()); };
window.addEventListener("pagehide", saveGame);

window.I18N?.onLangChange(() => {
  renderInventory();
  renderGuide();
  renderGoal();
  renderCodex();
  board();
  setDie(journey.lastDie);
  setBoardMessage(boardMessageState.key, boardMessageState.params);
  setDiceResult(diceResultState.key, diceResultState.params);
  refreshDiscoveryText();
  tickJourney();
  if ($("energy-dialog").open) energyPanel();
  if (tileTipIndex !== null && !$("tile-tip").hidden) renderTileTip(tileTipIndex);
  if (previewPanelEl) renderPreviewPanel();
  if (!$("event-card").hidden && activeEventRefresh) activeEventRefresh();
});
})();
