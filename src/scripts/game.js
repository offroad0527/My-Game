(() => {
const D = window.GAME_DATA, $ = x => document.getElementById(x);
const t = (...args) => (window.t ? window.t(...args) : args[0]);
const sfx = name => window.AUDIO_MANAGER?.play(name);
const sdk = window.SDK_MANAGER;
let sdkPauseStart = 0;
const kinds = D.boardKinds;
const icons = { "森林关": "🌲", "物品关": "🧩", "奇遇格": "🎁", "工坊关": "🛠️", "挑战关": "⏱️", "解答关": "📚", "故障格": "⚠️", "悠闲格": "🐈", "回退格": "↩️", "建筑格": "🏡", "探险格": "🧭", "终点": "🏁" };
let pos = 0, stars = 0, bag = [], selected = null, challengeCount = 0, discoveries = new Set(), nextRollPenalty = 0, lap = 1, visitedZones = new Set(), codexTab = "works";
const zoneNames = kinds.map((_, index) => index < 5 ? "森林" : index < 10 ? "海岸" : "遗迹");
const materials = { 木料: 0, 导线: 0, 齿轮: 0 };
const tools = { magnifier: 0, repairKit: 0 };
const shipPartsMeta = {
  plasmaCore: { name: "离子炮芯", emoji: "🔫" },
  titaniumPlate: { name: "钛合金板", emoji: "🛡️" },
  warpCoil: { name: "曲速能量环", emoji: "⚡" },
  alloyBeam: { name: "星际合金梁", emoji: "🪵" }
};
const shipModules = [
  { id: "hull-basic", slot: "船体", name: "木甲船壳", emoji: "🛡️", hp: 26, armor: 2, cost: null },
  { id: "hull-reinforced", slot: "船体", name: "齿轮强化船壳", emoji: "🧱", hp: 34, armor: 4, cost: { 木料: 2, 齿轮: 1 } },
  { id: "hull-titanium", slot: "船体", name: "回收钛金盾", emoji: "💠", hp: 46, armor: 6, cost: { titaniumPlate: 1, alloyBeam: 1 } },
  { id: "engine-basic", slot: "引擎", name: "旧式推进器", emoji: "🚀", speed: 2, cost: null },
  { id: "engine-turbo", slot: "引擎", name: "导线涡轮引擎", emoji: "⚡", speed: 4, cost: { 导线: 2, 齿轮: 1 } },
  { id: "engine-warp", slot: "引擎", name: "曲速推进器", emoji: "🌌", speed: 6, cost: { warpCoil: 1, titaniumPlate: 1 } },
  { id: "weapon-basic", slot: "武器", name: "脉冲发射器", emoji: "🔫", damage: 10, type: "pulse", cost: null },
  { id: "weapon-arc", slot: "武器", name: "磁暴炮", emoji: "🧲", damage: 14, type: "magnetic", cost: { 导线: 2, 齿轮: 1 } },
  { id: "weapon-plasma", slot: "武器", name: "拆解离子炮", emoji: "💥", damage: 19, type: "thermal", cost: { plasmaCore: 1, warpCoil: 1 } },
  { id: "weapon-flamethrower-fan", slot: "武器", name: "喷火扇", emoji: "🔥🌀", damage: 16, type: "thermal", mashupId: "flamethrower-fan", cost: null },
  { id: "weapon-icbm-toast", slot: "武器", name: "吐司导弹炮", emoji: "🍞🚀", damage: 18, type: "gravity", mashupId: "icbm-toast", cost: null },
  { id: "weapon-ufo-vacuum", slot: "武器", name: "信号吸尘炮", emoji: "📻🧲", damage: 15, type: "magnetic", mashupId: "ufo-vacuum", cost: null },
  { id: "gadget-blizzard-ac", slot: "外挂", name: "暴风雪空调", emoji: "🌀❄️", gadgetSkill: "blizzard", gadgetDesc: "每战1次：冻结敌舰+10盾+6冷凝伤", mashupId: "blizzard-ac", cost: null },
  { id: "gadget-runaway-clock", slot: "外挂", name: "逃跑闹钟", emoji: "⏰🦘", gadgetSkill: "overclock", gadgetDesc: "每战1次：瞬间+35能量+8护盾", mashupId: "runaway-clock", cost: null },
  { id: "gadget-fridge-lamp", slot: "外挂", name: "深夜冰箱灯", emoji: "💡🧊", gadgetSkill: "cryoHeal", gadgetDesc: "每战1次：修复10船体+6护盾", mashupId: "fridge-lamp", cost: null }
];
const recipeCatalog = [
  { id: "radio-lamp", name: "深夜电台灯", emoji: "📻💡", parts: ["lamp-base", "lamp-shade", "radio-core"], desc: "能照明，也能播放电台" },
  { id: "signal-beacon", name: "信号灯塔", emoji: "🗼", parts: ["lamp-base", "lamp-core", "radio-antenna"], desc: "把信号送得更远" },
  { id: "portable-radio", name: "便携收音机", emoji: "📻", parts: ["radio-base", "radio-body", "radio-core"], desc: "轻巧的随身声音盒" }
];
const shipUnlocked = new Set(["hull-basic", "engine-basic", "weapon-basic"]);
let shipLoadout = { 船体: "hull-basic", 引擎: "engine-basic", 武器: "weapon-basic", 外挂: null }, battleCount = 0;
const previewMode = new URLSearchParams(location.search).get("preview") === "1";
const SAVE_KEY = previewMode ? "拆拆奇遇试玩存档-v1" : "拆拆奇遇存档-v1";
let guideRegions = new Set(), guideCraftedTool = false, guideUsedTool = false, isMoving = false;
const J = window.JOURNEY_RULES;
const ORCHARD_CYCLE_MS = 10 * 60 * 1000;
const FALLBACK_BOSSES = [
  { wave: 1, name: "引力侦察舰", type: "gravity", weak: "bio", hp: 28, shield: 10, attack: 8, domeColor: "#a855f7", rewardStars: 4, rewardMat: "齿轮", rewardMatCount: 2, rewardCard: "remote" },
  { wave: 2, name: "磁暴突击舰", type: "magnetic", weak: "thermal", hp: 38, shield: 16, attack: 10, domeColor: "#38bdf8", rewardStars: 5, rewardMat: "导线", rewardMatCount: 2, rewardPart: "titaniumPlate", rewardCard: "dash3" },
  { wave: 3, name: "烈焰重装母舰", type: "thermal", weak: "cryo", hp: 48, shield: 20, attack: 12, domeColor: "#f97316", rewardStars: 6, rewardMat: "木料", rewardMatCount: 2, rewardPart: "plasmaCore", rewardCard: "shield" },
  { wave: 4, name: "极地霜核旗舰", type: "cryo", weak: "gravity", hp: 58, shield: 24, attack: 14, domeColor: "#7dd3fc", rewardStars: 8, rewardMat: "齿轮", rewardMatCount: 3, rewardPart: "warpCoil", rewardCard: "remote" }
];
const TACTICAL_CARDS = [
  { id: "step1", icon: "🎯", name: "精准1步", desc: "精确前进 1 格" },
  { id: "dash3", icon: "⚡", name: "冲刺+3", desc: "精确前进 3 格" },
  { id: "remote", icon: "🎲", name: "遥控骰", desc: "自选 1~6 点精准落格" },
  { id: "shield", icon: "🛡️", name: "护盾卡", desc: "免疫下次故障/回退" }
];
const getWaveMaxSteps = (wave) => (wave <= 1 ? 8 : wave === 2 ? 9 : 10);
let journey = {
  routeVersion: 2, energy: J.normalizeEnergy(null), restUntil: 0, restPetted: false, homeLevel: 0, homeStyle: "teal",
  furniture: [], goalId: "home", avoidRareNext: false, lastDie: 1, lastAdvance: 0, pending: null,
  forestVisits: 0, forestSeason: 0, forestRun: null,
  garden: { saplings: 0, flowers: 0, fruits: 0, planted: 0, plots: [] },
  shipParts: { plasmaCore: 0, titaniumPlate: 0, warpCoil: 0, alloyBeam: 0 },
  islandIntegrity: 100,
  threat: { wave: 1, stepsLeft: 8, maxSteps: 8, alertActive: false, wins: 0, overdueRolls: 0 },
  campaignCleared: false,
  cards: { step1: 1, dash3: 1, remote: 1, shield: 1 },
  mashupBadges: [], buffs: { rollBonus: 0, flameShield: false, glitchGuard: false, frostArmor: false, fruitPower: false, bossShieldBreak: 0, challengeShield: 0, firstStrikeCrit: false, overchargeAtk: 0, pendingLeap: 0 }
};
let restView = null, forestView = null, regionView = null, mashupStage = null, salvageView = null;
let remotePickerOpen = false;

// Live-refresh state for dynamic UI
let boardMessageState = { key: "掷骰子开始冒险" };
let diceResultState = { key: "等待掷骰" };
let discoveryState = null; // null | { key, params }
let tileTipIndex = null;
let activeEventRefresh = null;

function resolveParams(params) {
  if (!params) return undefined;
  const out = {};
  const translatable = new Set(["kind", "zone", "item", "name", "partName", "toolName", "seasonItem", "source", "where", "slot", "feature", "title", "boss", "card", "element", "weak"]);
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

function getResName(key) {
  return shipPartsMeta[key]?.name || key;
}

function getResCount(key) {
  if (key in materials) return materials[key];
  if (key in journey.shipParts) return journey.shipParts[key];
  return 0;
}

function spendResCost(cost) {
  if (!cost) return;
  Object.entries(cost).forEach(([k, v]) => {
    if (k in materials) materials[k] -= v;
    else if (k in journey.shipParts) journey.shipParts[k] -= v;
  });
}

function formatCost(cost) {
  return Object.entries(cost).map(([n, v]) => t("{item} ×{count}", { item: t(getResName(n)), count: v })).join(" + ");
}

function formatMissingCost(cost) {
  return Object.entries(cost)
    .filter(([n, v]) => getResCount(n) < v)
    .map(([n, v]) => t("{item} 还差 {count}", { item: t(getResName(n)), count: v - getResCount(n) }))
    .join(t("、"));
}

function formatMissingItems(missingEntries, missingStars) {
  const list = missingEntries.map(([name, count]) => t("{item} ×{count}", { item: t(getResName(name)), count: count - getResCount(name) }));
  if (missingStars > 0) list.push(t("星币 ×{count}", { count: missingStars }));
  return list.join(t("、"));
}

function saveGame() { try { localStorage.setItem(SAVE_KEY, JSON.stringify({ ...progressSnapshot(), journey })); } catch (e) {} }
function loadGame() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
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

function renderGuide() {
  const el = $("guide-progress");
  if (!el) return;
  const steps = [
    { done: guideRegions.size >= 3, title: "探索森林、海岸和遗迹", detail: "落到森林关体验四季，冬季可得木料；海岸和遗迹可用右侧🌿采集。" },
    { done: guideCraftedTool, title: "在工坊制作工具", detail: "放大镜用于找不同；维修包用于故障格。材料够时再制作。" },
    { done: guideUsedTool, title: "遇到合适关卡时试用工具", detail: "使用是可选的；也可以把工具留到之后。" },
    { done: battleCount > 0, title: "配置飞船并迎战", detail: "船体、引擎、武器影响战斗；可以直接出击，也可先收集材料改装。" }
  ];
  el.innerHTML = steps.map((x, i) => '<div class="guide-step ' + (x.done ? "is-done" : "") + '"><span>' + (x.done ? "✓" : (i + 1)) + '</span><div><b>' + t(x.title) + '</b><small>' + t(x.detail) + '</small></div></div>').join("");
}

function renderCodex() {
  const tabs = $("codex-tabs"), body = $("codex-content"), count = $("codex-count");
  if (!tabs || !body) return;
  const parts = D.items.flatMap(x => x.parts), partCount = parts.filter(p => bag.some(q => q.id === p.id)).length;
  const mashupEggs = window.MASHUP_DATA?.easterEggs || [];
  const title = { works: "作品配方", parts: "零件收藏", modules: "飞船模块", badges: "彩蛋勋章" };
  const counts = {
    works: discoveries.size + "/" + recipeCatalog.length,
    parts: partCount + "/" + parts.length,
    modules: shipUnlocked.size + "/" + shipModules.length,
    badges: journey.mashupBadges.length + "/" + mashupEggs.length
  };
  if (count) count.textContent = Object.values(counts).join(" · ");
  tabs.innerHTML = Object.keys(title).map(k => '<button class="codex-tab ' + (codexTab === k ? "is-active" : "") + '" data-codex-tab="' + k + '">' + t(title[k]) + ' <small>' + counts[k] + '</small></button>').join("");
  tabs.querySelectorAll("[data-codex-tab]").forEach(btn => btn.onclick = () => { sfx("click"); codexTab = btn.dataset.codexTab; renderCodex(); });
  if (codexTab === "works") {
    body.innerHTML = recipeCatalog.map(x => {
      const yes = discoveries.has(x.id);
      return '<article class="codex-item ' + (yes ? "is-found" : "") + '"><span class="codex-art">' + (yes ? x.emoji : "🔒") + '</span><div><b>' + t(x.name) + '</b><small>' + (yes ? t(x.desc) : t("尚未发现 · 到工坊尝试零件配方")) + '</small></div><em>' + t(yes ? "已发现" : "未发现") + '</em></article>';
    }).join("");
  } else if (codexTab === "parts") {
    body.innerHTML = parts.map(p => {
      const yes = bag.some(q => q.id === p.id);
      const source = p.id.startsWith("radio") ? "收音机物品关" : "台灯物品关";
      return '<article class="codex-item ' + (yes ? "is-found" : "") + '"><span class="codex-art">' + (yes ? p.emoji : "🔒") + '</span><div><b>' + (yes ? t(p.name) : t("未收集零件")) + '</b><small>' + (yes ? t("已收入零件背包") : t("获取线索：{source} · 拆解收集", { source: t(source) })) + '</small></div><em>' + t(yes ? "已收集" : "未收集") + '</em></article>';
    }).join("");
  } else if (codexTab === "badges") {
    body.innerHTML = mashupEggs.map(e => {
      const yes = journey.mashupBadges.includes(e.id);
      return '<article class="codex-item ' + (yes ? "is-found" : "") + '"><span class="codex-art">' + (yes ? e.emoji : "🔒") + '</span><div><b>' + t(yes ? e.badge : "神秘勋章") + '</b><small>' + (yes ? t(e.name) + " · " + t(e.desc) : t("工坊混搭隐藏配方解锁")) + '</small></div><em>' + t(yes ? "已解锁" : "未解锁") + '</em></article>';
    }).join("");
  } else {
    body.innerHTML = shipModules.map(m => {
      const yes = shipUnlocked.has(m.id);
      const stat = m.hp ? t("耐久 {hp} · 护甲 {armor}", { hp: m.hp, armor: m.armor }) : m.speed ? t("机动 {speed}", { speed: m.speed }) : t("火力 {damage}", { damage: m.damage });
      const cost = m.cost ? formatCost(m.cost) : t("初始模块");
      return '<article class="codex-item ' + (yes ? "is-found" : "") + '"><span class="codex-art">' + (yes ? m.emoji : "🔒") + '</span><div><b>' + t(m.name) + '</b><small>' + stat + ' · ' + (yes ? t("已解锁") : t("{cost} · 飞船工坊制作", { cost })) + '</small></div><em>' + t(yes ? "已解锁" : "未解锁") + '</em></article>';
    }).join("");
  }
}

function progressSnapshot() {
  return {
    pos, stars, bag: bag.map(p => p.id), challengeCount, discoveries: [...discoveries], nextRollPenalty, lap,
    visitedZones: [...visitedZones], materials: { ...materials }, tools: { ...tools },
    shipUnlocked: [...shipUnlocked], shipLoadout: { ...shipLoadout }, battleCount,
    homeLevel: journey.homeLevel, homeStyle: journey.homeStyle, furniture: [...journey.furniture],
    garden: { ...journey.garden, plots: (journey.garden.plots || []).map(p => ({ ...p })) },
    shipParts: { ...journey.shipParts }, islandIntegrity: journey.islandIntegrity,
    forestVisits: journey.forestVisits, forestSeason: journey.forestSeason,
    mashupBadges: [...journey.mashupBadges], buffs: { ...journey.buffs },
    cards: { ...journey.cards },
    guide: { regions: [...guideRegions], craftedTool: guideCraftedTool, usedTool: guideUsedTool }
  };
}

function restoreDeparture(snapshot) {
  pos = snapshot.pos; lap = snapshot.lap; stars = snapshot.stars;
  bag = snapshot.bag.map(id => D.items.flatMap(item => item.parts).find(part => part.id === id)).filter(Boolean);
  discoveries = new Set(snapshot.discoveries); visitedZones = new Set(snapshot.visitedZones);
  Object.assign(materials, snapshot.materials); Object.assign(tools, snapshot.tools);
  shipUnlocked.clear(); snapshot.shipUnlocked.forEach(id => shipUnlocked.add(id)); Object.assign(shipLoadout, snapshot.shipLoadout);
  challengeCount = snapshot.challengeCount; battleCount = snapshot.battleCount; nextRollPenalty = 0;
  journey.homeLevel = snapshot.homeLevel; journey.homeStyle = snapshot.homeStyle || "teal";
  journey.furniture = Array.isArray(snapshot.furniture) ? [...snapshot.furniture] : [];
  if (snapshot.garden) journey.garden = { saplings: 0, flowers: 0, fruits: 0, planted: 0, plots: [], ...snapshot.garden, plots: Array.isArray(snapshot.garden.plots) ? snapshot.garden.plots.map(p => ({ ...p })) : [] };
  if (snapshot.shipParts) Object.assign(journey.shipParts, snapshot.shipParts);
  if (Number.isInteger(snapshot.islandIntegrity)) journey.islandIntegrity = Math.max(0, Math.min(100, snapshot.islandIntegrity));
  if (Number.isInteger(snapshot.forestVisits)) journey.forestVisits = snapshot.forestVisits;
  if (Number.isInteger(snapshot.forestSeason)) journey.forestSeason = snapshot.forestSeason;
  if (Array.isArray(snapshot.mashupBadges)) journey.mashupBadges = [...snapshot.mashupBadges];
  if (snapshot.buffs) journey.buffs = { ...journey.buffs, ...snapshot.buffs };
  if (snapshot.cards) Object.assign(journey.cards, snapshot.cards);
  guideRegions = new Set(snapshot.guide.regions); guideCraftedTool = snapshot.guide.craftedTool; guideUsedTool = snapshot.guide.usedTool;
}

function loadJourney() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || "null"), data = saved?.journey || {};
    journey.energy = J.normalizeEnergy(data.energy);
    journey.restUntil = Number.isFinite(data.restUntil) ? Math.min(data.restUntil, Date.now() + J.REST_MS) : 0;
    journey.homeLevel = Number.isInteger(data.homeLevel) ? Math.max(0, Math.min(3, data.homeLevel)) : 0;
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
    journey.campaignCleared = !!data.campaignCleared;
    journey.mashupBadges = Array.isArray(data.mashupBadges) ? [...new Set(data.mashupBadges.filter(x => typeof x === "string"))] : [];
    shipModules.forEach(m => { if (m.mashupId && journey.mashupBadges.includes(m.mashupId)) shipUnlocked.add(m.id); });
    if (data.buffs && typeof data.buffs === "object") {
      journey.buffs.rollBonus = Number.isInteger(data.buffs.rollBonus) ? Math.max(0, data.buffs.rollBonus) : 0;
      journey.buffs.flameShield = !!data.buffs.flameShield;
      journey.buffs.glitchGuard = !!data.buffs.glitchGuard;
      journey.buffs.frostArmor = !!data.buffs.frostArmor;
      journey.buffs.fruitPower = !!data.buffs.fruitPower;
      journey.buffs.bossShieldBreak = Number.isFinite(data.buffs.bossShieldBreak) ? Math.max(0, Math.min(0.8, data.buffs.bossShieldBreak)) : 0;
      journey.buffs.challengeShield = Number.isInteger(data.buffs.challengeShield) ? Math.max(0, data.buffs.challengeShield) : 0;
      journey.buffs.firstStrikeCrit = !!data.buffs.firstStrikeCrit;
      journey.buffs.overchargeAtk = Number.isInteger(data.buffs.overchargeAtk) ? Math.max(0, data.buffs.overchargeAtk) : 0;
      journey.buffs.pendingLeap = Number.isInteger(data.buffs.pendingLeap) ? Math.max(0, data.buffs.pendingLeap) : 0;
    }
    if (data.threat && typeof data.threat === "object") {
      const w = Number.isInteger(data.threat.wave) && data.threat.wave >= 1 ? data.threat.wave : 1;
      const ms = Number.isInteger(data.threat.maxSteps) && data.threat.maxSteps >= 3 ? data.threat.maxSteps : getWaveMaxSteps(w);
      journey.threat = {
        wave: w,
        maxSteps: ms,
        stepsLeft: Number.isInteger(data.threat.stepsLeft) ? Math.max(0, Math.min(ms, data.threat.stepsLeft)) : ms,
        alertActive: !!data.threat.alertActive,
        wins: Number.isInteger(data.threat.wins) ? Math.max(0, data.threat.wins) : 0,
        overdueRolls: Number.isInteger(data.threat.overdueRolls) ? Math.max(0, data.threat.overdueRolls) : 0
      };
    }
    if (data.cards && typeof data.cards === "object") {
      for (const c of Object.keys(journey.cards)) {
        if (Number.isInteger(data.cards[c])) journey.cards[c] = Math.max(0, Math.min(9, data.cards[c]));
      }
    }
    journey.lastDie = Number.isInteger(data.lastDie) && data.lastDie >= 1 && data.lastDie <= 6 ? data.lastDie : 1;
    journey.lastAdvance = Number.isInteger(data.lastAdvance) ? Math.max(0, Math.min(6, data.lastAdvance)) : 0;
    if (data.pending && Number.isInteger(data.pending.snapshot?.pos) && data.pending.snapshot.pos >= 0 && data.pending.snapshot.pos < kinds.length && Number.isInteger(data.pending.face) && data.pending.face >= 1 && data.pending.face <= 6 && Number.isInteger(data.pending.advance) && data.pending.advance >= 1 && data.pending.advance <= 6) journey.pending = data.pending;
    if (!data.routeVersion && saved?.pos === 11) pos = 14;
  } catch (e) {}
}

const timeLabel = milliseconds => {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
};

function energyPanel(adStatusKey = null) {
  journey.energy = J.normalizeEnergy(journey.energy);
  const energy = journey.energy, amount = Math.min(5, J.CAP - energy.value), adRoom = energy.value < J.CAP;
  const fruitGain = Math.min(2, J.CAP - energy.value);
  $("energy-content").innerHTML =
    '<div class="energy-total">⚡ <b>' + energy.value + '</b><span>/ ' + J.CAP + '</span></div>' +
    '<p>' + t("每天首次进入补满30体力。未满时每5分钟恢复1点，离线也会恢复。") + '</p>' +
    '<p id="recovery-clock"></p>' +
    '<section class="supply-option"><b>' + t("🎬 补给空投") + '</b><small>' + t("观看一段短视频，立即补充 5 点体力（不会超过上限 30）。") + '</small><button id="watch-ad-energy" class="item-choice" ' + (!adRoom ? "disabled" : "") + '>' + (adRoom ? t("🎬 观看广告领取 5 体力") : t("体力已满")) + '</button><small id="ad-energy-status">' + (adStatusKey ? t(adStatusKey) : "") + '</small></section>' +
    '<section class="supply-option"><b>' + t("🍎 秋季果实补给") + '</b><small>' + t("库存果实 ×{fruits}，食用 1 颗可恢复 2 点体力。", { fruits: journey.garden.fruits }) + '</small><button id="eat-fruit-energy" class="item-choice" ' + (!journey.garden.fruits || !fruitGain ? "disabled" : "") + '>' + (!journey.garden.fruits ? t("暂无果实（秋季森林可采摘）") : !fruitGain ? t("体力已满") : t("吃 1 颗果实 · +{gain} 体力", { gain: fruitGain })) + '</button></section>' +
    '<section class="supply-option"><b>' + t("✦ 星币兑换") + '</b><small>' + t("沿用背包中的星星余额，目前有 {stars}。每1星币兑换1体力。", { stars }) + '</small><button id="buy-energy" class="item-choice" ' + (!amount || stars < amount ? "disabled" : "") + '>' + (amount ? t("用 {amount} 星币换 {amount} 体力", { amount }) : t("体力已满")) + '</button></section>' +
    [{ id: "walk-5", goal: 5, reward: 3 }, { id: "walk-10", goal: 10, reward: 5 }].map(task => {
      const claimed = energy.claimed.includes(task.id), ready = energy.rolls >= task.goal, room = J.CAP - energy.value >= task.reward;
      const btnText = claimed ? t("今日已领取") : !ready ? t("继续探索") : !room ? t("体力空位不足，稍后领取") : t("领取 {reward} 体力", { reward: task.reward });
      return '<section class="supply-option"><b>' + t("每日探索 {goal} 次", { goal: task.goal }) + ' <span>' + Math.min(energy.rolls, task.goal) + '/' + task.goal + '</span></b><small>' + t("奖励 {reward} 体力；每日限领一次。", { reward: task.reward }) + '</small><button class="item-choice" data-energy-task="' + task.id + '" ' + (claimed || !ready || !room ? "disabled" : "") + '>' + btnText + '</button></section>';
    }).join("");

  $("eat-fruit-energy").onclick = () => {
    journey.energy = J.normalizeEnergy(journey.energy);
    const gain = Math.min(2, J.CAP - journey.energy.value);
    if (!journey.garden.fruits || !gain) return;
    sfx("assemble");
    journey.garden.fruits--;
    journey.energy = J.addEnergy(journey.energy, gain);
    saveGame(); energyPanel(); tickJourney();
  };

  $("watch-ad-energy").onclick = async () => {
    const btn = $("watch-ad-energy");
    const statusEl = $("ad-energy-status");
    if (!btn || journey.energy.value >= J.CAP) return;
    btn.disabled = true;
    if (statusEl) statusEl.textContent = t("广告加载中…");
    const result = await sdk?.requestRewardedAd?.();
    if (result?.rewarded) {
      journey.energy = J.addEnergy(journey.energy, 5);
      sfx("victory");
      sdk?.happytime?.();
      saveGame();
      energyPanel("已领取 +5 体力！");
      tickJourney();
    } else {
      btn.disabled = journey.energy.value >= J.CAP;
      if (statusEl) statusEl.textContent = t("广告未完成，暂未获得体力。");
    }
  };

  $("buy-energy").onclick = () => {
    journey.energy = J.normalizeEnergy(journey.energy);
    const gain = Math.min(5, J.CAP - journey.energy.value);
    if (!gain || stars < gain) return;
    sfx("assemble");
    stars -= gain;
    journey.energy = J.addEnergy(journey.energy, gain);
    $("star-count").textContent = stars;
    saveGame(); energyPanel(); tickJourney();
  };
  document.querySelectorAll("[data-energy-task]").forEach(button => button.onclick = () => {
    journey.energy = J.normalizeEnergy(journey.energy);
    const task = button.dataset.energyTask === "walk-5" ? { goal: 5, reward: 3 } : { goal: 10, reward: 5 }, energyState = journey.energy;
    if (energyState.rolls < task.goal || energyState.claimed.includes(button.dataset.energyTask) || J.CAP - energyState.value < task.reward) return;
    sfx("victory");
    energyState.claimed.push(button.dataset.energyTask);
    journey.energy = J.addEnergy(energyState, task.reward);
    saveGame(); energyPanel(); tickJourney();
  });
  tickJourney();
}

function setDie(face) {
  const rotations = { 1: "rotateX(0deg) rotateY(0deg)", 2: "rotateX(0deg) rotateY(-90deg)", 3: "rotateX(0deg) rotateY(-180deg)", 4: "rotateX(0deg) rotateY(90deg)", 5: "rotateX(-90deg) rotateY(0deg)", 6: "rotateX(90deg) rotateY(0deg)" };
  $("dice-cube").style.setProperty("--die-rotation", rotations[face]);
  $("dice-cube").dataset.face = face;
  $("dice-cube").parentElement.setAttribute("aria-label", t("骰子点数：{face}", { face }));
}

function showRest() {
  restView?.dispose(); restView = null;
  $("event-card").hidden = false; $("event-card").dataset.kind = "悠闲格";
  $("event-content").innerHTML =
    '<div class="rest-observatory" id="rest-scene"><div class="rest-3d" aria-label="' + t("立体小猫和太阳系场景") + '"></div><div class="rest-loading">' + t("正在准备休息场景…") + '</div></div>' +
    '<div class="rest-tabs"><button class="item-choice is-active" id="watch-cat">' + t("看小猫打盹") + '</button><button class="item-choice" id="watch-space">' + t("探索太阳系") + '</button></div>' +
    '<div class="solar-controls" hidden><span>' + t("拖动旋转 · 双指缩放 · 点星球查看") + '</span><button id="solar-zoom-in" class="item-choice" aria-label="' + t("放大") + '">＋</button><button id="solar-zoom-out" class="item-choice" aria-label="' + t("缩小") + '">－</button></div>' +
    '<div class="solar-planets" hidden></div><div class="solar-info" aria-live="polite"></div>' +
    '<p class="solar-caption" hidden>' + t("公转速度按 NASA 行星周期同比例加速；轨道距离和大小为示意。数据来源：NASA 行星资料表") + '</p>' +
    '<p class="rest-countdown" id="rest-countdown"></p>';

  const host = $("rest-scene"), content = $("event-content");
  let view = "cat", scene = null, loadFailed = false, petStatusState = null;
  const refreshRestText = () => {
    $("event-type").textContent = t("悠闲格");
    $("event-title").textContent = t("被猫咪扣留的片刻");
    $("event-description").textContent = t("抚摸小猫可加速苏醒并获 +2 体力与 +1 策略卡；也可以切换到太阳系观测星球。");
    content.querySelector(".rest-3d")?.setAttribute("aria-label", t("小猫和太阳系场景"));
    const loadingEl = host.querySelector(".rest-loading");
    if (loadingEl && !loadingEl.hidden) loadingEl.textContent = t(loadFailed ? "场景暂时无法加载，请检查网络后刷新。" : "正在准备休息场景…");
    $("watch-cat").textContent = t("看小猫打盹");
    $("watch-space").textContent = t("探索太阳系");
    const ctrlSpan = content.querySelector(".solar-controls span");
    if (ctrlSpan) ctrlSpan.textContent = t("拖动旋转 · 双指缩放 · 点星球查看");
    $("solar-zoom-in")?.setAttribute("aria-label", t("放大"));
    $("solar-zoom-out")?.setAttribute("aria-label", t("缩小"));
    const cap = content.querySelector(".solar-caption");
    if (cap) cap.textContent = t("公转速度按 NASA 行星周期同比例加速；轨道距离和大小为示意。数据来源：NASA 行星资料表");
    const petBtn = $("rest-pet-cat");
    if (petBtn) {
      petBtn.disabled = !!journey.restPetted;
      petBtn.textContent = journey.restPetted ? "🐾 " + t("小猫很满足") : "🐾 " + t("抚摸小猫 (+2体力 +1策略卡 -60秒)");
    }
    const petFb = $("rest-pet-status");
    if (petFb && petStatusState) petFb.textContent = t(petStatusState.key, resolveParams(petStatusState.params));
    tickJourney();
  };
  activeEventRefresh = refreshRestText;

  if (!content.querySelector("#rest-pet-cat")) {
    const petRow = document.createElement("div");
    petRow.className = "rest-cat-actions";
    petRow.innerHTML = '<button class="item-choice" id="rest-pet-cat">🐾 ' + t("抚摸小猫 (+2体力 +1策略卡 -60秒)") + '</button>';
    const petMsg = document.createElement("p");
    petMsg.id = "rest-pet-status";
    petMsg.className = "progress-copy";
    petMsg.style.textAlign = "center";
    const countdownEl = $("rest-countdown");
    countdownEl?.parentElement?.insertBefore(petRow, countdownEl);
    countdownEl?.parentElement?.insertBefore(petMsg, countdownEl);
    $("rest-pet-cat").onclick = () => {
      if (journey.restPetted) return;
      journey.restPetted = true;
      sfx("assemble");
      journey.energy = J.addEnergy(journey.energy, 2);
      const cardMeta = grantTacticalCard();
      const fastWake = getHomePerks().fastWake;
      journey.restUntil = fastWake ? 0 : Math.max(0, journey.restUntil - 60000);
      petStatusState = fastWake
        ? { key: "家里有小猫软窝！瞬间精力充沛（体力 +2，获 {card}），可立即出发！", params: { card: cardMeta.name } }
        : { key: "小猫打了个呼噜！体力 +2、获得 {card}，休息时间缩短 60 秒。", params: { card: cardMeta.name } };
      saveGame();
      refreshRestText();
    };
  }

  const changeView = next => {
    view = next; host.classList.toggle("space-only", next === "solar");
    $("watch-cat").classList.toggle("is-active", next === "cat");
    $("watch-space").classList.toggle("is-active", next === "solar");
    content.querySelector(".solar-controls").hidden = next !== "solar";
    content.querySelector(".solar-planets").hidden = next !== "solar";
    content.querySelector(".solar-caption").hidden = next !== "solar";
    scene?.show(next);
  };
  $("watch-cat").onclick = () => { sfx("click"); changeView("cat"); };
  $("watch-space").onclick = () => { sfx("click"); changeView("solar"); };
  import("./solar-system.js?v=cg-v10").then(module => {
    if (!host.isConnected || $("event-card").hidden) return;
    scene = module.mount(host); restView = scene;
    host.querySelector(".rest-loading").hidden = true;
    scene.show(view);
  }).catch(() => {
    loadFailed = true;
    if (host.isConnected) host.querySelector(".rest-loading").textContent = t("立体场景暂时无法加载，请检查网络后刷新。");
  });
  $("finish-event").hidden = false;
  refreshRestText();
  saveGame();
}

const homes = [
  { name: "一块等着开工的空地", cost: null, stars: 0 },
  { name: "小修小屋", cost: { 木料: 2 }, stars: 3 },
  { name: "花园小屋", cost: { 木料: 4, 导线: 2 }, stars: 5 },
  { name: "观星阁", cost: { 木料: 5, 导线: 2, 齿轮: 3 }, stars: 8 }
];
const furnitureCatalog = [
  { id: "cat-bed", name: "小猫软窝", icon: "🐈", cost: { 木料: 1 }, stars: 1, perkDesc: "每3次掷骰+1体力 · 悠闲格秒醒" },
  { id: "reading-chair", name: "观星椅", icon: "🪑", cost: { 木料: 1, 导线: 1 }, stars: 2, perkDesc: "每圈额外+1张策略卡" },
  { id: "ship-lamp", name: "飞船模型灯", icon: "🛸", cost: { warpCoil: 1 }, stars: 2, perkDesc: "开局能量+15 · 显示敌舰弱点" },
  { id: "hull-sofa", name: "舱门沙发", icon: "🛋️", cost: { alloyBeam: 1, titaniumPlate: 1 }, stars: 3, perkDesc: "战斗初始与护盾上限+6" }
];

function getHomePerks() {
  const lv = journey.homeLevel || 0;
  const f = new Set(journey.furniture || []);
  return {
    bonusHp: lv >= 3 ? 10 : lv >= 2 ? 6 : lv >= 1 ? 4 : 0,
    bonusDamage: lv >= 3 ? 4 : lv >= 2 ? 2 : 0,
    bonusShield: f.has("hull-sofa") ? 6 : 0,
    bonusEnergy: (lv >= 3 ? 15 : 0) + (f.has("ship-lamp") ? 15 : 0),
    fastWake: f.has("cat-bed"),
    lapBonusCard: f.has("reading-chair"),
    bossIntel: f.has("ship-lamp")
  };
}

function getCurrentBoss() {
  const w = journey.threat?.wave || 1;
  if (window.BATTLE_SCENE?.getBossForWave) return window.BATTLE_SCENE.getBossForWave(w);
  const base = FALLBACK_BOSSES[(w - 1) % FALLBACK_BOSSES.length];
  const cycle = Math.floor((w - 1) / FALLBACK_BOSSES.length);
  return { ...base, wave: w, hp: base.hp + cycle * 12, shield: base.shield + cycle * 4, attack: base.attack + cycle * 2 };
}

function grantTacticalCard(preferredId = null) {
  const card = (preferredId && TACTICAL_CARDS.find(c => c.id === preferredId))
    || TACTICAL_CARDS[Math.floor(Math.random() * TACTICAL_CARDS.length)];
  journey.cards[card.id] = Math.min(9, (journey.cards[card.id] || 0) + 1);
  renderTacticalCards();
  saveGame();
  return card;
}

function getPlayerCombatPower() {
  const hull = shipModules.find(m => m.id === shipLoadout.船体) || shipModules[0];
  const engine = shipModules.find(m => m.id === shipLoadout.引擎) || shipModules[3];
  const weapon = shipModules.find(m => m.id === shipLoadout.武器) || shipModules[6];
  const perks = getHomePerks();
  const b = journey.buffs || {};
  const weaponAtk = weapon.damage + perks.bonusDamage + (b.overchargeAtk || 0) + (b.fruitPower ? 4 : 0);
  return Math.round(
    (hull.hp + perks.bonusHp) * 0.45 +
    hull.armor * 2 +
    engine.speed * 1.5 +
    weaponAtk * 1.4 +
    (shipLoadout.外挂 ? 6 : 0) +
    (b.bossShieldBreak ? 5 : 0) +
    (b.challengeShield ? 4 : 0) +
    (b.firstStrikeCrit ? 5 : 0)
  );
}

function getBossCombatPower(boss) {
  return Math.round(boss.hp * 0.5 + boss.shield * 0.75 + boss.attack * 1.8);
}

function showIslandCrash() {
  journey.islandIntegrity = 60;
  journey.threat.alertActive = false;
  journey.threat.stepsLeft = getWaveMaxSteps(journey.threat.wave || 1);
  journey.threat.overdueRolls = 0;
  journey.buffs.bossShieldBreak = 0;
  journey.buffs.challengeShield = 0;
  journey.buffs.firstStrikeCrit = false;
  journey.buffs.overchargeAtk = 0;
  journey.buffs.fruitPower = false;
  board();
  saveGame();
  const card = $("event-card");
  card.hidden = false; card.dataset.kind = "急救";
  card.classList.remove("is-fullscreen-3d", "is-workshop-3d");
  const renderCrash = () => {
    $("event-type").textContent = t("浮岛迫降急救");
    $("event-title").textContent = "🚨 " + t("浮岛护盾归零，紧急抢修复位！");
    $("event-description").textContent = t("浮岛完好度跌至 0%，被迫紧急迫降：战前临时增益已清空，当前波次重新计步；家园等级、家具、已解锁飞船武器与图鉴全部保留！");
    $("event-content").innerHTML = '<div class="goal-card"><b>🛠️ ' + t("抢修完成 · 完好度恢复至 60%") + '</b><p>' + t("快去探索、拆船或在工坊升级装备再迎战！") + '</p></div>';
    $("finish-event").hidden = false; $("finish-event").disabled = false; $("finish-event").textContent = t("返回浮岛");
  };
  activeEventRefresh = renderCrash;
  renderCrash();
}

function getIdleBoardHint() {
  const th = journey.threat;
  const boss = getCurrentBoss();
  const myPwr = getPlayerCombatPower();
  const bossPwr = getBossCombatPower(boss);
  if (th.alertActive) {
    return { key: "🚨 第 {wave} 波「{boss}」已抵近浮岛！点击顶部迎战按钮或飞船工坊出击", params: { wave: th.wave, boss: boss.name } };
  }
  if (myPwr < bossPwr) {
    return { key: "战力 {myPwr}/{bossPwr} 偏弱 · 建议踩解答关破盾、工坊造混搭武器或拆船升级", params: { myPwr, bossPwr } };
  }
  if (th.stepsLeft <= 2) {
    return { key: "⚠ 第 {wave} 波「{boss}」仅剩 {steps} 步抵达！战力占优，可随时迎战", params: { wave: th.wave, boss: boss.name, steps: th.stepsLeft } };
  }
  return { key: "备战第 {wave} 波「{boss}」· 还剩 {steps} 步 · 可掷骰或用策略卡精准落格", params: { wave: th.wave, boss: boss.name, steps: th.stepsLeft } };
}

let lastThreatRenderSig = "";
function renderThreatBar() {
  const bar = $("threat-bar");
  if (!bar) return;
  const th = journey.threat;
  const boss = getCurrentBoss();
  const myPwr = getPlayerCombatPower();
  const bossPwr = getBossCombatPower(boss);
  const lang = window.I18N?.getLang?.() || "zh";
  const sig = `${lang}|${th.wave}|${th.stepsLeft}|${th.maxSteps}|${th.alertActive ? 1 : 0}|${myPwr}|${bossPwr}`;
  if (sig === lastThreatRenderSig) return;
  lastThreatRenderSig = sig;
  const ratio = th.alertActive ? 1 : Math.max(0, Math.min(1, (th.maxSteps - th.stepsLeft) / Math.max(1, th.maxSteps)));
  const pct = Math.round(ratio * 100);
  const elemIcon = { bio: "🌱", thermal: "🔥", gravity: "🪨", magnetic: "🧲", cryo: "❄️" }[boss.type] || "🛸";
  const pwrCls = myPwr >= bossPwr ? "is-strong" : "is-warn";
  bar.classList.toggle("is-alert", !!th.alertActive);
  bar.innerHTML =
    '<div class="threat-info">' +
      '<div class="threat-head"><span>' + elemIcon + '</span><b>' + t("第 {wave} 波 · {boss}", { wave: th.wave, boss: t(boss.name) }) + '</b><span class="threat-pwr ' + pwrCls + '">⚔️' + myPwr + '/' + bossPwr + '</span><span class="threat-steps">' + (th.alertActive ? t("🚨 已抵近！") : t("还剩 {steps} 步", { steps: th.stepsLeft })) + '</span></div>' +
      '<div class="threat-meter"><span style="width:' + pct + '%"></span></div>' +
    '</div>' +
    '<button type="button" id="threat-fight-btn" class="threat-fight-btn">⚔️ ' + t(th.alertActive ? "立即迎战" : "备战出击") + '</button>';
  $("threat-fight-btn").onclick = () => {
    if (sdk?.isPaused?.() || isMoving || !$("event-card").hidden) return;
    sfx("click");
    open("飞船工坊");
  };
}

let lastCardsRenderSig = "";
function renderRemotePicker() {
  const picker = $("remote-picker");
  if (!picker) return;
  if (!remotePickerOpen || isMoving || !$("event-card").hidden || journey.restUntil > Date.now() || (journey.cards.remote || 0) <= 0) {
    remotePickerOpen = false;
    picker.hidden = true;
    picker.innerHTML = "";
    return;
  }
  picker.hidden = false;
  picker.innerHTML = '<span>🎲 ' + t("自选步数") + '</span>' +
    [1, 2, 3, 4, 5, 6].map(n => '<button type="button" class="remote-die-btn" data-remote-step="' + n + '">' + n + '</button>').join("") +
    '<button type="button" class="remote-die-btn" id="close-remote-picker" aria-label="' + t("关闭") + '">×</button>';
  picker.querySelectorAll("[data-remote-step]").forEach(btn => {
    btn.onclick = () => {
      const steps = Number(btn.dataset.remoteStep);
      remotePickerOpen = false;
      renderRemotePicker();
      playTacticalMove("remote", steps);
    };
  });
  $("close-remote-picker").onclick = () => { remotePickerOpen = false; renderRemotePicker(); };
}

function renderTacticalCards() {
  const host = $("tactical-cards");
  if (!host) return;
  const blocked = sdk?.isPaused?.() || isMoving || journey.restUntil > Date.now();
  const lang = window.I18N?.getLang?.() || "zh";
  const sig = `${lang}|${blocked ? 1 : 0}|${journey.buffs.glitchGuard ? 1 : 0}|` + TACTICAL_CARDS.map(c => journey.cards?.[c.id] || 0).join(",");
  if (sig !== lastCardsRenderSig) {
    lastCardsRenderSig = sig;
    host.innerHTML = TACTICAL_CARDS.map(card => {
      const count = journey.cards?.[card.id] || 0;
      const isShieldActive = card.id === "shield" && journey.buffs.glitchGuard;
      const label = isShieldActive ? t("护盾已开启") : t(card.name);
      const dis = blocked || count <= 0 || (card.id === "shield" && journey.buffs.glitchGuard);
      return '<button type="button" class="tactical-card-btn ' + (isShieldActive ? "is-active" : "") + '" data-tactical="' + card.id + '" title="' + t(card.desc) + '" ' + (dis ? "disabled" : "") + '>' +
        '<span>' + card.icon + '</span><span>' + label + '</span><em>×' + count + '</em>' +
      '</button>';
    }).join("");
    host.querySelectorAll("[data-tactical]").forEach(btn => {
      btn.onclick = () => {
        if (sdk?.isPaused?.() || isMoving || !$("event-card").hidden || journey.restUntil > Date.now()) return;
        const cid = btn.dataset.tactical;
        if ((journey.cards?.[cid] || 0) <= 0) return;
        if (cid === "step1") playTacticalMove("step1", 1);
        else if (cid === "dash3") playTacticalMove("dash3", 3);
        else if (cid === "remote") { sfx("click"); remotePickerOpen = !remotePickerOpen; renderRemotePicker(); }
        else if (cid === "shield") playShieldCard();
      };
    });
  }
  renderRemotePicker();
}

function playShieldCard() {
  if (journey.buffs.glitchGuard || (journey.cards.shield || 0) <= 0) return;
  sfx("shield");
  journey.cards.shield--;
  journey.buffs.glitchGuard = true;
  setBoardMessage("🛡️ 护盾卡已激活！将免疫下一次故障或时空回退并获 +1 星。");
  renderTacticalCards();
  saveGame();
}

async function playTacticalMove(cardId, chosenSteps) {
  if (sdk?.isPaused?.() || isMoving || !$("event-card").hidden || journey.restUntil > Date.now()) return;
  if ((journey.cards?.[cardId] || 0) <= 0) return;
  const spent = J.spendEnergy(journey.energy);
  journey.energy = spent.state;
  if (!spent.ok) { sfx("error"); sdk?.gameplayStop?.(); energyPanel(); $("energy-dialog").showModal(); tickJourney(); return; }
  if (getHomePerks().fastWake && journey.energy.rolls % 3 === 0) journey.energy = J.addEnergy(journey.energy, 1);
  journey.cards[cardId]--;
  remotePickerOpen = false;
  sdk?.gameplayStart?.();
  const snapshot = progressSnapshot();
  journey.pending = { snapshot, face: chosenSteps, advance: chosenSteps };
  renderTacticalCards();
  saveGame();
  await runJourney(journey.pending);
}

function advanceThreatAfterTurn() {
  const th = journey.threat;
  const boss = getCurrentBoss();
  if (!th.alertActive) {
    th.stepsLeft = Math.max(0, th.stepsLeft - 1);
    if (th.stepsLeft === 0) {
      th.alertActive = true;
      th.overdueRolls = 0;
      sfx("error");
      setBoardMessage("🚨 第 {wave} 波「{boss}」已抵近浮岛！点击顶部迎战按钮击退它！", { wave: th.wave, boss: boss.name });
    }
  } else {
    th.overdueRolls = (th.overdueRolls || 0) + 1;
    if (th.overdueRolls % 2 === 0) {
      journey.islandIntegrity = Math.max(0, journey.islandIntegrity - 20);
      sfx("error");
      setBoardMessage("💥 「{boss}」在浮岛上空炮击骚扰！完好度降至 {pct}%，快点击顶部迎战！", { boss: boss.name, pct: journey.islandIntegrity });
    }
  }
  renderThreatBar();
}

function renderGoal() {
  const choices = [
    ...(journey.homeLevel < 3 ? [{ id: "home", name: t("升级家园：{name}", { name: t(homes[journey.homeLevel + 1].name) }), cost: homes[journey.homeLevel + 1].cost, stars: homes[journey.homeLevel + 1].stars, where: "小修的家" }] : []),
    ...shipModules.filter(m => m.cost && !shipUnlocked.has(m.id)).map(m => ({ id: m.id, name: t("制作{name}", { name: t(m.name) }), cost: m.cost, stars: 0, where: "飞船工坊" }))
  ];
  const box = $("goal-progress"), select = $("goal-select");
  if (!box || !select) return;
  if (!choices.some(x => x.id === journey.goalId)) journey.goalId = choices[0]?.id || "";
  const options = choices.map(x => '<option value="' + x.id + '">' + x.name + '</option>').join("");
  if (select.innerHTML !== options) { select.innerHTML = options; select.value = journey.goalId; }
  if (select.value !== journey.goalId) select.value = journey.goalId;
  const goal = choices.find(x => x.id === journey.goalId);
  const markup = goal
    ? '<b>' + goal.name + '</b><small>' + t("到{where}完成", { where: t(goal.where) }) + '</small><div class="goal-needs">' + Object.entries(goal.cost).map(([name, count]) => '<span class="' + (getResCount(name) >= count ? "enough" : "missing") + '">' + t(getResName(name)) + ' ' + getResCount(name) + '/' + count + '</span>').join("") + (goal.stars ? '<span class="' + (stars >= goal.stars ? "enough" : "missing") + '">' + t("星币") + ' ' + stars + '/' + goal.stars + '</span>' : "") + '</div>'
    : '<p>' + t("家园和飞船模块目标都已完成。") + '</p>';
  if (box.innerHTML !== markup) box.innerHTML = markup;
  select.disabled = !choices.length;
}

function orchardPlotStatus(plot, now = Date.now()) {
  const elapsed = Math.max(0, now - plot.plantedAt);
  const cycle = plot.cycleMs || ORCHARD_CYCLE_MS;
  const ratio = Math.min(1, elapsed / cycle);
  const remain = Math.max(0, cycle - elapsed);
  const stage = ratio >= 1 ? 3 : ratio >= 0.6 ? 2 : ratio >= 0.25 ? 1 : 0;
  return {
    mature: ratio >= 1,
    remain,
    stage,
    icon: ["🌱", "🌿", "🌸", "🍎"][stage],
    stageName: ["嫩芽期", "抽枝期", "开花期", "挂果成熟"][stage]
  };
}

function showHome(_canBuild = true, homeFb = null, decorFb = null, orchardFb = null) {
  const canBuild = true;
  let curHomeFb = homeFb, curDecorFb = decorFb, curOrchardFb = orchardFb;
  const renderHomeBody = () => {
    const lv = journey.homeLevel, cur = homes[lv], nxt = homes[lv + 1];
    $("event-type").textContent = t("小修的家");
    $("event-title").textContent = t("小修的家");
    $("event-description").textContent = t("家园坐落在浮岛中央，随时可回来建造升级、照料果树与修复受损浮岛。");
    const now = Date.now();
    const plots = journey.garden.plots || [];
    const stages = ["🌱", "🌿", "🌸", "🍎"];
    const plantedIcons = plots.map(p => orchardPlotStatus(p, now).icon).join("") || Array.from({ length: Math.min(journey.garden.planted, 6) }, () => stages[1]).join("");
    const gardenIcons = [lv >= 2 ? "🌿 🌷 🌿" : "", plantedIcons].filter(Boolean).join(" ");
    const damaged = journey.islandIntegrity < 100;
    const plotsMarkup = plots.length
      ? '<div class="orchard-plots">' + plots.map((plot, idx) => {
          const st = orchardPlotStatus(plot, now);
          const clockText = st.mature ? t("可收获！") : t("成熟倒计时：{time}", { time: timeLabel(st.remain) });
          return '<div class="orchard-plot ' + (st.mature ? "is-mature" : "") + '">' +
            '<span>' + st.icon + ' <b>#' + (idx + 1) + ' ' + t(st.stageName) + '</b> <small class="orchard-plot-clock" data-plot-id="' + plot.id + '">' + clockText + '</small></span>' +
            '<div class="orchard-plot-actions">' +
              (st.mature
                ? '<button class="item-choice" data-harvest-plot="' + plot.id + '">🍎 ' + t("收获 (+3 体力 +果实 +种子)") + '</button>'
                : '<button class="item-choice" data-fertilize-plot="' + plot.id + '" ' + (!journey.garden.flowers ? "disabled" : "") + '>🌼 ' + t("花卉施肥 (-3分)") + '</button>') +
            '</div>' +
          '</div>';
        }).join("") + '</div>'
      : '<p class="progress-copy">' + t("春季森林收集树苗后，可在家门口种下并长成结果果树！") + '</p>';

    const homePerks = getHomePerks();
    const perkBadges = [
      homePerks.bonusHp ? '<span class="perk-chip">🛡️ ' + t("飞船耐久 +{n}", { n: homePerks.bonusHp }) + '</span>' : "",
      homePerks.bonusDamage ? '<span class="perk-chip">⚔️ ' + t("武器火力 +{n}", { n: homePerks.bonusDamage }) + '</span>' : "",
      homePerks.bonusShield ? '<span class="perk-chip">💠 ' + t("开局护盾 +{n}", { n: homePerks.bonusShield }) + '</span>' : "",
      homePerks.bonusEnergy ? '<span class="perk-chip">⚡ ' + t("战前能量 +{n}", { n: homePerks.bonusEnergy }) + '</span>' : "",
      homePerks.fastWake ? '<span class="perk-chip">🐈 ' + t("软窝：每3骰+1体 · 秒醒") + '</span>' : "",
      homePerks.lapBonusCard ? '<span class="perk-chip">🪑 ' + t("观星椅：每圈+1策略卡") + '</span>' : ""
    ].filter(Boolean).join("");

    $("event-content").innerHTML =
      '<div class="home-preview level-' + lv + ' style-' + journey.homeStyle + '"><div class="home-moon">☾</div><div class="home-art">' + ["🌱", "🏠", "🏡", "🏰"][lv] + '</div><div class="home-furniture">' + furnitureCatalog.filter(item => journey.furniture.includes(item.id)).map(item => '<span title="' + t(item.name) + '">' + item.icon + '</span>').join("") + '</div><div class="home-garden">' + gardenIcons + '</div></div>' +
      '<div class="goal-card"><b>' + t(cur.name) + '</b><p>' + t("家园等级 {level}/3 · 浮岛完好度 {integrity}%", { level: lv, integrity: journey.islandIntegrity }) + '</p><small>' + t("浮岛中央随时点击小屋即可进入；房屋与家具直接为飞船提供出战增益。") + '</small>' + (perkBadges ? '<div class="perk-chip-row">' + perkBadges + '</div>' : "") + '</div>' +
      (damaged
        ? '<div class="recipe-card"><b>🔧 ' + t("浮岛受损修复") + '</b><p>' + t("外星突袭造成浮岛破损（当前完好度 {integrity}%），使用拆解合金梁或材料即可修复 +25% 并获 +2 星。", { integrity: journey.islandIntegrity }) + '</p>' +
          '<button id="repair-island-alloy" class="item-choice" ' + (journey.shipParts.alloyBeam < 1 ? "disabled" : "") + '>🪵 ' + t("合金梁修复 (+25%)") + '</button> ' +
          '<button id="repair-island-mat" class="item-choice" ' + (materials.木料 < 1 || materials.齿轮 < 1 ? "disabled" : "") + '>🛠️ ' + t("木料+齿轮修复 (+25%)") + '</button></div>'
        : '') +
      (nxt ? '<div class="recipe-card"><b>' + t(lv ? "升级为{name}" : "建造{name}", { name: t(nxt.name) }) + '</b><p>' + formatCost(nxt.cost) + ' + ' + t("星币 ×{count}", { count: nxt.stars }) + '</p><button id="build-home" class="item-choice">' + t("开始建造") + '</button><p id="home-feedback">' + (curHomeFb ? t(curHomeFb.key, curHomeFb.params) : "") + '</p></div>' : '<p class="home-complete">' + t("家园已建成，欢迎小修回家。") + '</p>') +
      (lv ? '<div class="home-decor"><b>' + t("给家添点颜色") + '</b><p>' + t("外观随时可换；每件家具都会提供永久实战加成。") + '</p><div class="home-style-options">' + [["teal", "湖蓝屋顶"], ["rose", "珊瑚屋顶"], ["violet", "星夜屋顶"]].map(([id, name]) => '<button class="item-choice ' + (journey.homeStyle === id ? "is-active" : "") + '" data-home-style="' + id + '">' + t(name) + '</button>').join("") + '</div><div class="home-furniture-options">' + furnitureCatalog.map(item => '<button class="item-choice" data-furniture="' + item.id + '" ' + (journey.furniture.includes(item.id) ? "disabled" : "") + '>' + item.icon + ' ' + t(item.name) + '（' + t(item.perkDesc) + '）· ' + formatCost(item.cost) + ' + ' + t("星币 ×{count}", { count: item.stars }) + (journey.furniture.includes(item.id) ? " · " + t("已拥有") : "") + '</button>').join("") + '</div><p id="decor-feedback">' + (curDecorFb ? t(curDecorFb.key, curDecorFb.params) : "") + '</p></div>' : "") +
      '<div class="goal-card"><b>🌱 ' + t("家园种植园（慢周期生长）") + '</b><p>' + t("树苗 ×{saplings} · 种植位 {planted}/6", { saplings: journey.garden.saplings, planted: plots.length }) + '</p><p>' + t("花卉 ×{flowers} · 果实 ×{fruits}", { flowers: journey.garden.flowers, fruits: journey.garden.fruits }) + '</p>' +
        plotsMarkup +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">' +
          '<button id="plant-tree" class="item-choice" ' + (!journey.garden.saplings || plots.length >= 6 ? "disabled" : "") + '>🌱 ' + t(plots.length >= 6 ? "树林已满 (6/6)" : "种下一棵树苗") + '</button>' +
          '<button id="home-eat-fruit" class="item-choice" ' + (!journey.garden.fruits || journey.energy.value >= J.CAP ? "disabled" : "") + '>🍎 ' + t("吃 1 颗果实 (+2 体力)") + '</button>' +
          '<button id="home-fruit-buff" class="item-choice" ' + (!journey.garden.fruits || journey.buffs.fruitPower ? "disabled" : "") + '>⚔️ ' + t(journey.buffs.fruitPower ? "战前果实增益已激活" : "备战果实 (下战攻+4 盾+6)") + '</button>' +
        '</div>' +
        '<p id="orchard-feedback">' + (curOrchardFb ? t(curOrchardFb.key, resolveParams(curOrchardFb.params)) : "") + '</p>' +
      '</div>';

    $("repair-island-alloy")?.addEventListener("click", () => {
      if (journey.shipParts.alloyBeam < 1 || journey.islandIntegrity >= 100) return;
      sfx("victory"); sdk?.happytime?.();
      journey.shipParts.alloyBeam--;
      journey.islandIntegrity = Math.min(100, journey.islandIntegrity + 25);
      stars += 2; $("star-count").textContent = stars;
      curOrchardFb = { key: "已用星际合金梁修复浮岛！完好度升至 {pct}%（+2 星）", params: { pct: journey.islandIntegrity } };
      renderInventory(); board(); renderHomeBody(); saveGame();
    });
    $("repair-island-mat")?.addEventListener("click", () => {
      if (materials.木料 < 1 || materials.齿轮 < 1 || journey.islandIntegrity >= 100) return;
      sfx("victory"); sdk?.happytime?.();
      materials.木料--; materials.齿轮--;
      journey.islandIntegrity = Math.min(100, journey.islandIntegrity + 25);
      stars += 2; $("star-count").textContent = stars;
      curOrchardFb = { key: "浮岛已加固修复！完好度升至 {pct}%（+2 星）", params: { pct: journey.islandIntegrity } };
      renderInventory(); board(); renderHomeBody(); saveGame();
    });

    $("plant-tree").onclick = () => {
      if (!journey.garden.saplings || (journey.garden.plots || []).length >= 6) return;
      sfx("assemble");
      journey.garden.saplings--;
      journey.garden.planted = Math.min(6, (journey.garden.plots || []).length + 1);
      journey.garden.plots.push({ id: Date.now() + Math.floor(Math.random() * 999), plantedAt: Date.now(), cycleMs: ORCHARD_CYCLE_MS });
      curOrchardFb = { key: "种下新树苗！每 10 分钟自然成熟挂果（可用夏季花卉加速）。" };
      board(); saveGame(); renderHomeBody();
    };
    $("home-eat-fruit")?.addEventListener("click", () => {
      journey.energy = J.normalizeEnergy(journey.energy);
      const gain = Math.min(2, J.CAP - journey.energy.value);
      if (!journey.garden.fruits || !gain) return;
      sfx("assemble");
      journey.garden.fruits--;
      journey.energy = J.addEnergy(journey.energy, gain);
      curOrchardFb = { key: "咬下一口香甜果肉，体力 +{gain}！", params: { gain } };
      tickJourney(); saveGame(); renderHomeBody();
    });
    $("home-fruit-buff")?.addEventListener("click", () => {
      if (!journey.garden.fruits || journey.buffs.fruitPower) return;
      sfx("victory");
      journey.garden.fruits--;
      journey.buffs.fruitPower = true;
      curOrchardFb = { key: "🍎 果实备战能量充盈！下场战斗攻击 +4、开局护盾 +6。" };
      tickJourney(); saveGame(); renderHomeBody();
    });
    $("event-content").querySelectorAll("[data-fertilize-plot]").forEach(btn => btn.onclick = () => {
      if (!journey.garden.flowers) return;
      const pid = Number(btn.dataset.fertilizePlot);
      const plot = journey.garden.plots.find(p => p.id === pid);
      if (!plot) return;
      sfx("assemble");
      journey.garden.flowers--;
      plot.plantedAt -= 180000;
      curOrchardFb = { key: "施入芬芳花肥，成熟周期缩短 3 分钟！" };
      board(); saveGame(); renderHomeBody();
    });
    $("event-content").querySelectorAll("[data-harvest-plot]").forEach(btn => btn.onclick = () => {
      const pid = Number(btn.dataset.harvestPlot);
      const plot = journey.garden.plots.find(p => p.id === pid);
      if (!plot || !orchardPlotStatus(plot).mature) return;
      sfx("victory"); sdk?.happytime?.();
      plot.plantedAt = Date.now();
      journey.garden.fruits += 1;
      journey.garden.saplings += 1;
      journey.energy = J.normalizeEnergy(journey.energy);
      const gain = Math.min(3, J.CAP - journey.energy.value);
      if (gain > 0) journey.energy = J.addEnergy(journey.energy, gain);
      else { stars += 2; $("star-count").textContent = stars; }
      curOrchardFb = gain > 0
        ? { key: "果实大丰收！体力 +{gain}、果实 ×1、树苗 ×1，果树开启下一轮生长。", params: { gain } }
        : { key: "果实大丰收（体力已满转为 +2 星）！收获果实 ×1、树苗 ×1。" };
      tickJourney(); board(); saveGame(); renderHomeBody();
    });

    if (nxt) $("build-home").onclick = () => {
      if (!canBuild || journey.homeLevel !== lv) return;
      const missing = Object.entries(nxt.cost).filter(([name, count]) => getResCount(name) < count);
      if (missing.length || stars < nxt.stars) {
        sfx("error");
        curHomeFb = { key: "还缺：{items}", params: { items: formatMissingItems(missing, nxt.stars - stars) } };
        $("home-feedback").textContent = t(curHomeFb.key, curHomeFb.params);
        return;
      }
      sfx("victory");
      sdk?.happytime?.();
      curHomeFb = null;
      spendResCost(nxt.cost);
      stars -= nxt.stars; journey.homeLevel++;
      $("star-count").textContent = stars;
      renderInventory(); board(); renderHomeBody(); saveGame();
    };
    $("event-content").querySelectorAll("[data-home-style]").forEach(button => button.onclick = () => {
      sfx("click");
      journey.homeStyle = button.dataset.homeStyle; board(); renderHomeBody(); saveGame();
    });
    $("event-content").querySelectorAll("[data-furniture]").forEach(button => button.onclick = () => {
      const item = furnitureCatalog.find(x => x.id === button.dataset.furniture);
      if (!item || !journey.homeLevel || journey.furniture.includes(item.id)) return;
      const missing = Object.entries(item.cost).filter(([name, count]) => getResCount(name) < count);
      if (missing.length || stars < item.stars) {
        sfx("error");
        curDecorFb = { key: "还缺：{items}", params: { items: formatMissingItems(missing, item.stars - stars) } };
        $("decor-feedback").textContent = t(curDecorFb.key, curDecorFb.params);
        return;
      }
      sfx("assemble");
      curDecorFb = null;
      spendResCost(item.cost);
      stars -= item.stars; journey.furniture.push(item.id);
      $("star-count").textContent = stars;
      renderInventory(); board(); renderHomeBody(); saveGame();
    });
    finish();
    $("finish-event").textContent = t("返回浮岛");
  };
  activeEventRefresh = renderHomeBody;
  renderHomeBody();
}

function tickJourney() {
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
  $("roll-button").disabled = isMoving || rest > 0 || journey.energy.value === 0;
  $("roll-button").textContent = rest > 0
    ? t("休息 {time}", { time: timeLabel(rest) })
    : journey.energy.value === 0 ? t("体力不足") : t("掷骰 · ⚡1");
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
        const st = orchardPlotStatus(p, now);
        el.textContent = st.mature ? t("可收获！") : t("成熟倒计时：{time}", { time: timeLabel(st.remain) });
      }
    });
  }
}

const pause = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

async function runJourney(pending) {
  isMoving = true; remotePickerOpen = false; $("ship-button").disabled = true; $("home-button").disabled = true; $("energy-button").disabled = true; tickJourney();
  try {
    restoreDeparture(pending.snapshot); journey.lastDie = pending.face; journey.lastAdvance = pending.advance; board();
    sfx("dice");
    $("dice-cube").classList.add("is-rolling"); setDiceResult("骰子翻滚中…");
    await pause(780);
    setDie(pending.face); $("dice-cube").classList.remove("is-rolling");
    setDiceResult("掷出 {face} 点 · 前进 {advance} 格", { face: pending.face, advance: pending.advance });
    let crossedLap = false;
    for (let count = 0; count < pending.advance; count++) {
      pos = (pos + 1) % kinds.length;
      if (pos === 0) { lap++; visitedZones.clear(); crossedLap = true; }
      board(); sfx("step");
      await pause(window.ISLAND_MAP.stepDuration);
    }
    if (crossedLap) {
      const bonusCards = getHomePerks().lapBonusCard ? 2 : 1;
      for (let i = 0; i < bonusCards; i++) grantTacticalCard();
      stars += 2; $("star-count").textContent = stars;
    }
    advanceThreatAfterTurn();
    board();
    if (journey.islandIntegrity <= 0) {
      journey.pending = null;
      showIslandCrash();
      saveGame();
      return;
    }
    journey.avoidRareNext = kinds[pos] === "悠闲格" || kinds[pos] === "回退格";
    if (kinds[pos] === "回退格" && journey.buffs.glitchGuard) {
      journey.buffs.glitchGuard = false;
      journey.pending = null;
      stars += 1; $("star-count").textContent = stars;
      sfx("victory");
      setBoardMessage("🛡️ 护盾/闹钟生效！免疫时空回退并获 +1 星。");
    } else if (kinds[pos] === "回退格") {
      document.querySelectorAll(".replay-levels,.challenge-skip").forEach(element => element.remove());
      sfx("error");
      setBoardMessage("时空回退，返回本次出发点…");
      for (let count = 0; count < pending.advance; count++) {
        pos = (pos - 1 + kinds.length) % kinds.length;
        board(); sfx("step");
        await pause(window.ISLAND_MAP.stepDuration);
      }
      restoreDeparture(pending.snapshot); journey.pending = null;
      $("star-count").textContent = stars; renderInventory(); board(); renderGuide();
      $("event-card").hidden = false; $("event-card").dataset.kind = "回退格";
      const renderRewind = () => {
        $("event-type").textContent = t("回退格");
        $("event-title").textContent = t("咦，又回到出发点了");
        $("event-description").textContent = t("本次移动产生的位置、圈数和物品进度已一起回退。出发前已有的物品保留，本次消耗的体力不返还。");
        $("event-content").innerHTML = '<div class="rewind-art">↩️</div><p>' + t("小修回到第 {tile} 格，下次再试试运气。", { tile: pos + 1 }) + '</p>';
        $("finish-event").disabled = false;
        $("finish-event").textContent = t("返回浮岛");
      };
      activeEventRefresh = renderRewind;
      renderRewind();
      finish();
    } else {
      journey.pending = null;
      if (!journey.threat.alertActive) {
        setBoardMessage("掷出 {face} 点，停在第 {tile} 格 · 第 {lap} 圈", { face: pending.face, tile: pos + 1, lap });
      }
      open(kinds[pos]);
    }
    saveGame();
  } finally {
    $("dice-cube").classList.remove("is-rolling"); isMoving = false;
    $("ship-button").disabled = false; $("home-button").disabled = false; $("energy-button").disabled = false;
    tickJourney();
  }
}

async function runLeap(steps) {
  if (isMoving || !steps) return;
  isMoving = true; remotePickerOpen = false; $("ship-button").disabled = true; $("home-button").disabled = true; $("energy-button").disabled = true; tickJourney();
  try {
    sfx("victory");
    setBoardMessage("洲际吐司导弹发射！往前飞跃 {steps} 格…", { steps });
    for (let i = 0; i < steps; i++) {
      pos = (pos + 1) % kinds.length;
      if (pos === 0) { lap++; visitedZones.clear(); grantTacticalCard(); }
      board(); sfx("step");
      await pause(Math.max(120, Math.round(window.ISLAND_MAP.stepDuration * 0.6)));
    }
    advanceThreatAfterTurn();
    board();
    if (journey.islandIntegrity <= 0) {
      showIslandCrash();
      saveGame();
      return;
    }
    setBoardMessage("吐司着陆第 {tile} 格 · 第 {lap} 圈！", { tile: pos + 1, lap });
    open(kinds[pos]);
    saveGame();
  } finally {
    isMoving = false; $("ship-button").disabled = false; $("home-button").disabled = false; $("energy-button").disabled = false;
    tickJourney();
  }
}

function zoneAt(i) { return zoneNames[i]; }

function renderInventory() {
  const el = $("inventory");
  if (el) {
    const shipChips = Object.entries(shipPartsMeta).map(([k, meta]) =>
      journey.shipParts[k] ? '<span class="material-chip">' + meta.emoji + " " + t(meta.name) + ' × ' + journey.shipParts[k] + '</span>' : ""
    ).join("");
    el.innerHTML = Object.entries(materials).map(([n, v]) => '<span class="material-chip">' + t(n) + ' × ' + v + '</span>').join("") +
      shipChips +
      '<div class="tool-inventory">🔍 ' + t("放大镜") + ' ×' + tools.magnifier + '　🧰 ' + t("维修包") + ' ×' + tools.repairKit + '</div>' +
      '<div class="inventory-parts">' + t("零件：") + (bag.map(p => p.emoji + t(p.name)).join(t("、")) || t("尚未收集")) + '</div>';
  }
  saveGame();
  syncHomeRipeBadge();
  renderCodex();
}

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

function exploreRegion(forcedZone = null) {
  if (!(window.FOREST_EXPLORATION && window.COAST_EXPLORATION && window.REGION_EXPLORATION) && window.__SUBSCENES_READY__) {
    return window.__SUBSCENES_READY__.then(() => exploreRegion(forcedZone));
  }
  const zone = forcedZone || zoneAt(pos), map = {
    森林: { item: "木料", icon: "🌲", label: "四季森林探索", desc: "消耗 1 体力进入四季森林：春采树苗、夏防虫采花、秋收果实、冬限时机砍木。" },
    海岸: { item: "导线", icon: "🌊", label: "海岸潮汐寻宝", desc: "消耗 1 体力趁退潮翻找导线与漂流零件，务必在涨潮淹没前携带战利品撤离。" },
    遗迹: { item: "齿轮", icon: "🏛️", label: "遗迹机关探索", desc: "消耗 1 体力转动古代齿轮对齐方向，开启石门即可带走齿轮 ×2 与稀有零件。" }
  };
  const task = map[zone];
  const card = $("event-card");
  card.hidden = false; card.dataset.kind = "区域探索";
  card.classList.remove("is-fullscreen-3d", "is-workshop-3d");
  regionView?.dispose?.(); regionView = null;

  let phase = "intro", statusState = null, resultState = null;

  const startCoastHunt = () => {
    const spent = J.spendEnergy(journey.energy); journey.energy = spent.state;
    if (!spent.ok) {
      sfx("error");
      statusState = { key: "体力不足，可在补给站恢复或兑换。" };
      if ($("region-status")) $("region-status").textContent = t(statusState.key);
      tickJourney();
      return;
    }
    sfx("click");
    saveGame(); tickJourney();
    phase = "active";
    $("finish-event").hidden = true;
    regionView?.startHunt?.();
  };

  if (zone === "海岸") {
    card.classList.add("is-fullscreen-3d");
    $("finish-event").hidden = true;
    regionView = window.COAST_EXPLORATION.mount({
      container: $("event-content"),
      partsPool: D.items.flatMap(x => x.parts),
      startPaused: true,
      onResult: res => {
        regionView = null;
        materials.导线 += res.wires || 0;
        materials.齿轮 += res.gears || 0;
        if (res.stars) { stars += res.stars; $("star-count").textContent = stars; }
        if (res.rollBonus) journey.buffs.rollBonus += res.rollBonus;
        if (Array.isArray(res.parts)) {
          res.parts.forEach(p => { if (!bag.some(b => b.id === p.id)) bag.push(p); });
        }
        guideRegions.add("海岸");
        let bonusCard = null;
        if (res.success) bonusCard = grantTacticalCard();
        renderInventory(); renderGuide();
        phase = "result";
        resultState = {
          titleKey: res.success ? "退潮寻宝满载而归！" : "被海浪拍回岸边",
          bodyKey: res.reasonKey,
          bodyParams: res.reasonParams,
          cardName: bonusCard?.name || null
        };
        renderRegion();
        finish();
      }
    });
  }

  const renderRegion = () => {
    $("event-type").textContent = t("{zone} · 区域探索", { zone: t(zone) });
    $("event-title").textContent = task.icon + " " + t(task.label);
    $("event-description").textContent = t(task.desc);
    if (zone === "海岸") {
      if (phase === "intro") {
        $("finish-event").hidden = true;
        regionView?.showIntroOverlay?.({
          statusText: statusState ? t(statusState.key, resolveParams(statusState.params)) : "",
          onStart: startCoastHunt,
          onBack: () => {
            sfx("click");
            regionView?.dispose?.(); regionView = null;
            card.hidden = true; card.dataset.kind = "";
            card.classList.remove("is-fullscreen-3d", "is-workshop-3d");
            activeEventRefresh = null;
            sdk?.gameplayStop?.();
          }
        });
      } else if (phase === "active") {
        regionView?.refreshLang?.();
      } else if (phase === "result" && resultState) {
        $("event-content").innerHTML =
          '<div class="result3d-backdrop">' +
            '<div class="result3d-sheet">' +
              '<div class="forest-season-badge">🌊 ' + t("海岸潮汐寻宝") + '</div>' +
              '<h3>' + t(resultState.titleKey) + '</h3>' +
              '<p>' + t(resultState.bodyKey, resolveParams(resultState.bodyParams)) + '</p>' +
              (resultState.cardName ? '<p class="progress-copy">🃏 ' + t("额外获赠策略卡：{card} ×1", { card: t(resultState.cardName) }) + '</p>' : "") +
            '</div>' +
          '</div>';
        $("finish-event").hidden = false; $("finish-event").disabled = false; $("finish-event").textContent = t("返回浮岛");
      }
      return;
    }

    if (phase === "intro") {
      $("event-content").innerHTML = '<div class="goal-card"><b>' + t("准备探索 {zone}", { zone: t(zone) }) + '</b><p>' + t("每圈首次落点仍额外获得 1 个区域材料。") + '</p><button id="start-region" class="item-choice">' + t("开始探索 · ⚡1") + '</button><p id="region-status">' + (statusState ? t(statusState.key, resolveParams(statusState.params)) : "") + '</p></div>';
      $("finish-event").hidden = false; $("finish-event").disabled = false; $("finish-event").textContent = t("返回浮岛");
      $("start-region").onclick = () => {
        const spent = J.spendEnergy(journey.energy); journey.energy = spent.state;
        if (!spent.ok) { sfx("error"); statusState = { key: "体力不足，可在补给站恢复或兑换。" }; $("region-status").textContent = t(statusState.key); tickJourney(); return; }
        sfx("click");
        saveGame(); tickJourney();
        if (zone === "森林") {
          showForest();
          renderGuide();
          return;
        }
        phase = "active";
        card.classList.add("is-fullscreen-3d");
        $("finish-event").hidden = true;
        regionView = window.REGION_EXPLORATION.mountRuins({
          container: $("event-content"),
          energy: journey.energy.value,
          energyCap: J.CAP,
          energyCost: 1,
          onExit: () => {
            sfx("click");
            regionView?.dispose?.(); regionView = null;
            card.hidden = true; card.dataset.kind = "";
            card.classList.remove("is-fullscreen-3d", "is-workshop-3d");
            activeEventRefresh = null;
            sdk?.gameplayStop?.();
          },
          onResult: () => {
            regionView = null;
            materials.齿轮 += 2;
            const all = D.items.flatMap(x => x.parts), unowned = all.filter(p => !bag.some(b => b.id === p.id));
            let bonusKey = "已拥有全部基础零件，额外获得 +2 星！", bonusParams = {};
            if (unowned.length) {
              const picked = unowned[Math.floor(Math.random() * unowned.length)];
              bag.push(picked);
              bonusKey = "并从遗迹宝箱带出零件：{emoji} {partName}！";
              bonusParams = { emoji: picked.emoji, partName: picked.name };
            } else {
              stars += 2; $("star-count").textContent = stars;
            }
            guideRegions.add("遗迹");
            const bonusCard = grantTacticalCard();
            renderInventory(); renderGuide();
            phase = "result";
            resultState = {
              titleKey: "遗迹石门开启！",
              bodyKey: "带走齿轮 ×2！{bonus}",
              bodyParams: { bonus: t(bonusKey, resolveParams(bonusParams)) },
              cardName: bonusCard.name
            };
            renderRegion();
            finish();
          }
        });
      };
    } else if (phase === "active" && zone === "遗迹") {
      regionView?.refreshLang?.();
    } else if (phase === "result" && resultState) {
      $("event-content").innerHTML =
        '<div class="result3d-backdrop">' +
          '<div class="result3d-sheet">' +
            '<div class="forest-season-badge">🏛️ ' + t("遗迹机关探索") + '</div>' +
            '<h3>' + t(resultState.titleKey) + '</h3>' +
            '<p>' + t(resultState.bodyKey, resolveParams(resultState.bodyParams)) + '</p>' +
            (resultState.cardName ? '<p class="progress-copy">🃏 ' + t("额外获赠策略卡：{card} ×1", { card: t(resultState.cardName) }) + '</p>' : "") +
          '</div>' +
        '</div>';
      $("finish-event").hidden = false; $("finish-event").disabled = false; $("finish-event").textContent = t("返回浮岛");
    }
  };
  activeEventRefresh = renderRegion;
  renderRegion();
}

// The map scene and its movement animation live in the dedicated island-map module.
function board() {
  const map = $("board");
  const animate = map.dataset.ready === "1";
  const now = Date.now();
  const matureTrees = (journey.garden.plots || []).filter(p => now - p.plantedAt >= (p.cycleMs || ORCHARD_CYCLE_MS)).length;
  const th = journey.threat;
  const boss = getCurrentBoss();
  const threatRatio = th.alertActive ? 1 : Math.max(0, Math.min(1, (th.maxSteps - th.stepsLeft) / Math.max(1, th.maxSteps)));
  window.ISLAND_MAP.render(map, {
    kinds, icons, zoneAt, position: pos, animate,
    homeLevel: journey.homeLevel, homeStyle: journey.homeStyle,
    furniture: journey.furniture, gardenTrees: Math.max(journey.garden.planted, (journey.garden.plots || []).length),
    islandIntegrity: journey.islandIntegrity, matureTrees,
    season: journey.forestSeason,
    threatWave: th.wave, threatRatio, threatAlert: !!th.alertActive, threatColor: boss.domeColor || "#a855f7"
  });
  renderThreatBar();
  renderTacticalCards();
  syncHomeRipeBadge();
  const z = zoneAt(pos);
  $("explore-button").title = t("探索{zone}，采集{item}", { zone: t(z), item: t({ 森林: "木料", 海岸: "导线", 遗迹: "齿轮" }[z]) });
}

function finish() { $("finish-event").hidden = false; sdk?.gameplayStop?.(); saveGame(); }

function showForest(resume = false, selectedSeason = null) {
  if (!window.FOREST_EXPLORATION && window.__SUBSCENES_READY__) {
    return window.__SUBSCENES_READY__.then(() => showForest(resume, selectedSeason));
  }
  const card = $("event-card");
  card.hidden = false; card.dataset.kind = "森林关";
  card.classList.add("is-fullscreen-3d");
  card.classList.remove("is-workshop-3d");
  $("finish-event").hidden = true;
  let forestResult = null;
  const refreshForestHeader = () => {
    $("event-type").textContent = t("森林探索");
    $("event-title").textContent = t("四季森林");
    if (forestResult) {
      $("event-description").textContent = t(forestResult.reason);
      $("event-content").innerHTML =
        '<div class="result3d-backdrop">' +
          '<div class="result3d-sheet">' +
            '<div class="forest-season-badge">' + window.FOREST_EXPLORATION.seasons[forestResult.season].icon + ' ' + t(window.FOREST_EXPLORATION.seasons[forestResult.season].title) + '</div>' +
            '<h3>' + t(forestResult.success ? "探索结束" : "已撤离") + '</h3>' +
            '<p>' + t(forestResult.reason) + '</p>' +
            '<p>' + (forestResult.success ? t("带回 {item} ×{loot}。", { item: t(window.FOREST_EXPLORATION.seasons[forestResult.season].item), loot: forestResult.loot }) : t("冬季未完成目标，未带回材料。")) + '</p>' +
          '</div>' +
        '</div>';
      $("finish-event").textContent = t("返回浮岛");
    } else {
      $("event-description").textContent = t("小修来到森林。准备好装备，再进入季节探索。");
      forestView?.refreshLang?.();
    }
  };
  activeEventRefresh = refreshForestHeader;
  refreshForestHeader();

  if (!resume || !journey.forestRun) {
    const season = selectedSeason === null ? journey.forestSeason % 4 : selectedSeason;
    journey.forestVisits++;
    journey.forestRun = { season, phase: "prepare", gear: [], loot: 0, hits: 0, warmth: 100 };
    saveGame();
  }
  forestView?.dispose();
  forestView = window.FOREST_EXPLORATION.mount({
    container: $("event-content"),
    run: journey.forestRun,
    save: saveGame,
    onSeasonChange: nextS => {
      journey.forestSeason = nextS;
      saveGame();
    },
    onEscape: () => {
      journey.forestSeason = (journey.forestSeason + 1) % 4;
      journey.forestRun = null; saveGame();
      card.hidden = true; card.dataset.kind = "";
      card.classList.remove("is-fullscreen-3d", "is-workshop-3d");
      activeEventRefresh = null;
      setBoardMessage("已离开森林");
      forestView = null;
    },
    onResult: result => {
      journey.forestSeason = (journey.forestSeason + 1) % 4;
      journey.forestRun = null; forestView = null;
      if (result.success && result.loot) {
        if (result.season === 3) materials.木料 += result.loot;
        else journey.garden[["saplings", "flowers", "fruits"][result.season]] += result.loot;
      }
      saveGame(); renderInventory(); board();
      if (result.timeout) {
        card.hidden = true; card.dataset.kind = "";
        card.classList.remove("is-fullscreen-3d", "is-workshop-3d");
        activeEventRefresh = null;
        setBoardMessage(result.reason);
        return;
      }
      forestResult = result;
      refreshForestHeader();
      finish();
    }
  });
}

function open(k) {
  if (!(window.SHIP_SALVAGE_3D && window.MASHUP_STAGE && window.BATTLE_SCENE && window.GAME_QUIZ_BANK) && window.__SUBSCENES_READY__) {
    return window.__SUBSCENES_READY__.then(() => open(k));
  }
  remotePickerOpen = false;
  renderRemotePicker();
  salvageView?.dispose?.(); salvageView = null;
  regionView?.dispose?.(); regionView = null;
  forestView?.dispose?.(); forestView = null;
  mashupStage?.dispose?.(); mashupStage = null;
  restView?.dispose?.(); restView = null;
  $("event-card").hidden = false; $("event-card").dataset.kind = k;
  $("event-card").classList.remove("is-fullscreen-3d", "is-workshop-3d");
  $("event-content").innerHTML = "";
  $("finish-event").hidden = true; $("finish-event").disabled = false; $("finish-event").textContent = t("完成并返回棋盘");
  if (k === "悠闲格") sdk?.gameplayStop?.();
  else sdk?.gameplayStart?.();
  document.querySelectorAll(".replay-levels,.challenge-skip").forEach(x => x.remove());
  const zone = zoneAt(pos);
  let zoneRewardState = null;
  if (k !== "飞船工坊" && k !== "家园" && !visitedZones.has(zone)) {
    visitedZones.add(zone); guideRegions.add(zone);
    if (zone !== "森林") {
      const item = zone === "海岸" ? "导线" : "齿轮";
      materials[item]++;
      zoneRewardState = { key: "本圈首次到达获得 {item} ×1", params: { item } };
      renderInventory();
    } else {
      zoneRewardState = { key: "森林关冬季可采木料" };
    }
  }
  const c = $("event-content");
  if (k === "森林关") { showForest(); renderGuide(); return; }
  if (k === "悠闲格") { journey.restUntil = Date.now() + J.REST_MS; journey.restPetted = false; showRest(); return; }
  if (k === "建筑格" || k === "家园") { showHome(true); return; }
  if (k === "探险格") {
    const renderExploreHub = () => {
      $("event-type").textContent = t("探险格");
      $("event-title").textContent = "🧭 " + t("海湾与遗迹探险入口");
      $("event-description").textContent = t("探险格到了！可直接出发前往海岸线寻宝或遗迹机关探险，玩家房屋随时点岛中央进入。");
      c.innerHTML =
        '<div class="goal-card"><b>🌊 ' + t("海岸潮汐寻宝") + '</b><p>' + t("退潮挖宝、邂逅冒烟暴躁闹钟与 5 件海洋环保清扫任务。") + '</p><button id="explore-coast-direct" class="primary-button">🌊 ' + t("前往海岸线") + '</button></div>' +
        '<div class="goal-card"><b>🏛️ ' + t("遗迹机关探索") + '</b><p>' + t("转动 5 座古代齿轮开启石门，带走齿轮 ×2 与稀有零件。") + '</p><button id="explore-ruins-direct" class="item-choice">🏛️ ' + t("前往遗迹机关") + '</button></div>';
      $("finish-event").hidden = false; $("finish-event").disabled = false; $("finish-event").textContent = t("返回浮岛");
      $("explore-coast-direct").onclick = () => { sfx("click"); exploreRegion("海岸"); };
      $("explore-ruins-direct").onclick = () => { sfx("click"); exploreRegion("遗迹"); };
    };
    activeEventRefresh = renderExploreHub;
    renderExploreHub();
    return;
  }

  let titleState = { key: k };
  let descState = { key: "" };
  let finishLabelKey = "完成并返回棋盘";
  const applyEventHeader = () => {
    $("event-type").textContent = t(k);
    $("event-title").textContent = t(titleState.key, resolveParams(titleState.params));
    const baseDesc = descState.key ? t(descState.key, resolveParams(descState.params)) : "";
    const rewardText = zoneRewardState ? t(zoneRewardState.key, resolveParams(zoneRewardState.params)) : t("本圈已探索过该区域");
    $("event-description").textContent = baseDesc + (baseDesc ? " " : "") + t("区域：{zone}。{reward}。", { zone: t(zone), reward: rewardText });
    $("finish-event").textContent = t(finishLabelKey);
  };

  if (k === "物品关") {
    const card = $("event-card");
    card.classList.add("is-fullscreen-3d");
    $("finish-event").hidden = true;
    let salvageResult = null;

    const renderSalvageHeader = () => {
      if (salvageResult) {
        $("event-content").innerHTML =
          '<div class="result3d-backdrop">' +
            '<div class="result3d-sheet">' +
              '<div class="forest-season-badge">🛸 ' + t("飞船拆解满载而归") + '</div>' +
              '<h3>' + t(salvageResult.skipped ? "已跳过飞船拆解" : "拆解完成！") + '</h3>' +
              '<p>' + t(salvageResult.summaryKey, resolveParams(salvageResult.summaryParams)) + '</p>' +
            '</div>' +
          '</div>';
        $("finish-event").hidden = false; $("finish-event").disabled = false; $("finish-event").textContent = t("返回浮岛");
      } else {
        salvageView?.refreshLang?.();
      }
    };
    activeEventRefresh = renderSalvageHeader;

    salvageView = window.SHIP_SALVAGE_3D?.mount({
      container: c,
      shipIndex: challengeCount + lap + pos,
      starsCount: stars,
      onSkip: () => {
        salvageView = null;
        if (stars >= 3) { stars -= 3; $("star-count").textContent = stars; }
        salvageResult = { skipped: true, summaryKey: "已花费 3 颗星跳过本关，本关不领取通关奖励。" };
        renderSalvageHeader();
        finish();
      },
      onResult: res => {
        salvageView = null;
        const gained = {};
        (res.parts || []).forEach(pk => {
          if (pk in journey.shipParts) {
            journey.shipParts[pk]++;
            gained[pk] = (gained[pk] || 0) + 1;
          }
        });
        if (res.bonusStars) stars += res.bonusStars;
        const classicAll = D.items.flatMap(x => x.parts);
        const classicUnowned = classicAll.filter(p => !bag.some(b => b.id === p.id));
        if ((res.parts || []).length > 0 && classicUnowned.length) {
          bag.push(classicUnowned[0]);
        }
        let bonusCardName = null;
        if ((res.parts || []).length >= 2) bonusCardName = grantTacticalCard().name;
        if ((res.parts || []).length >= 4) { stars += 1; sdk?.happytime?.(); }
        $("star-count").textContent = stars;
        renderInventory(); saveGame();
        const names = Object.entries(gained).map(([pk, cnt]) => shipPartsMeta[pk].emoji + t(shipPartsMeta[pk].name) + " ×" + cnt).join(t("、"));
        salvageResult = {
          skipped: false,
          summaryKey: Object.keys(gained).length
            ? (bonusCardName ? "收入背包：{list}；并获策略卡「{card}」×1" : "收入背包：{list}（可打造武器、家具或修复浮岛）")
            : "暂未取出核心配件，下次先拆除锁止部件再滑开护板！",
          summaryParams: { list: names, card: bonusCardName }
        };
        renderSalvageHeader();
        finish();
      }
    });

  } else if (k === "工坊关") {
    descState = { key: "从旅途背包选择配方，检查材料是否齐全。缺少组件时会告诉你名称和获取方式；新作品每种只发一次发现奖励。" };
    const recipes = recipeCatalog;
    const toolRecipes = [
      { id: "magnifier", name: "放大镜", emoji: "🔍", cost: { 导线: 1, 齿轮: 1 }, description: "找不同关中揭示一处差异" },
      { id: "repairKit", name: "维修包", emoji: "🧰", cost: { 木料: 1, 齿轮: 1 }, description: "故障格中快速修复并获得 +1 星" }
    ];
    let toolStatusState = { key: "材料足够时即可制作；也可以保留材料。" };
    let scrapState = { used: false, disabled: false, key: "翻找废料：找一个尚未收集的零件", params: null };
    const craftedNow = new Set();
    const M = window.MASHUP_DATA;
    let mashupItemId = M?.baseItems?.[0]?.id || "fan";
    let mashupPartId = M?.attrParts?.[0]?.id || "chili";
    let mashupResult = null;
    let fallbackRewardedThisVisit = false;
    let craftQuota = 1;
    let topupUsedThisVisit = false;
    let extraCraftMsg = null;

    function applyMashupReward(res) {
      if (res.isEasterEgg) {
        const egg = res.egg;
        const firstTime = !journey.mashupBadges.includes(egg.id);
        const mod = shipModules.find(m => m.mashupId === egg.id);
        let unlockedEquip = null;
        if (firstTime) {
          journey.mashupBadges.push(egg.id);
          discoveries.add(egg.id);
          if (mod) {
            shipUnlocked.add(mod.id);
            if (mod.slot === "外挂" && !shipLoadout.外挂) shipLoadout.外挂 = mod.id;
            unlockedEquip = mod;
          }
          if (egg.buff === "flameShield") journey.buffs.flameShield = true;
          else if (egg.buff === "leap") journey.buffs.pendingLeap = egg.leapSteps || 4;
          else if (egg.buff === "jumpBoost") { journey.buffs.rollBonus += 2; journey.buffs.glitchGuard = true; }
          else if (egg.buff === "stars") { stars += 4; journey.energy = J.addEnergy(journey.energy, 3); }
          else if (egg.buff === "loot") { materials.导线 += 2; materials.齿轮 += 1; }
          else if (egg.buff === "frostArmor") journey.buffs.frostArmor = true;
          else if (egg.buff === "energy") { journey.energy = J.addEnergy(journey.energy, 6); stars += 2; }
          else if (egg.buff === "hotMic") { stars += 3; journey.energy = J.addEnergy(journey.energy, 2); }
          else if (egg.buff === "fridgeArmor") { stars += 2; journey.buffs.frostArmor = true; }
        } else {
          if (mod) shipUnlocked.add(mod.id);
          journey.buffs.overchargeAtk = Math.max(journey.buffs.overchargeAtk || 0, 4);
          grantTacticalCard();
        }
        $("star-count").textContent = stars;
        refreshDiscoveryText();
        renderInventory();
        tickJourney();
        sfx("victory");
        sdk?.happytime?.();
        return { grantedFallback: false, firstTime, unlockedEquip };
      }
      const grantedFallback = !fallbackRewardedThisVisit;
      if (grantedFallback) {
        fallbackRewardedThisVisit = true;
        journey.buffs.rollBonus += 1;
        grantTacticalCard();
        saveGame();
      }
      sfx("assemble");
      return { grantedFallback, firstTime: false, unlockedEquip: null };
    }

    function mashupLabMarkup() {
      if (!M) return "";
      let revealHtml = "";
      if (mashupResult) {
        if (mashupResult.isEasterEgg) {
          const egg = mashupResult.egg;
          const equipTip = mashupResult.unlockedEquip
            ? '<p class="progress-copy">🚀 ' + t("已收录至飞船工坊【{slot}】：{name}，快去装配出战！", { slot: t(mashupResult.unlockedEquip.slot), name: t(mashupResult.unlockedEquip.name) }) + '</p>'
            : "";
          const repeatTip = !mashupResult.firstTime
            ? '<p class="progress-copy">🔥 ' + t("已拥有该发明！本次重复加工转化为武器过载充能（下战火力 +4）并获策略卡 ×1。") + '</p>'
            : "";
          revealHtml =
            '<div id="mashup-result" class="mashup-reveal is-egg ' + mashupResult.fx + '">' +
              '<b>🎉 ' + t(mashupResult.firstTime ? "隐藏彩蛋首次解锁！" : "奇葩神器二次过载！") + ' · ' + egg.emoji + ' ' + t(egg.name) + '</b>' +
              '<div><span class="mashup-badge">🏅 ' + t("限定勋章：{badge}", { badge: t(egg.badge) }) + '</span></div>' +
              '<p>' + t(egg.desc) + '</p>' +
              equipTip +
              repeatTip +
              (mashupResult.firstTime && egg.buff === "leap" ? '<button id="launch-leap-btn" class="primary-button">🚀 ' + t("立即发射飞跃 {steps} 格", { steps: egg.leapSteps || 4 }) + '</button>' : "") +
            '</div>';
        } else {
          const comboName = t("{adj}{item}", { adj: t(mashupResult.part.adj), item: t(mashupResult.item.name) });
          const rewardNote = mashupResult.grantedFallback
            ? t("奇葩脑洞正反馈：获得策略卡 ×1，下次掷骰点数 +1！")
            : t("脑洞火花闪烁！当前奇葩灵感依然有效。");
          revealHtml =
            '<div id="mashup-result" class="mashup-reveal is-fallback ' + mashupResult.fx + '">' +
              '<b>✨ ' + t("奇葩发明诞生！") + ' · ' + mashupResult.item.emoji + mashupResult.part.emoji + ' ' + comboName + '</b>' +
              '<p>' + t("把「{action}」与「{attr}」硬凑在一起竟然意外能用！", { action: t(mashupResult.item.action), attr: t(mashupResult.part.attr) }) + '</p>' +
              '<small>' + rewardNote + '</small>' +
            '</div>';
        }
      }
      const extraHtml = craftQuota <= 0
        ? '<div class="craft-extra-box">' +
            '<b>⚡ ' + t("本次加工次数已用完，获取额外合成机会：") + '</b>' +
            '<div class="craft-extra-actions">' +
              '<button id="workshop-buy-craft" class="item-choice" ' + (stars < 3 ? "disabled" : "") + '>✦ ' + t("3 星币兑换 +1 次") + '</button>' +
              '<button id="workshop-ad-craft" class="item-choice">🎬 ' + t("看广告免费 +1 次") + '</button>' +
              '<button id="workshop-topup-craft" class="item-choice" ' + (topupUsedThisVisit ? "disabled" : "") + '>💎 ' + t(topupUsedThisVisit ? "本轮补给包已领" : "补给充值包 (+3 次)") + '</button>' +
            '</div>' +
            (extraCraftMsg ? '<small class="tool-status">' + t(extraCraftMsg) + '</small>' : "") +
          '</div>'
        : "";
      return '<section class="mashup-lab">' +
        '<h3>🧪 ' + t("奇葩混搭实验台") + '</h3>' +
        '<p>' + t("选 1 件物品原型 × 1 个属性零件组装：命中隐藏公式永久解锁飞船武器/外挂！每次进工坊限加工 1 次（可兑换或看广告加次）。") + '</p>' +
        '<div class="craft-quota-bar"><span>🔧 ' + t("本次加工次数") + '</span><b>' + t("剩余 {n} 次", { n: craftQuota }) + '</b></div>' +
        '<div class="mashup-group"><small>' + t("① 物品原型（动作机制）") + '</small><div class="mashup-pills">' +
          M.baseItems.map(it => '<button class="mashup-pill ' + (mashupItemId === it.id ? "is-selected" : "") + '" data-mashup-item="' + it.id + '"><span>' + it.emoji + ' ' + t(it.name) + '</span><small>' + t(it.action) + '</small></button>').join("") +
        '</div></div>' +
        '<div class="mashup-group"><small>' + t("② 属性零件（奇葩效果）") + '</small><div class="mashup-pills">' +
          M.attrParts.map(pt => '<button class="mashup-pill ' + (mashupPartId === pt.id ? "is-selected" : "") + '" data-mashup-part="' + pt.id + '"><span>' + pt.emoji + ' ' + t(pt.name) + '</span><small>' + t(pt.attr) + '</small></button>').join("") +
        '</div></div>' +
        '<button id="mashup-trigger" class="primary-button" ' + (craftQuota <= 0 ? "disabled" : "") + '>⚡ ' + t(craftQuota <= 0 ? "次数已用完" : "开始混搭") + '</button>' +
        extraHtml +
        revealHtml +
      '</section>';
    }

    function toolBench() {
      return '<div class="goal-card"><b>🧰 ' + t("制作实用工具") + '</b><p>' + t("选好要制作的工具；制作时扣除材料，工具留在背包，遇到对应关卡再决定是否使用。") + '</p><small>' + t("冬季森林关获取木料；海岸和遗迹可采集导线与齿轮。") + '</small></div>' +
        toolRecipes.map(item => '<div class="tool-recipe"><div><b>' + item.emoji + ' ' + t(item.name) + '　' + t("库存 ×{count}", { count: tools[item.id] }) + '</b><small>' + t(item.description) + ' · ' + t("配方：{cost}", { cost: formatCost(item.cost) }) + '</small></div><button class="item-choice" data-tool-craft="' + item.id + '">' + t("制作") + '</button></div>').join("") +
        '<p id="tool-craft-status" class="tool-status">' + t(toolStatusState.key, resolveParams(toolStatusState.params)) + '</p>';
    }

    const card = $("event-card");
    card.classList.add("is-fullscreen-3d", "is-workshop-3d");
    $("finish-event").hidden = true;
    let activeTab = "mashup";

    c.innerHTML =
      '<div class="workshop3d-layout">' +
        '<div class="workshop3d-stage">' +
          '<div class="workshop3d-topbar">' +
            '<div class="workshop3d-tabs">' +
              '<button id="workshop-tab-mashup" class="workshop3d-tab is-active">🧪 ' + t("混搭实验") + '</button>' +
              '<button id="workshop-tab-tools" class="workshop3d-tab">🧰 ' + t("工具与配方") + '</button>' +
            '</div>' +
            '<button id="workshop-close-btn" class="hud3d-ghost-btn">✕ ' + t("返回浮岛") + '</button>' +
          '</div>' +
          '<div id="mashup-stage-host" class="mashup-stage-host" style="width:100%;height:100%;margin:0"></div>' +
        '</div>' +
        '<div class="workshop3d-drawer"><div id="workshop-body"></div></div>' +
      '</div>';

    mashupStage?.dispose?.();
    mashupStage = window.MASHUP_STAGE ? window.MASHUP_STAGE.mount({ container: $("mashup-stage-host") }) : null;
    mashupStage?.setPreview(mashupItemId, mashupPartId);

    const closeWorkshop = () => {
      mashupStage?.dispose?.(); mashupStage = null;
      card.hidden = true; card.dataset.kind = "";
      card.classList.remove("is-fullscreen-3d", "is-workshop-3d");
      activeEventRefresh = null;
      sdk?.gameplayStop?.();
      sfx("click");
      const idleHint = getIdleBoardHint();
      setBoardMessage(idleHint.key, idleHint.params);
      selected = null; saveGame(); tickJourney();
    };
    $("workshop-close-btn").onclick = closeWorkshop;
    $("workshop-tab-mashup").onclick = () => { sfx("click"); activeTab = "mashup"; renderWorkshop(); };
    $("workshop-tab-tools").onclick = () => { sfx("click"); activeTab = "tools"; renderWorkshop(); };

    function renderWorkshop() {
      applyEventHeader();
      mashupStage?.refreshLang?.();
      $("finish-event").hidden = true;
      const tabMashup = $("workshop-tab-mashup");
      const tabTools = $("workshop-tab-tools");
      const closeBtn = $("workshop-close-btn");
      if (tabMashup) { tabMashup.textContent = "🧪 " + t("混搭实验"); tabMashup.classList.toggle("is-active", activeTab === "mashup"); }
      if (tabTools) { tabTools.textContent = "🧰 " + t("工具与配方"); tabTools.classList.toggle("is-active", activeTab === "tools"); }
      if (closeBtn) closeBtn.textContent = "✕ " + t("返回浮岛");

      const body = $("workshop-body");
      if (!body) return;
      if (activeTab === "mashup") {
        body.innerHTML = mashupLabMarkup();
      } else {
        body.innerHTML =
          '<button id="scrap-search" class="item-choice" ' + (scrapState.disabled ? "disabled" : "") + '>' + t(scrapState.key, resolveParams(scrapState.params)) + '</button>' +
          toolBench() +
          '<div class="goal-card"><b>' + t("零件背包") + '</b><p>' + (bag.map(p => p.emoji + " " + t(p.name)).join("　") || t("暂时没有零件，先去物品关收集。")) + '</p><small>' + t("配方材料消耗规则：发现作品会记录配方；材料暂不消耗，可继续尝试其他组合。") + '</small></div>' +
          recipes.map(r => {
            const missing = r.parts.filter(id => !bag.some(p => p.id === id));
            const names = r.parts.map(id => { const p = D.items.flatMap(x => x.parts).find(q => q.id === id); return p ? p.emoji + t(p.name) : id; }).join(" + ");
            const done = discoveries.has(r.id);
            const statusText = craftedNow.has(r.id)
              ? t("制作成功！作品已加入图鉴，奖励 +3 星。")
              : done ? t("已收入图鉴")
              : missing.length ? t("还缺：") + missing.map(id => { const p = D.items.flatMap(x => x.parts).find(q => q.id === id); return p ? t("{partName}（到{source}拆解）", { partName: t(p.name), source: t(p.id.startsWith("radio") ? "收音机物品关" : "台灯物品关") }) : id; }).join(t("、"))
              : t("材料齐全，可以制作");
            return '<div class="recipe-card" data-recipe-card="' + r.id + '"><b>' + r.emoji + ' ' + t(r.name) + (done ? " · " + t("已发现") : "") + '</b><p>' + t(r.desc) + '</p><small>' + t("配方：{names}", { names }) + '</small><p class="recipe-status">' + statusText + '</p><button class="item-choice" data-craft="' + r.id + '" ' + (missing.length || done ? "disabled" : "") + '>' + t(done ? "已发现" : "制作配方") + '</button></div>';
          }).join("");
      }

      body.querySelectorAll("[data-mashup-item]").forEach(btn => btn.onclick = () => {
        sfx("click"); mashupItemId = btn.dataset.mashupItem; mashupResult = null;
        mashupStage?.setPreview(mashupItemId, mashupPartId); renderWorkshop();
      });
      body.querySelectorAll("[data-mashup-part]").forEach(btn => btn.onclick = () => {
        sfx("click"); mashupPartId = btn.dataset.mashupPart; mashupResult = null;
        mashupStage?.setPreview(mashupItemId, mashupPartId); renderWorkshop();
      });
      $("mashup-trigger")?.addEventListener("click", () => {
        if (craftQuota <= 0) return;
        const res = M?.resolveMashup(mashupItemId, mashupPartId);
        if (!res) return;
        craftQuota--;
        extraCraftMsg = null;
        const reward = applyMashupReward(res);
        mashupResult = { ...res, ...reward };
        mashupStage?.playMashup(res);
        renderWorkshop();
      });
      $("workshop-buy-craft")?.addEventListener("click", () => {
        if (stars < 3) { sfx("error"); return; }
        sfx("assemble");
        stars -= 3; $("star-count").textContent = stars;
        craftQuota++;
        extraCraftMsg = "已花 3 星币兑换 +1 次加工机会！";
        saveGame();
        renderWorkshop();
      });
      $("workshop-ad-craft")?.addEventListener("click", async () => {
        const adBtn = $("workshop-ad-craft");
        if (!adBtn) return;
        adBtn.disabled = true;
        extraCraftMsg = "广告加载中…";
        renderWorkshop();
        const result = await sdk?.requestRewardedAd?.();
        if (result?.rewarded) {
          sfx("victory"); sdk?.happytime?.();
          craftQuota++;
          extraCraftMsg = "观看广告成功！获得 +1 次额外加工机会。";
        } else {
          extraCraftMsg = "广告未完成，暂未获得额外次数。";
        }
        saveGame();
        renderWorkshop();
      });
      $("workshop-topup-craft")?.addEventListener("click", () => {
        if (topupUsedThisVisit) return;
        sfx("victory"); sdk?.happytime?.();
        topupUsedThisVisit = true;
        craftQuota += 3;
        extraCraftMsg = "💎 充值补给接口接入中；体验礼遇已为你免费补充 +3 次加工机会！";
        saveGame();
        renderWorkshop();
      });
      $("launch-leap-btn")?.addEventListener("click", () => {
        const steps = journey.buffs.pendingLeap || 4;
        journey.buffs.pendingLeap = 0;
        mashupStage?.dispose?.(); mashupStage = null;
        card.hidden = true; card.dataset.kind = "";
        card.classList.remove("is-fullscreen-3d", "is-workshop-3d");
        activeEventRefresh = null;
        sdk?.gameplayStop?.();
        saveGame();
        runLeap(steps);
      });

      const scrapBtn = $("scrap-search");
      if (scrapBtn) {
        scrapBtn.onclick = () => {
          const all = D.items.flatMap(x => x.parts), missing = all.filter(p => !bag.some(q => q.id === p.id));
          if (!missing.length) { sfx("click"); scrapState = { used: true, disabled: true, key: "基础零件已收集齐，可继续尝试配方" }; renderWorkshop(); return; }
          sfx("assemble");
          const p = missing[Math.floor(Math.random() * missing.length)];
          bag.push(p);
          scrapState = { used: true, disabled: true, key: "找到：{emoji} {partName}！重新查看配方", params: { emoji: p.emoji, partName: p.name } };
          renderWorkshop();
        };
      }
      body.querySelectorAll("[data-craft]").forEach(btn => btn.onclick = () => {
        const recipe = recipes.find(r => r.id === btn.dataset.craft);
        if (discoveries.has(recipe.id)) return;
        sfx("victory");
        sdk?.happytime?.();
        discoveries.add(recipe.id); craftedNow.add(recipe.id); stars += 3;
        $("star-count").textContent = stars; discoveryState = null; refreshDiscoveryText(); renderCodex();
        const card = body.querySelector('[data-recipe-card="' + recipe.id + '"]');
        if (card) {
          card.querySelector(".recipe-status").textContent = t("制作成功！作品已加入图鉴，奖励 +3 星。");
          card.querySelector("button").disabled = true;
          card.querySelector("button").textContent = t("已发现");
        }
      });
      body.querySelectorAll("[data-tool-craft]").forEach(btn => btn.onclick = () => {
        const item = toolRecipes.find(x => x.id === btn.dataset.toolCraft);
        const missing = Object.entries(item.cost).filter(([n, v]) => materials[n] < v);
        if (missing.length) {
          sfx("error");
          toolStatusState = { key: "材料不足：{missing}；请继续探索森林、海岸或遗迹。", params: { missing: formatMissingCost(item.cost) } };
          $("tool-craft-status").textContent = t(toolStatusState.key, toolStatusState.params);
          return;
        }
        sfx("assemble");
        Object.entries(item.cost).forEach(([n, v]) => materials[n] -= v);
        tools[item.id]++; guideCraftedTool = true;
        toolStatusState = { key: "{toolName} 制作完成，已经放入库存。", params: { toolName: item.name } };
        renderInventory(); renderWorkshop(); renderGuide();
      });
    }
    activeEventRefresh = renderWorkshop;
    renderWorkshop(); finish();

  } else if (k === "解答关") {
    titleState = { key: "知识小挑战" };
    const allBank = window.GAME_QUIZ_BANK || [];
    const zhOnlyTypes = new Set(window.GAME_QUIZ_ZH_ONLY_TYPES || ["古诗", "成语接龙"]);
    const isEnQuiz = () => window.I18N?.getLang?.() === "en";
    const getActiveBank = () => (isEnQuiz() ? allBank.filter(item => !zhOnlyTypes.has(item.type)) : allBank);
    const buildOrder = (bank, totalCount) => {
      const categories = [...new Set(bank.map(item => item.type))];
      const startCategory = (lap + pos + challengeCount) % categories.length;
      return Array.from({ length: totalCount }, (_, offset) => {
        const type = categories[(startCategory + offset) % categories.length];
        const pool = bank.filter(item => item.type === type);
        return pool[(lap + challengeCount + offset) % pool.length];
      });
    };
    const total = Math.min(2 + Math.floor((lap - 1) / 2), 4);
    let qindex = 0, score = 0, finished = false, skipped = false, quizFeedbackKey = "选一个答案", quizCardName = null;
    let order = buildOrder(getActiveBank(), total);
    descState = { key: isEnQuiz() ? "题目涵盖猜谜、科普、简单数学、世界历史和生活常识。历史题可查看资料来源；题目已随游戏打包，可花 3 星跳过。" : "题目涵盖古诗、成语、猜谜、科普、简单数学、世界历史和生活常识。历史题可查看资料来源；题目已随游戏打包，可花 3 星跳过。" };
    const skip = document.createElement("button");
    skip.className = "item-choice challenge-skip";
    $("event-card").appendChild(skip);

    function showQuestion() {
      if (isEnQuiz()) {
        const enPool = getActiveBank();
        const enFallback = buildOrder(enPool, total);
        for (let i = qindex; i < order.length; i++) {
          if (zhOnlyTypes.has(order[i]?.type)) order[i] = enFallback[i];
        }
        if (descState.key.includes("古诗")) {
          descState = { key: "题目涵盖猜谜、科普、简单数学、世界历史和生活常识。历史题可查看资料来源；题目已随游戏打包，可花 3 星跳过。" };
        }
      } else if (descState.key === "题目涵盖猜谜、科普、简单数学、世界历史和生活常识。历史题可查看资料来源；题目已随游戏打包，可花 3 星跳过。") {
        descState = { key: "题目涵盖古诗、成语、猜谜、科普、简单数学、世界历史和生活常识。历史题可查看资料来源；题目已随游戏打包，可花 3 星跳过。" };
      }
      applyEventHeader();
      skip.textContent = t("用 3 颗星兑换通过");
      skip.disabled = finished;
      if (qindex >= total) {
        finished = true; skip.disabled = true;
        const reward = score + 1;
        $("event-content").innerHTML = '<div class="goal-card"><b>' + t("信号破译完成！") + '</b><p>' + t("答对 {score}/{total} 题，获得 +{reward} 星、下战敌舰初始护盾 -40%", { score, total, reward }) + (quizCardName ? ' · 🃏 ' + t("策略卡「{card}」×1", { card: t(quizCardName) }) : "") + '</p></div>';
        finish();
        return;
      }
      const item = order[qindex];
      const source = item.source ? '<span class="quiz-source-text">' + t("📎 资料来源：{source}", { source: t(item.source) }) + '</span>' : "";
      $("event-content").innerHTML =
        '<div class="goal-card"><small>' + t(item.type) + ' · ' + t("第 {index}/{total} 题", { index: qindex + 1, total }) + '</small><p><b>' + t(item.q) + '</b></p>' + source + '</div>' +
        item.opts.map((v, i) => '<button class="item-choice quiz-answer" data-answer="' + i + '" ' + (finished ? "disabled" : "") + '>' + t(v) + '</button>').join("") +
        '<p id="quiz-feedback">' + t(quizFeedbackKey) + '</p>' +
        (skipped ? '<p class="progress-copy">' + t("已花费 3 星跳过本关，不领取答题奖励。") + '</p>' : "");

      $("event-content").querySelectorAll("[data-answer]").forEach(btn => btn.onclick = () => {
        if (finished) return;
        if (Number(btn.dataset.answer) === item.ans) {
          score++; qindex++; quizFeedbackKey = "选一个答案";
          if (qindex >= total) {
            sfx("victory"); stars += score + 1; $("star-count").textContent = stars;
            journey.buffs.bossShieldBreak = Math.max(journey.buffs.bossShieldBreak || 0, 0.4);
            quizCardName = grantTacticalCard(score >= total ? "remote" : "step1").name;
          }
          else { sfx("assemble"); }
          showQuestion();
        } else {
          sfx("error");
          quizFeedbackKey = "再想想，可以重选；需要时可用星星跳过。";
          $("quiz-feedback").textContent = t(quizFeedbackKey);
        }
      });
    }
    skip.onclick = () => {
      if (finished) return;
      if (stars < 3) { sfx("error"); descState = { key: "星星不足：跳过需要 3 颗星。" }; applyEventHeader(); return; }
      sfx("click");
      stars -= 3; $("star-count").textContent = stars; finished = true; skipped = true;
      showQuestion(); finish(); skip.disabled = true;
    };
    activeEventRefresh = showQuestion;
    showQuestion();

  } else if (k === "挑战关") {
    const mode = challengeCount++ % 4;
    let level = lap;
    const labels = ["找不同", "收纳整理", "零件消除", "点亮电路"];
    const titleKey = labels[mode];
    titleState = { key: "{title} · Lv.{level}", params: { title: titleKey, level } };
    descState = { key: "挑战随圈数升级。已到达第 {lap} 圈；可以重玩旧等级，也可以花 3 星跳过且不领取通关奖励。", params: { lap } };
    const skip = document.createElement("button");
    skip.className = "item-choice challenge-skip";
    $("event-card").insertBefore(skip, $("event-content"));
    let completed = false, skippedChallenge = false, winReward = 0, renderModeUI = () => {};

    function refreshChallengeChrome() {
      titleState = { key: "{title} · Lv.{level}", params: { title: titleKey, level } };
      skip.textContent = t("用 3 颗星跳过（不领奖励）");
      skip.disabled = completed;
      applyEventHeader();
    }
    function lockChallenge() { $("event-content").querySelectorAll("button").forEach(button => button.disabled = true); }
    function win(reward) {
      if (completed) return;
      sfx("victory");
      sdk?.happytime?.();
      completed = true; winReward = reward; stars += reward;
      const cardMeta = grantTacticalCard(mode % 2 === 0 ? "dash3" : "shield");
      let buffNote = "";
      if (mode % 2 === 0) {
        journey.buffs.challengeShield = Math.min(16, (journey.buffs.challengeShield || 0) + 8);
        buffNote = t("下战开局护盾 +8");
      } else {
        journey.buffs.firstStrikeCrit = true;
        buffNote = t("下战首击必暴击 1.5 倍");
      }
      $("star-count").textContent = stars; skip.disabled = true; lockChallenge();
      $("event-content").insertAdjacentHTML("beforeend", '<p class="progress-copy">' + t("战舰校准完成！+{reward} 星 · {buff} · 策略卡「{card}」×1", { reward, buff: buffNote, card: t(cardMeta.name) }) + '</p>');
      finish();
    }
    skip.onclick = () => {
      if (completed) return;
      if (stars < 3) { sfx("error"); descState = { key: "星星不足：挑战关跳过需要 3 颗星。" }; applyEventHeader(); return; }
      sfx("click");
      stars -= 3; $("star-count").textContent = stars; completed = true; skippedChallenge = true; skip.disabled = true; lockChallenge();
      $("event-content").insertAdjacentHTML("afterbegin", '<p class="progress-copy">' + t("已花费 3 星跳过，本关不领取挑战奖励。") + '</p>');
      saveGame(); finish();
    };
    function oldLevels() {
      let h = '<div class="replay-levels"><b>' + t("重玩等级：") + '</b>';
      for (let n = 1; n <= lap; n++) h += '<button class="item-choice" data-level="' + n + '">' + (n === level ? t("Lv.{n}（重试）", { n }) : "Lv." + n) + '</button>';
      return h + '</div>';
    }
    function appendOldLevels() {
      $("event-card").querySelectorAll(".replay-levels").forEach(element => element.remove());
      $("event-card").insertAdjacentHTML("beforeend", oldLevels());
      $("event-card").querySelectorAll("[data-level]").forEach(btn => btn.onclick = () => { level = Number(btn.dataset.level); completed = false; skippedChallenge = false; winReward = 0; startGame(); });
    }

    function startGame() {
      completed = false; skippedChallenge = false; winReward = 0; skip.disabled = false; $("finish-event").hidden = true;
      descState = { key: "挑战随圈数升级。已到达第 {lap} 圈；可以重玩旧等级，也可以花 3 星跳过且不领取通关奖励。", params: { lap } };
      if (mode === 0) {
        const n = Math.min(4 + level, 9), base = ["🔧", "💡", "📻", "📡", "🔋", "⚙️", "🪵", "🦾", "✨"], left = base.slice(0, n), right = left.slice(), diffs = Math.min(1 + Math.floor((level - 1) / 2), n - 1), targets = new Set();
        while (targets.size < diffs) { targets.add(Math.floor(Math.random() * n)); }
        const alts = ["🧩", "🎈", "🔩", "🧲", "🪛"];
        [...targets].forEach((idx, j) => right[idx] = alts[j % alts.length]);
        let found = new Set(), tries = 0, limit = n + level;
        let diffStatusState = { key: "已找到 {found}/{diffs}", params: { found: 0, diffs } };

        renderModeUI = () => {
          refreshChallengeChrome();
          $("event-content").innerHTML =
            (skippedChallenge ? '<p class="progress-copy">' + t("已花费 3 星跳过，本关不领取挑战奖励。") + '</p>' : "") +
            '<div class="goal-card"><b>' + t("找出两排零件中的不同处") + '</b><p>' + t("找出 {diffs} 处不同；点第二排对应零件。最多点 {limit} 次。", { diffs, limit }) + '</p></div>' +
            '<button id="use-magnifier" class="item-choice" ' + (tools.magnifier && !completed && tries < limit ? "" : "disabled") + '>🔍 ' + t("使用放大镜（剩余 {count}）", { count: tools.magnifier }) + '</button>' +
            '<div class="diff-row">' + left.map(x => '<span class="diff-tile">' + x + '</span>').join("") + '</div>' +
            '<div class="diff-row">' + right.map((x, i) => '<button class="diff-tile ' + (found.has(i) ? "found" : "") + '" data-diff="' + i + '" ' + (found.has(i) || completed || tries >= limit ? "disabled" : "") + '>' + x + '</button>').join("") + '</div>' +
            '<p id="diff-status">' + t(diffStatusState.key, diffStatusState.params) + '</p>' +
            (winReward ? '<p class="progress-copy">' + t("挑战完成，获得 +{reward} 星！", { reward: winReward }) + '</p>' : "");
          $("event-content").querySelectorAll("[data-diff]").forEach(btn => btn.onclick = () => {
            if (completed || tries >= limit || found.has(Number(btn.dataset.diff))) return;
            tries++;
            const idx = Number(btn.dataset.diff);
            if (targets.has(idx)) {
              sfx("assemble");
              found.add(idx); btn.disabled = true; btn.classList.add("found");
              diffStatusState = { key: "找到了 {found}/{diffs}", params: { found: found.size, diffs } };
            } else {
              sfx("error");
              diffStatusState = { key: "这处相同，再仔细看看（{tries}/{limit}）", params: { tries, limit } };
            }
            $("diff-status").textContent = t(diffStatusState.key, diffStatusState.params);
            if (found.size === diffs) win(2 + Math.floor(level / 2));
            else if (tries >= limit) {
              sfx("error");
              diffStatusState = { key: "次数用完，可以重玩这个等级或用星兑换" };
              $("diff-status").textContent = t(diffStatusState.key);
              lockChallenge();
            }
          });
          $("use-magnifier").onclick = () => {
            if (completed || tries >= limit || !tools.magnifier) return;
            const idx = [...targets].find(x => !found.has(x)); if (idx === undefined) return;
            sfx("assemble");
            tools.magnifier--; guideUsedTool = true; renderInventory(); renderGuide(); found.add(idx);
            const target = $("event-content").querySelector('[data-diff="' + idx + '"]');
            target.disabled = true; target.classList.add("found");
            diffStatusState = { key: "放大镜指出了第 {index} 个零件的差异（{found}/{diffs}）", params: { index: idx + 1, found: found.size, diffs } };
            $("diff-status").textContent = t(diffStatusState.key, diffStatusState.params);
            $("use-magnifier").textContent = "🔍 " + t("使用放大镜（剩余 {count}）", { count: tools.magnifier });
            $("use-magnifier").disabled = tools.magnifier === 0;
            if (found.size === diffs) win(2 + Math.floor(level / 2));
          };
          appendOldLevels();
        };
      } else if (mode === 1) {
        const size = level === 1 ? 3 : level === 2 ? 4 : 5, blocked = level === 1 ? [4] : level === 2 ? [0, 3, 12, 15] : [12], total = size * size - blocked.length, pieces = total / 2;
        const openCells = size * size - blocked.length;
        let used = new Set(blocked), orient = "h", placed = 0, moveCount = 0, anchor = null;
        let packStatusState = null;

        renderModeUI = () => {
          refreshChallengeChrome();
          const cellMarkup = Array.from({ length: size * size }, (_, i) => {
            if (blocked.includes(i)) return '<span class="pack-cell blocked">×</span>';
            return '<button class="pack-cell ' + (used.has(i) ? "packed" : "") + '" data-cell="' + i + '" ' + (completed ? "disabled" : "") + '>' + (used.has(i) ? "🧩" : "") + '</button>';
          }).join("");
          const pieceMarkup = Array.from({ length: pieces - placed }, (_, i) =>
            '<button class="tray-part ' + (anchor === i ? "is-selected" : "") + '" data-piece="' + i + '" ' + (completed ? "disabled" : "") + '>🧩 ' + t("零件 {index}", { index: i + 1 }) + '</button>'
          ).join("");
          $("event-content").innerHTML =
            (skippedChallenge ? '<p class="progress-copy">' + t("已花费 3 星跳过，本关不领取挑战奖励。") + '</p>' : "") +
            '<div class="goal-card"><b>' + t("把零件整齐放进工具箱") + '</b><p>' + t("选择一个零件，再点空格；方向可切换。工具箱 {size}×{size}，需放好 {pieces} 个长零件。", { size, pieces }) + '</p><button id="orient" class="item-choice" ' + (completed ? "disabled" : "") + '>' + t("方向：{dir}（切换）", { dir: t(orient === "h" ? "横向" : "纵向") }) + '</button></div>' +
            '<div class="pack-grid" style="grid-template-columns:repeat(' + size + ',1fr)">' + cellMarkup + '</div>' +
            '<div class="part-tray">' + pieceMarkup + '</div>' +
            '<p id="pack-status">' + (packStatusState ? t(packStatusState.key, packStatusState.params) : t("已放好 {placed}/{pieces} · 操作 {moves}", { placed, pieces, moves: moveCount })) + '</p>' +
            (winReward ? '<p class="progress-copy">' + t("挑战完成，获得 +{reward} 星！", { reward: winReward }) + '</p>' : "");

          $("orient").onpointerup = event => { if (completed) return; sfx("click"); event.preventDefault(); orient = orient === "h" ? "v" : "h"; renderModeUI(); };
          $("event-content").querySelectorAll("[data-piece]").forEach(button => { button.onclick = () => { if (completed) return; sfx("click"); anchor = Number(button.dataset.piece); renderModeUI(); }; });
          $("event-content").querySelectorAll("[data-cell]").forEach(button => {
            button.onclick = () => {
              if (completed) return;
              if (anchor === null) { sfx("error"); packStatusState = { key: "先选一个零件" }; $("pack-status").textContent = t(packStatusState.key); return; }
              const index = Number(button.dataset.cell);
              const next = orient === "h" ? (index % size < size - 1 ? index + 1 : -1) : index + size;
              if (next < 0 || next >= size * size || blocked.includes(next) || used.has(index) || used.has(next)) {
                sfx("error"); packStatusState = { key: "这里放不下，请换位置或旋转方向" }; $("pack-status").textContent = t(packStatusState.key); return;
              }
              sfx("assemble");
              used.add(index); used.add(next); placed++; moveCount++; anchor = null; packStatusState = null; renderModeUI();
              const filledCellCount = [...used].filter(cell => !blocked.includes(cell)).length;
              if (placed === pieces && filledCellCount === openCells) {
                win(2 + Math.floor(level / 2));
              } else if (placed >= pieces) {
                packStatusState = { key: "还有空格没有放满，请继续调整" }; $("pack-status").textContent = t(packStatusState.key);
              }
            };
          });
          appendOldLevels();
        };
      } else if (mode === 2) {
        const size = 5, matchIcons = ["🔋", "💡", "📻", "⚙️"], goal = 3 + Math.floor(level / 2), limit = Math.max(5, 8 - level), g = Array.from({ length: size * size }, () => matchIcons[Math.floor(Math.random() * matchIcons.length)]);
        let first = null, turns = 0, cleared = 0, matchState = null;
        function matches() {
          const set = new Set();
          for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
            const i = y * size + x;
            if (x < size - 2 && g[i] === g[i + 1] && g[i] === g[i + 2]) { set.add(i); set.add(i + 1); set.add(i + 2); }
            if (y < size - 2 && g[i] === g[i + size] && g[i] === g[i + 2 * size]) { set.add(i); set.add(i + size); set.add(i + 2 * size); }
          }
          return set;
        }
        function hasPlayableSwap() {
          for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
            const i = y * size + x;
            for (const j of [x < size - 1 ? i + 1 : -1, y < size - 1 ? i + size : -1]) {
              if (j < 0) continue;
              [g[i], g[j]] = [g[j], g[i]];
              const ok = matches().size > 0;
              [g[i], g[j]] = [g[j], g[i]];
              if (ok) return true;
            }
          }
          return false;
        }
        function fill() {
          let guard = 0;
          do {
            let set = matches(), tries = 0;
            while (set.size && tries++ < 20) { set.forEach(i => g[i] = matchIcons[Math.floor(Math.random() * matchIcons.length)]); set = matches(); }
            if (hasPlayableSwap()) break;
            for (let i = 0; i < g.length; i++) g[i] = matchIcons[Math.floor(Math.random() * matchIcons.length)];
          } while (guard++ < 25);
        }
        fill();
        renderModeUI = () => {
          refreshChallengeChrome();
          $("event-content").innerHTML =
            (skippedChallenge ? '<p class="progress-copy">' + t("已花费 3 星跳过，本关不领取挑战奖励。") + '</p>' : "") +
            '<div class="goal-card"><b>' + t("连接同类零件，完成三消") + '</b><p>' + t("相邻交换，消除至少 3 个相同组件。目标 {goal} 个；剩余 {left} 步。", { goal, left: Math.max(0, limit - turns) }) + '</p></div>' +
            '<div class="match-grid">' + g.map((v, i) => '<button class="match-cell ' + (first === i ? "is-selected" : "") + '" data-match="' + i + '" ' + (turns >= limit || completed ? "disabled" : "") + '>' + v + '</button>').join("") + '</div>' +
            '<p id="match-status">' + (matchState ? t(matchState.key, matchState.params) : t("已消除 {cleared}/{goal}", { cleared, goal })) + '</p>' +
            (winReward ? '<p class="progress-copy">' + t("挑战完成，获得 +{reward} 星！", { reward: winReward }) + '</p>' : "");
          $("event-content").querySelectorAll("[data-match]").forEach(btn => btn.onclick = () => {
            if (completed || turns >= limit) return;
            const i = Number(btn.dataset.match);
            if (first === null) { sfx("click"); first = i; btn.classList.add("is-selected"); return; }
            const adjacent = Math.abs(first - i) === size || (Math.floor(first / size) === Math.floor(i / size) && Math.abs(first - i) === 1);
            if (!adjacent) { sfx("click"); first = i; renderModeUI(); return; }
            const a = first, b = i, temp = g[a]; g[a] = g[b]; g[b] = temp; first = null; turns++;
            const set = matches();
            if (!set.size) { sfx("error"); const tmp = g[a]; g[a] = g[b]; g[b] = tmp; matchState = { key: "没有连成三个，交换已还原，再试试" }; }
            else { sfx("assemble"); cleared += set.size; set.forEach(idx => g[idx] = matchIcons[Math.floor(Math.random() * matchIcons.length)]); fill(); matchState = { key: "已消除 {cleared}/{goal} · 剩余 {left} 步", params: { cleared, goal, left: Math.max(0, limit - turns) } }; }
            if (turns >= limit && cleared < goal) { sfx("error"); matchState = { key: "步数用完，可重玩这个等级或用星兑换" }; }
            renderModeUI();
            if (cleared >= goal) win(3 + Math.floor(level / 2));
          });
          appendOldLevels();
        };
      } else {
        const count = 5, switches = Array.from({ length: count }, (_, i) => i).sort(() => Math.random() - .5).slice(0, Math.min(2 + Math.floor(level / 2), 4));
        const lights = Array(count).fill(false), toggle = index => { for (const i of [index - 1, index, index + 1]) if (i >= 0 && i < count) lights[i] = !lights[i]; };
        switches.forEach(toggle); const limit = switches.length + 2; let moves = 0;
        renderModeUI = () => {
          refreshChallengeChrome();
          const complete = lights.every(x => !x);
          $("event-content").innerHTML =
            (skippedChallenge ? '<p class="progress-copy">' + t("已花费 3 星跳过，本关不领取挑战奖励。") + '</p>' : "") +
            '<div class="goal-card"><b>' + t("关闭全部警示灯") + '</b><p>' + t("按一个开关，会同时切换它和左右相邻的灯。请在 {limit} 步内关闭所有灯。", { limit }) + '</p><div class="circuit-row">' + lights.map((on, i) => '<button class="circuit-switch ' + (on ? "is-on" : "") + '" data-circuit="' + i + '" ' + (complete || moves >= limit || completed ? "disabled" : "") + ' aria-label="' + t("第{index}个开关，灯{state}", { index: i + 1, state: t(on ? "亮" : "灭") }) + '">' + (on ? "💡" : "⚫") + '</button>').join("") + '</div><p>' + (moves >= limit && !complete ? t("步数用完，可重试或跳过。") : t("已使用 {moves}/{limit} 步", { moves, limit })) + '</p></div>' +
            (winReward ? '<p class="progress-copy">' + t("挑战完成，获得 +{reward} 星！", { reward: winReward }) + '</p>' : "");
          $("event-content").querySelectorAll("[data-circuit]").forEach(button => button.onclick = () => {
            if (completed || moves >= limit) return;
            sfx("click");
            toggle(Number(button.dataset.circuit)); moves++; renderModeUI();
            if (lights.every(x => !x)) win(3 + Math.floor(level / 2));
          });
          appendOldLevels();
        };
      }
      activeEventRefresh = renderModeUI;
      renderModeUI();
    }
    startGame();

  } else if (k === "奇遇格") {
    const event = Math.floor(Math.random() * 5);
    if (event === 0) {
      const all = D.items.flatMap(x => x.parts), p = all[Math.floor(Math.random() * all.length)];
      if (!bag.some(x => x.id === p.id)) bag.push(p);
      sfx("assemble");
      titleState = { key: "旅行者的零件箱" };
      descState = { key: "旅行者送来组件：{emoji} {partName}，已加入背包。", params: { emoji: p.emoji, partName: p.name } };
      activeEventRefresh = applyEventHeader;
      applyEventHeader();
    } else if (event === 1) {
      sfx("victory");
      sdk?.happytime?.();
      stars += 2; $("star-count").textContent = stars;
      titleState = { key: "幸运发现" };
      descState = { key: "你捡到两颗星星，奖励 +2 星。" };
      activeEventRefresh = applyEventHeader;
      applyEventHeader();
    } else if (event === 2) {
      sfx("click");
      const bonusCard = grantTacticalCard();
      titleState = { key: "配方线索" };
      descState = { key: "线索：把灯具组件和收音机核心组合，可造出放声音的灯。额外送你 1 张「{card}」！", params: { card: bonusCard.name } };
      discoveryState = { key: "线索：灯具组件 + 收音机核心" };
      refreshDiscoveryText();
      activeEventRefresh = applyEventHeader;
      applyEventHeader();
    } else {
      const item = ({ 森林: "导线", 海岸: "导线", 遗迹: "齿轮" })[zone];
      titleState = { key: event === 3 ? "星际黑市交易站" : "漂流战备补给箱" };
      descState = { key: event === 3 ? "星际商人携带稀缺战备品路过，支持用星币救急！" : "补给箱里装满战备物资，可带走免费物资或花星币兑换遥控骰与飞船核心。" };
      let resolved = false, statusState = null;
      const renderEncounter = () => {
        applyEventHeader();
        const starBtnText = event === 3 ? t("领取 1 星路费") : t("领取 2 星");
        const matBtnText = event === 3 ? t("2 星换 {item} ×2", { item: t(item) }) : t("领取 {item} ×2", { item: t(item) });
        const repairBtn = journey.islandIntegrity < 100
          ? '<button class="item-choice" id="encounter-repair" ' + (resolved || stars < 4 ? "disabled" : "") + '>🛠️ ' + t("4 星雇无人机修岛 +30%") + '</button>'
          : '<button class="item-choice" id="encounter-remote" ' + (resolved || stars < 3 ? "disabled" : "") + '>🎲 ' + t("3 星买遥控骰 ×1") + '</button>';
        const partBtn = '<button class="item-choice" id="encounter-part" ' + (resolved || stars < 5 ? "disabled" : "") + '>🔫 ' + t("5 星购随机飞船配件 ×1") + '</button>';
        c.innerHTML = '<div class="goal-card"><b>' + t("只能选择一项") + '</b><div class="region-puzzle">' +
          '<button class="item-choice" id="encounter-stars" ' + (resolved ? "disabled" : "") + '>' + starBtnText + '</button>' +
          '<button class="item-choice" id="encounter-material" ' + (resolved ? "disabled" : "") + '>' + matBtnText + '</button>' +
          repairBtn + partBtn +
          '</div><p id="encounter-status">' + (statusState ? t(statusState.key, resolveParams(statusState.params)) : "") + '</p></div>';
        const resolve = () => { resolved = true; c.querySelectorAll("button").forEach(b => b.disabled = true); renderInventory(); $("star-count").textContent = stars; board(); finish(); };
        $("encounter-stars").onclick = () => {
          if (resolved) return;
          sfx("victory");
          stars += event === 3 ? 1 : 2;
          statusState = { key: "星币已放入背包。" };
          $("encounter-status").textContent = t(statusState.key);
          resolve();
        };
        $("encounter-material").onclick = () => {
          if (resolved) return;
          if (event === 3 && stars < 2) {
            sfx("error");
            statusState = { key: "星币不足，可以选择领取星币。" };
            $("encounter-status").textContent = t(statusState.key);
            return;
          }
          sfx("assemble");
          if (event === 3) stars -= 2;
          materials[item] += 2;
          statusState = { key: "获得 {item} ×2。", params: { item } };
          $("encounter-status").textContent = t(statusState.key, resolveParams(statusState.params));
          resolve();
        };
        $("encounter-repair")?.addEventListener("click", () => {
          if (resolved || stars < 4) return;
          sfx("victory");
          stars -= 4;
          journey.islandIntegrity = Math.min(100, journey.islandIntegrity + 30);
          statusState = { key: "无人机抢修完成！浮岛完好度升至 {pct}%。", params: { pct: journey.islandIntegrity } };
          $("encounter-status").textContent = t(statusState.key, resolveParams(statusState.params));
          resolve();
        });
        $("encounter-remote")?.addEventListener("click", () => {
          if (resolved || stars < 3) return;
          sfx("assemble");
          stars -= 3;
          grantTacticalCard("remote");
          statusState = { key: "购买成功！获得策略卡「遥控骰」×1。" };
          $("encounter-status").textContent = t(statusState.key);
          resolve();
        });
        $("encounter-part")?.addEventListener("click", () => {
          if (resolved || stars < 5) return;
          sfx("victory");
          stars -= 5;
          const pKeys = Object.keys(journey.shipParts);
          const pk = pKeys[Math.floor(Math.random() * pKeys.length)];
          journey.shipParts[pk]++;
          statusState = { key: "黑市采购成功！获得 {partName} ×1。", params: { partName: shipPartsMeta[pk].name } };
          $("encounter-status").textContent = t(statusState.key, resolveParams(statusState.params));
          resolve();
        });
      };
      activeEventRefresh = renderEncounter;
      renderEncounter();
    }
    if (event < 3) finish();

  } else if (k === "故障格") {
    titleState = { key: "浮岛电网危机" };
    descState = { key: "接通线路可修复浮岛 +10% 并将外星舰逼退 1 步；直接绕过则外星舰提前逼近 1 步！" };
    const base = [10, 12, 10, 10, 3, 12, 10, 10, 3], turns = [1, 2, 1, 2, 2, 3, 1, 3, 1];
    let resolved = false, moves = 0, fixMsgState = { key: "寻找能连通的路径。" };
    const pushBackAlien = () => {
      journey.islandIntegrity = Math.min(100, journey.islandIntegrity + 10);
      if (journey.threat.alertActive) {
        journey.threat.alertActive = false;
        journey.threat.stepsLeft = 1;
      } else {
        journey.threat.stepsLeft = Math.min(journey.threat.maxSteps, journey.threat.stepsLeft + 1);
      }
      board();
    };
    const mask = index => { const shift = turns[index] % 4, value = base[index]; return ((value << shift) | (value >> (4 - shift))) & 15; };
    const symbols = { 3: "└", 5: "│", 6: "┌", 9: "┘", 10: "─", 12: "┐" };
    function connected() {
      let index = 0, entry = 8; const visited = new Set();
      while (!visited.has(index)) {
        visited.add(index);
        const exits = mask(index); if (!(exits & entry)) return false;
        const exit = exits & ~entry;
        if (index === 8 && exit === 2) return true;
        const row = Math.floor(index / 3), column = index % 3;
        if (exit === 1 && row > 0) { index -= 3; entry = 4; }
        else if (exit === 2 && column < 2) { index++; entry = 8; }
        else if (exit === 4 && row < 2) { index += 3; entry = 1; }
        else if (exit === 8 && column > 0) { index--; entry = 2; }
        else return false;
      }
      return false;
    }
    function renderFault() {
      applyEventHeader();
      c.innerHTML =
        '<div class="goal-card"><b>⚡ ' + t("电源 → 电路 → 灯泡") + ' 💡</b><p>' + t("每点一次旋转90度。电流必须从左上格左侧进入，并从右下格右侧离开。") + '</p><div id="repair-grid" class="repair-grid">' + base.map((_, index) => '<button class="repair-wire" data-wire="' + index + '" aria-label="' + t("旋转第 {index} 段线路", { index: index + 1 }) + '" ' + (resolved ? "disabled" : "") + '>' + symbols[mask(index)] + '</button>').join("") + '</div><p id="fixmsg">' + t(fixMsgState.key, resolveParams(fixMsgState.params)) + '</p></div>' +
        (journey.buffs.glitchGuard && !resolved ? '<button id="use-shield-guard" class="item-choice">🛡️ ' + t("护盾卡免疫故障 (+10%护岛 退敌1步)") + '</button>' : "") +
        (journey.buffs.flameShield && !resolved ? '<button id="use-flame-fan" class="item-choice">🔥 ' + t("喷火扇烧穿故障 (+10%护岛 退敌1步)") + '</button>' : "") +
        '<button id="use-repair-kit" class="item-choice" ' + (tools.repairKit && !resolved ? "" : "disabled") + '>🧰 ' + t("使用维修包（剩余 {count}）", { count: tools.repairKit }) + '</button>' +
        '<button id="bypass" class="item-choice" ' + (resolved ? "disabled" : "") + '>' + t("绕过：拿零件（外星舰提前逼近 1 步）") + '</button>';
      $("use-shield-guard")?.addEventListener("click", () => {
        if (resolved || !journey.buffs.glitchGuard) return;
        sfx("victory");
        resolved = true; journey.buffs.glitchGuard = false;
        stars++; $("star-count").textContent = stars;
        pushBackAlien();
        fixMsgState = { key: "护盾卡抵消了短路故障！浮岛 +10% 并将外星舰逼退 1 步。" };
        renderTacticalCards(); renderFault(); finish();
      });
      $("use-flame-fan")?.addEventListener("click", () => {
        if (resolved || !journey.buffs.flameShield) return;
        sfx("victory");
        resolved = true; journey.buffs.flameShield = false;
        stars++; $("star-count").textContent = stars;
        pushBackAlien();
        fixMsgState = { key: "喷火扇烧穿短路点！浮岛 +10% 并将外星舰逼退 1 步。" };
        renderFault(); finish();
      });
      c.querySelectorAll("[data-wire]").forEach(button => button.onclick = () => {
        if (resolved) return;
        turns[Number(button.dataset.wire)]++; moves++;
        if (connected()) {
          sfx("victory");
          resolved = true; stars++; $("star-count").textContent = stars;
          pushBackAlien();
          fixMsgState = { key: "⚡ 电网接通！浮岛完好度 +10%，并将外星舰逼退 1 步。" };
          renderFault(); finish();
        } else {
          sfx("click");
          fixMsgState = { key: "已旋转 {moves} 次，继续接通线路。", params: { moves } };
          renderFault();
        }
      });
      $("use-repair-kit").onclick = () => {
        if (resolved || !tools.repairKit) return;
        sfx("victory");
        resolved = true; tools.repairKit--; guideUsedTool = true; renderInventory(); renderGuide();
        stars++; $("star-count").textContent = stars;
        pushBackAlien();
        fixMsgState = { key: "维修包快速修复完成！浮岛 +10% 并将外星舰逼退 1 步。" };
        renderFault(); finish();
      };
      $("bypass").onclick = () => {
        if (resolved) return;
        sfx("error");
        resolved = true;
        const all = D.items.flatMap(item => item.parts), part = all[Math.floor(Math.random() * all.length)];
        if (!bag.some(item => item.id === part.id)) bag.push(part);
        nextRollPenalty = 1;
        advanceThreatAfterTurn();
        board();
        fixMsgState = { key: "已绕过故障获 {partName}；但电网波动使外星舰提前逼近 1 步！", params: { partName: part.name } };
        renderFault(); finish();
      };
    }
    activeEventRefresh = renderFault;
    renderFault();

  } else if (k === "飞船工坊") {
    titleState = { key: "飞船工坊" };
    descState = { key: "用四个模块位配置飞船（含工坊奇葩混搭武器与外挂），提升战力后迎战外星舰队！" };
    finishLabelKey = "返回棋盘";
    let inBattle = false;

    function drawShip() {
      inBattle = false;
      applyEventHeader();
      const slotNames = ["船体", "引擎", "武器", "外挂"];
      const slotIcons = { 船体: "🛡️ ", 引擎: "🚀 ", 武器: "🔫 ", 外挂: "🧪 " };
      const boss = getCurrentBoss();
      const th = journey.threat;
      const perks = getHomePerks();
      const myPwr = getPlayerCombatPower();
      const bossPwr = getBossCombatPower(boss);
      const cards = slotNames.map(slot => '<section class="ship-slot"><h3>' + slotIcons[slot] + t(slot) + '</h3>' + shipModules.filter(m => m.slot === slot).map(m => {
        const unlocked = shipUnlocked.has(m.id), active = shipLoadout[slot] === m.id;
        const stat = m.hp ? t("耐久 {hp} · 护甲 {armor}", { hp: m.hp, armor: m.armor })
          : m.speed ? t("机动 {speed}", { speed: m.speed })
          : m.gadgetDesc ? t(m.gadgetDesc)
          : t("火力 {damage} · {kind}", { damage: m.damage, kind: t({ magnetic: "磁能", thermal: "热能", gravity: "引力", cryo: "冷凝", bio: "生物能", pulse: "脉冲" }[m.type] || "脉冲") });
        const cost = m.mashupId ? t("工坊混搭公式解锁") : m.cost ? formatCost(m.cost) : t("基础模块");
        const actionBtn = unlocked
          ? '<button class="item-choice" data-equip="' + m.id + '" ' + (active ? "disabled" : "") + '>' + t(active ? "已装配" : "装配") + '</button>'
          : m.mashupId
          ? '<button class="item-choice" disabled>' + t("需工坊混搭解锁") + '</button>'
          : '<button class="item-choice" data-build="' + m.id + '">' + t("制作") + '</button>';
        return '<div class="ship-module ' + (active ? "is-equipped" : "") + '"><div><b>' + m.emoji + ' ' + t(m.name) + '</b><small>' + stat + ' · ' + cost + '</small></div>' + actionBtn + '</div>';
      }).join("") + '</section>').join("");

      const rewardPreview = boss.rewardPart
        ? t("+{stars} 星 · {mat} ×{matCount} · {part} · {card}", { stars: boss.rewardStars, mat: t(boss.rewardMat), matCount: boss.rewardMatCount, part: t(getResName(boss.rewardPart)), card: t(TACTICAL_CARDS.find(x => x.id === boss.rewardCard)?.name || "精准1步") })
        : t("+{stars} 星 · {mat} ×{matCount} · {card}", { stars: boss.rewardStars, mat: t(boss.rewardMat), matCount: boss.rewardMatCount, card: t(TACTICAL_CARDS.find(x => x.id === boss.rewardCard)?.name || "遥控骰") });
      const perkNote = (perks.bonusHp || perks.bonusDamage || perks.bonusShield || perks.bonusEnergy)
        ? t("家园战前加成：耐久 +{hp} · 火力 +{dmg} · 护盾 +{shield} · 初始能量 +{en}", { hp: perks.bonusHp, dmg: perks.bonusDamage, shield: perks.bonusShield, en: perks.bonusEnergy })
        : t("提示：升级岛中央家园并添置家具，可解锁永久战斗加成！");

      const activeBuffChips = [
        journey.buffs.bossShieldBreak ? '<span class="perk-chip">📡 ' + t("敌盾 -{pct}%", { pct: Math.round(journey.buffs.bossShieldBreak * 100) }) + '</span>' : "",
        journey.buffs.challengeShield ? '<span class="perk-chip">⏱️ ' + t("校准盾 +{n}", { n: journey.buffs.challengeShield }) + '</span>' : "",
        journey.buffs.firstStrikeCrit ? '<span class="perk-chip">⚡ ' + t("首击1.5倍暴击") + '</span>' : "",
        journey.buffs.overchargeAtk ? '<span class="perk-chip">🔥 ' + t("过载火力 +{n}", { n: journey.buffs.overchargeAtk }) + '</span>' : "",
        journey.buffs.fruitPower ? '<span class="perk-chip">🍎 ' + t("果实 +4攻+6盾") + '</span>' : ""
      ].filter(Boolean).join("");

      c.innerHTML =
        '<div class="goal-card"><b>🛸 ' + t("第 {wave} 波目标：{boss}", { wave: th.wave, boss: t(boss.name) }) + (th.alertActive ? " · " + t("🚨 已抵近！") : " · " + t("还剩 {steps} 步抵达", { steps: th.stepsLeft })) + ' · ' + t("我方战力 {myPwr} vs 敌舰 {bossPwr}", { myPwr, bossPwr }) + '</b><p>' + t("特性：{element} · 推荐弱点：{weak}", { element: t({ bio: "生物能", thermal: "热能", gravity: "引力", magnetic: "磁能", cryo: "冷凝" }[boss.type]), weak: t({ bio: "生物能", thermal: "热能", gravity: "引力", magnetic: "磁能", cryo: "冷凝" }[boss.weak]) }) + '</p><small>' + t("首胜击退战利品：{reward}", { reward: rewardPreview }) + '</small><br><small>' + perkNote + '</small>' + (activeBuffChips ? '<div class="ship-buff-row">' + activeBuffChips + '</div>' : "") + '</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px">' +
          '<button id="ship-eat-fruit" class="item-choice" ' + (!journey.garden.fruits || journey.buffs.fruitPower ? "disabled" : "") + '>🍎 ' + t(journey.buffs.fruitPower ? "战前果实增益已激活 (+4攻 +6盾)" : "吃果备战 (下战攻+4 盾+6 · 余 {n})", { n: journey.garden.fruits }) + '</button>' +
          '<button id="ship-star-overcharge" class="item-choice" ' + (stars < 4 || journey.buffs.overchargeAtk ? "disabled" : "") + '>⚡ ' + t(journey.buffs.overchargeAtk ? "过载火力已就绪" : "4 星购买武器过载 (+4攻)") + '</button>' +
          (journey.islandIntegrity < 100 ? '<button id="ship-star-repair" class="item-choice" ' + (stars < 4 ? "disabled" : "") + '>🔧 ' + t("4 星紧急修岛 (+25% · 现 {pct}%)", { pct: journey.islandIntegrity }) + '</button>' : "") +
        '</div>' +
        '<div class="ship-layout">' + cards + '</div>' +
        '<div class="goal-card"><b>' + t("当前配置") + '</b><p>' + slotNames.map(slot => { const m = shipModules.find(x => x.id === shipLoadout[slot]); return m ? m.emoji + " " + t(slot) + "：" + t(m.name) : "🧪 " + t(slot) + "：" + t("未装配（去工坊混搭解锁）"); }).join("<br>") + '</p></div>' +
        '<div id="battle-result"></div><button id="start-battle" class="primary-button">⚔️ ' + t("出击迎战「{boss}」", { boss: t(boss.name) }) + '</button>';
      c.querySelectorAll("[data-equip]").forEach(btn => btn.onclick = () => { sfx("click"); const m = shipModules.find(x => x.id === btn.dataset.equip); shipLoadout[m.slot] = m.id; saveGame(); drawShip(); });
      $("ship-eat-fruit")?.addEventListener("click", () => {
        if (!journey.garden.fruits || journey.buffs.fruitPower) return;
        sfx("victory");
        journey.garden.fruits--;
        journey.buffs.fruitPower = true;
        board(); saveGame(); drawShip();
      });
      $("ship-star-overcharge")?.addEventListener("click", () => {
        if (stars < 4 || journey.buffs.overchargeAtk) return;
        sfx("assemble");
        stars -= 4; $("star-count").textContent = stars;
        journey.buffs.overchargeAtk = 4;
        board(); saveGame(); drawShip();
      });
      $("ship-star-repair")?.addEventListener("click", () => {
        if (stars < 4 || journey.islandIntegrity >= 100) return;
        sfx("victory");
        stars -= 4; $("star-count").textContent = stars;
        journey.islandIntegrity = Math.min(100, journey.islandIntegrity + 25);
        board(); saveGame(); drawShip();
      });
      c.querySelectorAll("[data-build]").forEach(btn => btn.onclick = () => {
        const m = shipModules.find(x => x.id === btn.dataset.build);
        if (!m || shipUnlocked.has(m.id)) return;
        const enough = Object.entries(m.cost).every(([n, v]) => getResCount(n) >= v);
        if (!enough) {
          sfx("error");
          descState = { key: "材料不足：{missing}。在地图探索或拆解废弃飞船可获取所需配件。", params: { missing: formatMissingCost(m.cost) } };
          applyEventHeader();
          return;
        }
        sfx("assemble");
        spendResCost(m.cost);
        shipUnlocked.add(m.id); shipLoadout[m.slot] = m.id;
        descState = { key: "用四个模块位配置飞船（含工坊奇葩混搭武器与外挂），提升战力后迎战外星舰队！" };
        renderInventory(); board(); drawShip();
      });
      $("start-battle").onclick = () => { sfx("click"); fight(); };
    }

    function fight() {
      inBattle = true;
      sdk?.gameplayStart?.();
      $("finish-event").hidden = true;
      const waveBoss = getCurrentBoss();
      const homePerks = getHomePerks();
      window.BATTLE_SCENE.mount({
        container: c, modules: shipModules, loadout: shipLoadout, unlocked: [...shipUnlocked],
        battleNumber: battleCount + 1, buffs: journey.buffs, enemyConfig: waveBoss, homePerks,
        onExit: () => {
          if (journey.islandIntegrity <= 0) {
            showIslandCrash();
          } else {
            drawShip(); finish();
          }
        },
        onResult: result => {
          battleCount++; renderGuide();
          if (result.won) {
            sdk?.happytime?.();
            let extraClearStars = 0;
            const justClearedCampaign = waveBoss.wave === 4 && !journey.campaignCleared;
            if (justClearedCampaign) {
              journey.campaignCleared = true;
              extraClearStars = 10;
            }
            stars += (waveBoss.rewardStars || 4) + extraClearStars;
            if (waveBoss.rewardMat && waveBoss.rewardMatCount) materials[waveBoss.rewardMat] += waveBoss.rewardMatCount;
            if (waveBoss.rewardPart && waveBoss.rewardPart in journey.shipParts) journey.shipParts[waveBoss.rewardPart]++;
            const cardMeta = grantTacticalCard(waveBoss.rewardCard || null);
            $("star-count").textContent = stars;
            const nextWave = (journey.threat.wave || 1) + 1;
            const nextSteps = getWaveMaxSteps(nextWave);
            journey.threat.wins = (journey.threat.wins || 0) + 1;
            journey.threat.wave = nextWave;
            journey.threat.maxSteps = nextSteps;
            journey.threat.stepsLeft = nextSteps;
            journey.threat.alertActive = false;
            journey.threat.overdueRolls = 0;
            const rewardSummary = waveBoss.rewardPart
              ? t("获得 +{stars} 星、{mat} ×{cnt}、{part} 与策略卡「{card}」", { stars: (waveBoss.rewardStars || 4) + extraClearStars, mat: t(waveBoss.rewardMat), cnt: waveBoss.rewardMatCount, part: t(getResName(waveBoss.rewardPart)), card: t(cardMeta.name) })
              : t("获得 +{stars} 星、{mat} ×{cnt} 与策略卡「{card}」", { stars: (waveBoss.rewardStars || 4) + extraClearStars, mat: t(waveBoss.rewardMat), cnt: waveBoss.rewardMatCount, card: t(cardMeta.name) });
            result.rewardHeadline = justClearedCampaign
              ? "🏆 " + t("浮岛守护大通关！击退第 4 波外星主力（已开启无尽防卫挑战）")
              : "🏆 " + t("击退第 {wave} 波「{boss}」！", { wave: waveBoss.wave, boss: t(waveBoss.name) });
            result.rewardDetail = rewardSummary;
            renderInventory(); board();
            setBoardMessage("🎉 击退第 {wave} 波「{boss}」！第 {nextWave} 波将在 {steps} 步后抵达。", { wave: waveBoss.wave, boss: waveBoss.name, nextWave, steps: nextSteps });
          } else {
            journey.islandIntegrity = Math.max(0, journey.islandIntegrity - 30);
            journey.threat.alertActive = false;
            journey.threat.stepsLeft = 3;
            journey.threat.overdueRolls = 0;
            board();
            if (journey.islandIntegrity <= 0) {
              setBoardMessage("🚨 浮岛完好度归零！返回浮岛将执行迫降急救。");
            } else {
              setBoardMessage("外星突袭造成浮岛完好度降至 {pct}%！争取到 3 步重整时间，回中央家园修复或改船再战。", { pct: journey.islandIntegrity });
            }
          }
          saveGame();
        }
      });
    }
    activeEventRefresh = () => {
      if (inBattle) applyEventHeader();
      else drawShip();
    };
    drawShip(); finish();

  } else {
    sfx("victory");
    sdk?.happytime?.();
    stars += 2;
    $("star-count").textContent = stars;
    const bonusCard = grantTacticalCard();
    descState = { key: "完成一圈！额外获得 +2 星与策略卡「{card}」×1，继续强化飞船迎接外星波次。", params: { card: bonusCard.name } };
    activeEventRefresh = applyEventHeader;
    applyEventHeader();
    finish();
  }
  renderGuide(); saveGame();
}

$("ship-button").onclick = () => { if (sdk?.isPaused?.() || isMoving || !$("event-card").hidden) return; sfx("click"); open("飞船工坊"); };
$("roll-button").onclick = async () => {
  if (sdk?.isPaused?.() || isMoving || !$("event-card").hidden || journey.restUntil > Date.now()) return;
  const spent = J.spendEnergy(journey.energy); journey.energy = spent.state;
  if (!spent.ok) { sfx("error"); sdk?.gameplayStop?.(); energyPanel(); $("energy-dialog").showModal(); tickJourney(); return; }
  if (getHomePerks().fastWake && journey.energy.rolls % 3 === 0) journey.energy = J.addEnergy(journey.energy, 1);
  sdk?.gameplayStart?.();
  const bonus = journey.buffs.rollBonus || 0;
  journey.buffs.rollBonus = 0;
  const snapshot = progressSnapshot(), face = J.chooseDie(pos, kinds, nextRollPenalty, Math.random, journey.avoidRareNext), advance = Math.max(1, face - nextRollPenalty + bonus);
  journey.pending = { snapshot, face, advance }; saveGame(); await runJourney(journey.pending);
};
$("home-button").onclick = () => { if (sdk?.isPaused?.() || isMoving || !$("event-card").hidden) return; sfx("click"); open("家园"); };
$("explore-button").onclick = () => { if (sdk?.isPaused?.() || isMoving || !$("event-card").hidden || journey.restUntil > Date.now()) return; sfx("click"); sdk?.gameplayStart?.(); exploreRegion(); };

const tileDescriptions = {
  "森林关": "四季森林：春季收树苗、夏季采花、秋季摘果，冬季限时砍伐。",
  "物品关": "拆解旧物并组装新作品。",
  "奇遇格": "可能遇到旅人、补给或配方线索。",
  "工坊关": "制作工具或尝试作品配方。",
  "挑战关": "完成找不同、收纳、消除或电路挑战。",
  "解答关": "回答知识问题赢取星币。",
  "故障格": "旋转零件接通电路，或者消耗维修包。",
  "悠闲格": "休息两分钟，看看小猫或太阳系。",
  "回退格": "返回本次掷骰前的出发点。",
  "建筑格": "使用材料建造或升级家园。",
  "探险格": "选择前往海岸线寻宝或遗迹机关探险。",
  "终点": "完成一圈的旅程。"
};

window.addEventListener("island-home-selected", () => {
  if (sdk?.isPaused?.() || isMoving || !$("event-card").hidden) return;
  sfx("click");
  open("家园");
});
window.addEventListener("island-threat-selected", () => {
  if (sdk?.isPaused?.() || isMoving || !$("event-card").hidden) return;
  sfx("click");
  open("飞船工坊");
});

const enterPreviewTile = index => {
  if (isMoving || !$("event-card").hidden) return;
  pos = index; journey.restUntil = 0; journey.forestRun = null;
  if (kinds[index] === "回退格") {
    pos = (index - 1 + kinds.length) % kinds.length; board();
    journey.pending = { snapshot: progressSnapshot(), face: 1, advance: 1 };
    saveGame(); runJourney(journey.pending); return;
  }
  board();
  if (kinds[index] === "森林关") {
    const rawSeason = document.getElementById("preview-season")?.value ?? "auto";
    showForest(false, rawSeason === "auto" ? null : Number(rawSeason));
  }
  else open(kinds[index]);
  saveGame();
};

function renderTileTip(index) {
  const kind = kinds[index], tip = $("tile-tip");
  if (!kind || !tip) return;
  tileTipIndex = index;
  tip.innerHTML = '<button class="tile-tip-close" aria-label="' + t("关闭说明") + '">×</button><b>' + t("第 {tile} 格 · {kind}", { tile: index + 1, kind: t(kind) }) + '</b><p>' + t(tileDescriptions[kind]) + '</p>' + (previewMode ? '<button class="item-choice" data-preview-tile="' + index + '">' + t("进入此格试玩") + '</button>' : "");
  tip.hidden = false;
  tip.querySelector("button").onclick = () => { tip.hidden = true; tileTipIndex = null; };
  const enter = tip.querySelector("[data-preview-tile]");
  if (enter) enter.onclick = () => { tip.hidden = true; tileTipIndex = null; enterPreviewTile(index); };
}

window.addEventListener("map-tile-selected", event => {
  if (sdk?.isPaused?.() || isMoving || !$("event-card").hidden) return;
  renderTileTip(event.detail.index);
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

$("goal-select").onchange = event => { journey.goalId = event.target.value; renderGoal(); saveGame(); };
$("energy-button").onclick = () => { if (sdk?.isPaused?.() || isMoving) return; sfx("click"); sdk?.gameplayStop?.(); energyPanel(); $("energy-dialog").showModal(); tickJourney(); };
$("close-energy").onclick = () => { sfx("click"); $("energy-dialog").close(); };
$("finish-event").onclick = () => {
  if (sdk?.isPaused?.()) return;
  if ($("event-card").dataset.kind === "悠闲格") {
    if (journey.restUntil > Date.now()) return;
    journey.restUntil = 0; restView?.dispose(); restView = null;
  }
  salvageView?.dispose?.(); salvageView = null;
  regionView?.dispose?.(); regionView = null;
  forestView?.dispose?.(); forestView = null;
  mashupStage?.dispose?.(); mashupStage = null;
  sfx("click");
  sdk?.gameplayStop?.();
  $("event-card").hidden = true; $("event-card").dataset.kind = "";
  $("event-card").classList.remove("is-fullscreen-3d", "is-workshop-3d");
  $("event-content").innerHTML = "";
  activeEventRefresh = null;
  const idleHint = getIdleBoardHint();
  setBoardMessage(idleHint.key, idleHint.params);
  selected = null; saveGame(); tickJourney();
};

loadGame(); loadJourney();
$("star-count").textContent = stars;
renderInventory(); board(); renderGuide(); setDie(journey.lastDie);
{
  const idleHint = getIdleBoardHint();
  setBoardMessage(idleHint.key, idleHint.params);
}
if (journey.lastAdvance) setDiceResult("上次 {face} 点 · 前进 {advance} 格", { face: journey.lastDie, advance: journey.lastAdvance });
else setDiceResult("等待掷骰");
refreshDiscoveryText();
if (journey.pending) runJourney(journey.pending);
else if (journey.forestRun) showForest(true);
else if (journey.restUntil) showRest();
tickJourney(); setInterval(tickJourney, 1000);
window.addEventListener("focus", tickJourney);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) sdk?.gameplayStop?.();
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
$("reset-button").onclick = () => {
  if (confirm(t("确定清空本机保存的游戏进度吗？此操作无法撤销。"))) {
    localStorage.removeItem(SAVE_KEY);
    location.reload();
  }
};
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
