/**
 * 2.5D Multi-Layer Mechanical Alien Ship Disassembly Puzzle.
 * Layered blueprint disassembly: cut ordered power conduits -> unscrew corner hex bolts (some reinforced ×2)
 * -> remove upper overlapping armor plates -> extract exposed glowing ship cores & secret data chip.
 * Mistake limit or overload timer exhaustion detonates the core, destroying the salvaged ship!
 */

const t = (...args) => (window.t ? window.t(...args) : args[0]);
const sfx = (name) => window.AUDIO_MANAGER?.play?.(name);

const CORE_META = {
  plasmaCore: { id: "plasmaCore", name: "离子炮芯", emoji: "🔫", x: 50, y: 26, color: "#fb7185" },
  titaniumPlate: { id: "titaniumPlate", name: "钛合金板", emoji: "🛡️", x: 28, y: 50, color: "#38bdf8" },
  warpCoil: { id: "warpCoil", name: "曲速能量环", emoji: "⚡", x: 72, y: 50, color: "#facc15" },
  alloyBeam: { id: "alloyBeam", name: "星际合金梁", emoji: "🪵", x: 50, y: 74, color: "#4ade80" }
};

const TIER_SPECS = [
  {
    tier: 1,
    name: "星际侦察艇",
    badge: "难度 I",
    hullColor: "#38bdf8",
    maxErrors: 3,
    timeLimit: 75,
    secretStars: 0,
    conduits: [
      { id: 1, label: "① 电磁供能", toPlate: "plateB", sx: 11, sy: 44, ex: 24, ey: 48 }
    ],
    plates: [
      {
        id: "plateA", name: "前舷鼻锥甲", z: 32, x: 24, y: 15, w: 52, h: 24,
        blockedBy: [], conduit: null, coversCores: ["plasmaCore"],
        bolts: [{ id: "bA1", x: 10, y: 50, hp: 1 }, { id: "bA2", x: 90, y: 50, hp: 1 }]
      },
      {
        id: "plateB", name: "中舱主护甲", z: 24, x: 16, y: 32, w: 68, h: 32,
        blockedBy: ["plateA"], conduit: 1, coversCores: ["titaniumPlate", "warpCoil"],
        bolts: [{ id: "bB1", x: 10, y: 74, hp: 1 }, { id: "bB2", x: 90, y: 74, hp: 1 }]
      },
      {
        id: "plateC", name: "舰尾引擎盖", z: 18, x: 26, y: 60, w: 48, h: 25,
        blockedBy: ["plateB"], conduit: null, coversCores: ["alloyBeam"],
        bolts: [{ id: "bC1", x: 14, y: 58, hp: 1 }, { id: "bC2", x: 86, y: 58, hp: 1 }]
      }
    ]
  },
  {
    tier: 2,
    name: "磁暴突击舰",
    badge: "难度 II",
    hullColor: "#a855f7",
    maxErrors: 3,
    timeLimit: 60,
    secretStars: 2,
    conduits: [
      { id: 1, label: "① 左舷高压", toPlate: "plateL", sx: 10, sy: 26, ex: 22, ey: 46 },
      { id: 2, label: "② 舰尾稳压", toPlate: "plateAft", sx: 90, sy: 76, ex: 68, ey: 74 }
    ],
    plates: [
      {
        id: "plateTop", name: "前舱主控盖", z: 36, x: 27, y: 14, w: 46, h: 25,
        blockedBy: [], conduit: null, coversCores: ["plasmaCore"],
        bolts: [{ id: "bT1", x: 12, y: 48, hp: 1 }, { id: "bT2", x: 88, y: 48, hp: 1 }]
      },
      {
        id: "plateL", name: "左舷磁暴板", z: 28, x: 12, y: 34, w: 40, h: 32,
        blockedBy: ["plateTop"], conduit: 1, coversCores: ["titaniumPlate", "secret"],
        bolts: [{ id: "bL1", x: 16, y: 72, hp: 1 }, { id: "bL2", x: 80, y: 72, hp: 1 }]
      },
      {
        id: "plateR", name: "右舷导流板", z: 26, x: 48, y: 34, w: 40, h: 32,
        blockedBy: ["plateTop"], conduit: null, coversCores: ["warpCoil", "secret"],
        bolts: [{ id: "bR1", x: 20, y: 72, hp: 1 }, { id: "bR2", x: 84, y: 72, hp: 1 }]
      },
      {
        id: "plateAft", name: "反应堆尾甲", z: 18, x: 25, y: 61, w: 50, h: 25,
        blockedBy: ["plateL", "plateR"], conduit: 2, coversCores: ["alloyBeam"],
        bolts: [{ id: "bF1", x: 14, y: 60, hp: 1 }, { id: "bF2", x: 86, y: 60, hp: 1 }]
      }
    ]
  },
  {
    tier: 3,
    name: "烈焰重装母舰",
    badge: "难度 III",
    hullColor: "#f97316",
    maxErrors: 3,
    timeLimit: 52,
    secretStars: 2,
    conduits: [
      { id: 1, label: "① 左翼主闸", toPlate: "plateL", sx: 10, sy: 24, ex: 20, ey: 44 },
      { id: 2, label: "② 右翼副闸", toPlate: "plateR", sx: 90, sy: 24, ex: 80, ey: 44 },
      { id: 3, label: "③ 尾核保险", toPlate: "plateAft", sx: 90, sy: 80, ex: 68, ey: 74 }
    ],
    plates: [
      {
        id: "plateNose", name: "重装鼻锥甲", z: 42, x: 28, y: 14, w: 44, h: 24,
        blockedBy: [], conduit: null, coversCores: ["plasmaCore"],
        bolts: [{ id: "bN1", x: 12, y: 46, hp: 2 }, { id: "bN2", x: 88, y: 46, hp: 1 }]
      },
      {
        id: "plateMid", name: "中央互锁脊甲", z: 34, x: 33, y: 33, w: 34, h: 33,
        blockedBy: ["plateNose"], conduit: null, coversCores: ["secret"],
        bolts: [{ id: "bM1", x: 50, y: 20, hp: 2 }, { id: "bM2", x: 50, y: 80, hp: 1 }]
      },
      {
        id: "plateL", name: "左舷热能甲", z: 26, x: 11, y: 35, w: 35, h: 31,
        blockedBy: ["plateMid"], conduit: 1, coversCores: ["titaniumPlate"],
        bolts: [{ id: "bL1", x: 18, y: 24, hp: 1 }, { id: "bL2", x: 18, y: 76, hp: 2 }]
      },
      {
        id: "plateR", name: "右舷稳压甲", z: 26, x: 54, y: 35, w: 35, h: 31,
        blockedBy: ["plateMid"], conduit: 2, coversCores: ["warpCoil"],
        bolts: [{ id: "bR1", x: 82, y: 24, hp: 2 }, { id: "bR2", x: 82, y: 76, hp: 1 }]
      },
      {
        id: "plateAft", name: "尾椎聚变舱盖", z: 18, x: 26, y: 61, w: 48, h: 25,
        blockedBy: ["plateL", "plateR"], conduit: 3, coversCores: ["alloyBeam"],
        bolts: [{ id: "bA1", x: 14, y: 58, hp: 2 }, { id: "bA2", x: 86, y: 58, hp: 2 }]
      }
    ]
  },
  {
    tier: 4,
    name: "极地霜核旗舰",
    badge: "难度 IV",
    hullColor: "#67e8f9",
    maxErrors: 2,
    timeLimit: 45,
    secretStars: 3,
    conduits: [
      { id: 1, label: "① 极寒主线", toPlate: "plateL", sx: 10, sy: 24, ex: 20, ey: 44 },
      { id: 2, label: "② 霜盾副线", toPlate: "plateR", sx: 90, sy: 24, ex: 80, ey: 44 },
      { id: 3, label: "③ 核芯总闸", toPlate: "plateAft", sx: 90, sy: 80, ex: 68, ey: 74 }
    ],
    plates: [
      {
        id: "plateNose", name: "霜核破冰甲", z: 42, x: 28, y: 14, w: 44, h: 24,
        blockedBy: [], conduit: null, coversCores: ["plasmaCore"],
        bolts: [{ id: "bN1", x: 12, y: 46, hp: 2 }, { id: "bN2", x: 88, y: 46, hp: 2 }]
      },
      {
        id: "plateMid", name: "星环中央压盖", z: 34, x: 33, y: 33, w: 34, h: 33,
        blockedBy: ["plateNose"], conduit: null, coversCores: ["secret"],
        bolts: [{ id: "bM1", x: 50, y: 20, hp: 2 }, { id: "bM2", x: 50, y: 80, hp: 2 }]
      },
      {
        id: "plateL", name: "左舷超导甲", z: 26, x: 11, y: 35, w: 35, h: 31,
        blockedBy: ["plateMid"], conduit: 1, coversCores: ["titaniumPlate"],
        bolts: [{ id: "bL1", x: 18, y: 24, hp: 2 }, { id: "bL2", x: 18, y: 76, hp: 1 }]
      },
      {
        id: "plateR", name: "右舷冻能甲", z: 26, x: 54, y: 35, w: 35, h: 31,
        blockedBy: ["plateMid"], conduit: 2, coversCores: ["warpCoil"],
        bolts: [{ id: "bR1", x: 82, y: 24, hp: 1 }, { id: "bR2", x: 82, y: 76, hp: 2 }]
      },
      {
        id: "plateAft", name: "主推进封印甲", z: 18, x: 26, y: 61, w: 48, h: 25,
        blockedBy: ["plateL", "plateR"], conduit: 3, coversCores: ["alloyBeam"],
        bolts: [{ id: "bA1", x: 14, y: 58, hp: 2 }, { id: "bA2", x: 86, y: 58, hp: 2 }]
      }
    ]
  }
];

function buildHullSvg(color) {
  return (
    `<svg class="sal25d-hull-svg" viewBox="0 0 320 420" preserveAspectRatio="none" aria-hidden="true">` +
      `<path d="M160 14 L228 112 L298 205 L286 286 L220 310 L204 388 L116 388 L100 310 L34 286 L22 205 L92 112 Z" ` +
        `fill="#101f36" stroke="${color}" stroke-width="3" stroke-opacity="0.72"/>` +
      `<path d="M160 32 L212 118 L272 205 L264 270 L204 294 L190 368 L130 368 L116 294 L56 270 L48 205 L108 118 Z" ` +
        `fill="#0b1526" stroke="rgba(148,163,184,0.32)" stroke-width="1.5"/>` +
      `<ellipse cx="160" cy="396" rx="34" ry="8" fill="${color}" fill-opacity="0.35"/>` +
    `</svg>`
  );
}

function mount({ container, shipIndex = 0, planetId = null, onResult }) {
  window.ISLAND_MAP?.setPaused?.(true);

  const tierIdx = planetId
    ? Math.max(0, Math.min(TIER_SPECS.length - 1, Number(planetId) - 1))
    : Math.abs(Math.floor(Number(shipIndex) || 0)) % TIER_SPECS.length;
  const spec = TIER_SPECS[tierIdx];

  container.innerHTML =
    '<div class="sal25d-shell">' +
      '<div class="sal25d-top">' +
        '<div class="sal25d-title-pill">' +
          '<b id="sal-ship-name">🛸 ' + t(spec.name) + '</b>' +
          '<span class="sal25d-tier-tag">' + t(spec.badge) + '</span>' +
          '<em id="sal-progress">0/4</em>' +
        '</div>' +
        '<div class="sal25d-meters">' +
          '<span class="sal25d-stat is-stab" id="sal-stability"></span>' +
          '<span class="sal25d-stat is-time" id="sal-timer"></span>' +
        '</div>' +
      '</div>' +
      '<div class="sal25d-board" id="sal-board">' +
        '<img class="sal25d-bg" src="assets/salvage-drydock-bg.jpg?v=cg-v31" draggable="false" alt="">' +
        '<div class="sal25d-ship" id="sal-ship">' +
          buildHullSvg(spec.hullColor) +
          '<svg class="sal25d-cables" id="sal-cables" viewBox="0 0 100 100" preserveAspectRatio="none"></svg>' +
          '<div class="sal25d-cores" id="sal-cores"></div>' +
          '<div class="sal25d-plates" id="sal-plates"></div>' +
          '<div class="sal25d-switches" id="sal-switches"></div>' +
        '</div>' +
        '<canvas class="sal25d-fx scene3d-canvas" id="sal-fx"></canvas>' +
        '<div class="sal25d-boom-banner" id="sal-boom" hidden></div>' +
      '</div>' +
      '<div class="sal25d-bottom">' +
        '<div class="sal25d-hint" id="sal-hint"></div>' +
        '<div class="sal25d-actions">' +
          '<button type="button" id="sal-finish" class="primary-button"></button>' +
        '</div>' +
      '</div>' +
    '</div>';

  const boardEl = container.querySelector("#sal-board");
  const cablesEl = container.querySelector("#sal-cables");
  const coresEl = container.querySelector("#sal-cores");
  const platesEl = container.querySelector("#sal-plates");
  const switchesEl = container.querySelector("#sal-switches");
  const fxCanvas = container.querySelector("#sal-fx");
  const fCtx = fxCanvas.getContext("2d");
  const boomEl = container.querySelector("#sal-boom");
  const progressEl = container.querySelector("#sal-progress");
  const stabEl = container.querySelector("#sal-stability");
  const timerEl = container.querySelector("#sal-timer");
  const hintEl = container.querySelector("#sal-hint");
  const finishBtn = container.querySelector("#sal-finish");
  const nameEl = container.querySelector("#sal-ship-name");

  // Mutable puzzle state
  const cutConduits = new Set();
  const removedPlates = new Set();
  const collectedCores = new Set();
  const boltState = new Map();
  spec.plates.forEach((p) => {
    p.bolts.forEach((b) => boltState.set(b.id, { hp: b.hp, max: b.hp, plateId: p.id }));
  });

  let errorsLeft = spec.maxErrors;
  let timeLeft = spec.timeLimit;
  let timerStarted = false;
  let actionsTaken = 0;
  let secretCollected = false;
  let closed = false;
  let exploded = false;
  let finished = false;
  let hintState = { key: "按顺序切断 ⚡ 供能线 → 拧下压盖螺栓 → 移开重叠装甲 → 取出核芯！错序过载会引爆残骸！", params: null };
  let lastTickMs = performance.now();
  let shakeUntil = 0;
  let flashAlpha = 0;
  let rafId = 0;

  const particles = [];
  const shockwaves = [];
  const popups = [];

  function spawnSparks(px, py, color, count = 14, speed = 2.8) {
    const bw = Math.max(1, boardEl.clientWidth);
    const bh = Math.max(1, boardEl.clientHeight);
    const x = (px / 100) * bw;
    const y = (py / 100) * bh;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.4 + Math.random() * 0.9) * speed;
      particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.6,
        r: 2 + Math.random() * 3,
        color,
        life: 1.0
      });
    }
  }

  function addPopup(px, py, text, color = "#fde047") {
    const bw = Math.max(1, boardEl.clientWidth);
    const bh = Math.max(1, boardEl.clientHeight);
    popups.push({
      x: (px / 100) * bw,
      y: (py / 100) * bh - 10,
      text,
      color,
      life: 1.15
    });
  }

  function addShockwave(px, py, color, maxR = 140) {
    const bw = Math.max(1, boardEl.clientWidth);
    const bh = Math.max(1, boardEl.clientHeight);
    shockwaves.push({
      x: (px / 100) * bw,
      y: (py / 100) * bh,
      r: 8,
      maxR,
      color,
      life: 1.0
    });
  }

  function isPlateBlocked(plate) {
    return plate.blockedBy.some((upId) => !removedPlates.has(upId));
  }

  function isPlatePowered(plate) {
    return plate.conduit != null && !cutConduits.has(plate.conduit);
  }

  function getRemainingBolts(plate) {
    return plate.bolts.filter((b) => (boltState.get(b.id)?.hp || 0) > 0);
  }

  function isCoreCovered(coreId) {
    return spec.plates.some((p) => !removedPlates.has(p.id) && p.coversCores.includes(coreId));
  }

  function triggerExplode(reasonKey) {
    if (exploded || finished) return;
    exploded = true;
    finished = true;
    sfx("error");
    shakeUntil = performance.now() + 950;
    flashAlpha = 0.9;
    addShockwave(50, 50, "#ff5c38", 220);
    addShockwave(50, 50, "#fde047", 170);
    spawnSparks(50, 50, "#ff5c38", 42, 5.2);
    spawnSparks(50, 50, "#fbbf24", 28, 4.0);
    hintState = { key: reasonKey, params: null };
    boomEl.hidden = false;
    boomEl.innerHTML = '<span>💥</span><b>' + t("核心过载引爆！残骸彻底报废！") + '</b>';
    refreshHeader();
    setTimeout(() => {
      if (closed) return;
      closed = true;
      onResult?.({ parts: [], exploded: true, bonusStars: 0, secretBonus: false });
    }, 1100);
  }

  function recordMistake(px, py, reasonKey, reasonParams = null) {
    if (exploded || finished) return;
    timerStarted = true;
    actionsTaken++;
    errorsLeft = Math.max(0, errorsLeft - 1);
    sfx("error");
    shakeUntil = performance.now() + 340;
    spawnSparks(px, py, "#fb7185", 16, 3.2);
    addPopup(px, py, "⚠️ " + t("稳态 -1"), "#fda4af");
    hintState = { key: reasonKey, params: reasonParams };
    if (errorsLeft <= 0) {
      triggerExplode("连续误操作触发链式短路，外星战舰残骸已炸毁报废！");
      return;
    }
    renderBoard();
    refreshHeader();
  }

  function handleSuccessDone() {
    if (finished || exploded) return;
    finished = true;
    sfx("victory");
    addShockwave(50, 50, "#4ade80", 180);
    spawnSparks(50, 50, "#fde047", 28, 3.8);
    setTimeout(() => {
      if (closed) return;
      closed = true;
      onResult?.({
        parts: [...collectedCores],
        exploded: false,
        bonusStars: secretCollected ? spec.secretStars : 0,
        secretBonus: secretCollected
      });
    }, 520);
  }

  function refreshHeader() {
    nameEl.textContent = "🛸 " + t(spec.name);
    progressEl.textContent = `${collectedCores.size}/4`;
    const hearts = "🛡️".repeat(errorsLeft) + "💔".repeat(Math.max(0, spec.maxErrors - errorsLeft));
    stabEl.textContent = t("稳态 {n}/{max}", { n: errorsLeft, max: spec.maxErrors }) + " " + hearts;
    stabEl.classList.toggle("is-low", errorsLeft <= 1);
    const secStr = Math.max(0, timeLeft).toFixed(1) + "s";
    timerEl.textContent = "⏱️ " + secStr;
    timerEl.classList.toggle("is-low", timeLeft <= 12);
    hintEl.textContent = t(hintState.key, hintState.params || {});

    if (exploded) {
      finishBtn.disabled = true;
      finishBtn.textContent = "💥 " + t("残骸已损毁");
    } else if (collectedCores.size >= 4) {
      finishBtn.disabled = false;
      finishBtn.textContent = "✨ " + t("全部拆解完成 · 收取配件 (4/4)");
    } else if (actionsTaken === 0) {
      finishBtn.disabled = false;
      finishBtn.textContent = t("撤离船坞（不消耗残骸）");
    } else {
      finishBtn.disabled = false;
      finishBtn.textContent = t("见好就收 · 带走已拆配件 ({n}/4)", { n: collectedCores.size });
    }
  }

  function renderBoard() {
    if (closed) return;

    // SVG conduits
    cablesEl.innerHTML = spec.conduits.map((c) => {
      const isCut = cutConduits.has(c.id);
      const midX = (c.sx + c.ex) * 0.5;
      const d = `M ${c.sx} ${c.sy} Q ${midX} ${Math.min(c.sy, c.ey) - 6} ${c.ex} ${c.ey}`;
      return `<path class="sal25d-cable ${isCut ? "is-cut" : "is-live"}" d="${d}" />`;
    }).join("");

    // Conduit cut switches
    switchesEl.innerHTML = spec.conduits.map((c) => {
      const isCut = cutConduits.has(c.id);
      const prevUncut = spec.conduits.some((o) => o.id < c.id && !cutConduits.has(o.id));
      const cls = isCut ? "is-cut" : prevUncut ? "is-locked" : "is-ready";
      return (
        `<button type="button" class="sal25d-switch ${cls}" data-sal-conduit="${c.id}" ` +
          `style="left:${c.sx}%;top:${c.sy}%" ${isCut || exploded ? "disabled" : ""}>` +
          `${isCut ? "✓" : "✂️"} ${t(c.label)}` +
        `</button>`
      );
    }).join("");

    // Core sockets (Layer 3)
    const coreNodes = Object.values(CORE_META).map((cm) => {
      const got = collectedCores.has(cm.id);
      const covered = isCoreCovered(cm.id);
      const cls = got ? "is-got" : covered ? "is-covered" : "is-ready";
      return (
        `<button type="button" class="sal25d-core ${cls}" data-sal-core="${cm.id}" ` +
          `style="left:${cm.x}%;top:${cm.y}%;--core-col:${cm.color}" ${got || exploded ? "disabled" : ""}>` +
          `<span>${got ? "✅" : cm.emoji}</span>` +
          `<small>${t(cm.name)}</small>` +
        `</button>`
      );
    });
    if (spec.secretStars > 0) {
      const sCov = isCoreCovered("secret");
      const sCls = secretCollected ? "is-got" : sCov ? "is-covered" : "is-ready";
      coreNodes.push(
        `<button type="button" class="sal25d-core is-secret ${sCls}" data-sal-secret="1" ` +
          `style="left:50%;top:50%;--core-col:#fde047" ${secretCollected || exploded ? "disabled" : ""}>` +
          `<span>${secretCollected ? "✅" : "🎁"}</span>` +
          `<small>+${spec.secretStars}★</small>` +
        `</button>`
      );
    }
    coresEl.innerHTML = coreNodes.join("");

    // Stacked Armor Plates + Hex Bolts (Layers 2 & 1)
    platesEl.innerHTML = spec.plates.map((p) => {
      const removed = removedPlates.has(p.id);
      if (removed) return "";
      const blocked = isPlateBlocked(p);
      const powered = isPlatePowered(p);
      const boltsLeft = getRemainingBolts(p);
      const ready = !blocked && !powered && boltsLeft.length === 0;
      const cls = ready ? "is-ready" : powered ? "is-powered" : blocked ? "is-blocked" : "is-bolted";
      const boltsHtml = p.bolts.map((b) => {
        const st = boltState.get(b.id);
        if (!st || st.hp <= 0) return "";
        return (
          `<button type="button" class="sal25d-bolt ${st.hp > 1 ? "is-hard" : ""}" data-sal-bolt="${b.id}" ` +
            `style="left:${b.x}%;top:${b.y}%" ${exploded ? "disabled" : ""} aria-label="${t("螺栓")}">` +
            `${st.hp > 1 ? "🔩" + st.hp : "🔩"}` +
          `</button>`
        );
      }).join("");
      const badge = powered ? "⚡" + p.conduit : blocked ? "🔒" : boltsLeft.length ? `🔩×${boltsLeft.length}` : "🔓 " + t("点此掀开");
      return (
        `<div class="sal25d-plate ${cls}" data-sal-plate="${p.id}" ` +
          `style="left:${p.x}%;top:${p.y}%;width:${p.w}%;height:${p.h}%;z-index:${p.z}">` +
          `<button type="button" class="sal25d-plate-hit" data-sal-plate-hit="${p.id}" ${exploded ? "disabled" : ""}>` +
            `<b>${t(p.name)}</b>` +
            `<span>${badge}</span>` +
          `</button>` +
          boltsHtml +
        `</div>`
      );
    }).join("");

    // Bind conduit cut switches
    switchesEl.querySelectorAll("[data-sal-conduit]").forEach((btn) => {
      btn.onclick = () => {
        if (exploded || finished) return;
        const cid = Number(btn.dataset.salConduit);
        const conduit = spec.conduits.find((x) => x.id === cid);
        if (!conduit || cutConduits.has(cid)) return;
        const blocker = spec.conduits.find((o) => o.id < cid && !cutConduits.has(o.id));
        if (blocker) {
          recordMistake(conduit.sx, conduit.sy, "高压线路互锁！必须先切断 {prev}！", { prev: t(blocker.label) });
          return;
        }
        timerStarted = true;
        actionsTaken++;
        cutConduits.add(cid);
        sfx("shield");
        spawnSparks(conduit.ex, conduit.ey, "#38bdf8", 14, 2.8);
        addPopup(conduit.sx, conduit.sy, "✂️ " + t("已断电"), "#7dd3fc");
        hintState = { key: "已切断 {label}！现在可拧松对应装甲的螺栓。", params: { label: t(conduit.label) } };
        renderBoard();
        refreshHeader();
      };
    });

    // Bind bolts
    platesEl.querySelectorAll("[data-sal-bolt]").forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        if (exploded || finished) return;
        const bid = btn.dataset.salBolt;
        const st = boltState.get(bid);
        const plate = spec.plates.find((x) => x.id === st?.plateId);
        const bolt = plate?.bolts.find((b) => b.id === bid);
        if (!plate || !bolt || st.hp <= 0) return;
        const bx = plate.x + (bolt.x / 100) * plate.w;
        const by = plate.y + (bolt.y / 100) * plate.h;

        const blockerId = plate.blockedBy.find((id) => !removedPlates.has(id));
        if (blockerId) {
          const bName = spec.plates.find((x) => x.id === blockerId)?.name || "";
          recordMistake(bx, by, "⚠️ 「{plate}」被「{upper}」压住了！先拆上层压盖再拧螺栓。", { plate: t(plate.name), upper: t(bName) });
          return;
        }
        if (isPlatePowered(plate)) {
          recordMistake(bx, by, "⚡ 「{plate}」正带高压电！先切断 #{n} 供能线再操作！", { plate: t(plate.name), n: plate.conduit });
          return;
        }
        timerStarted = true;
        actionsTaken++;
        st.hp--;
        if (st.hp > 0) {
          sfx("click");
          spawnSparks(bx, by, "#fde047", 8, 2.0);
          addPopup(bx, by, t("加固螺栓 -1"), "#fef08a");
          hintState = { key: "加固螺栓已松动一半，再点 1 下彻底拧出！" };
        } else {
          sfx("dismantle");
          spawnSparks(bx, by, "#cbd5e1", 12, 2.6);
          addPopup(bx, by, "🔩✓", "#a7f3d0");
          const rem = getRemainingBolts(plate).length;
          hintState = rem > 0
            ? { key: "「{plate}」还剩 {n} 颗螺栓待拧下。", params: { plate: t(plate.name), n: rem } }
            : { key: "「{plate}」螺栓全部卸下！点击护板即可掀开。", params: { plate: t(plate.name) } };
        }
        renderBoard();
        refreshHeader();
      };
    });

    // Bind plate removal
    platesEl.querySelectorAll("[data-sal-plate-hit]").forEach((btn) => {
      btn.onclick = () => {
        if (exploded || finished) return;
        const pid = btn.dataset.salPlateHit;
        const plate = spec.plates.find((x) => x.id === pid);
        if (!plate || removedPlates.has(pid)) return;
        const cx = plate.x + plate.w * 0.5;
        const cy = plate.y + plate.h * 0.5;

        const blockerId = plate.blockedBy.find((id) => !removedPlates.has(id));
        if (blockerId) {
          const bName = spec.plates.find((x) => x.id === blockerId)?.name || "";
          recordMistake(cx, cy, "⚠️ 护板互锁！请先卸除压在上方的「{upper}」。", { upper: t(bName) });
          return;
        }
        if (isPlatePowered(plate)) {
          recordMistake(cx, cy, "⚡ 高压带电警报！必须先切断 #{n} 供能线才能掀开护板！", { n: plate.conduit });
          return;
        }
        const rem = getRemainingBolts(plate).length;
        if (rem > 0) {
          recordMistake(cx, cy, "🔩 还有 {n} 颗固定螺栓未拧下，强拉导致机构过载！", { n: rem });
          return;
        }
        timerStarted = true;
        actionsTaken++;
        removedPlates.add(pid);
        sfx("assemble");
        spawnSparks(cx, cy, spec.hullColor, 18, 3.0);
        addPopup(cx, cy, "🔓 " + t(plate.name), "#7dd3fc");
        hintState = { key: "成功卸除「{plate}」！提取露出的核心或继续拆解下一层。", params: { plate: t(plate.name) } };
        renderBoard();
        refreshHeader();
      };
    });

    // Bind core sockets & secret chip
    coresEl.querySelectorAll("[data-sal-core]").forEach((btn) => {
      btn.onclick = () => {
        if (exploded || finished) return;
        const cid = btn.dataset.salCore;
        const cm = CORE_META[cid];
        if (!cm || collectedCores.has(cid)) return;
        if (isCoreCovered(cid)) {
          recordMistake(cm.x, cm.y, "⚠️ 「{core}」仍被装甲覆盖，请先拆除上方护板！", { core: t(cm.name) });
          return;
        }
        timerStarted = true;
        actionsTaken++;
        collectedCores.add(cid);
        sfx("victory");
        addShockwave(cm.x, cm.y, cm.color, 95);
        spawnSparks(cm.x, cm.y, cm.color, 20, 3.4);
        addPopup(cm.x, cm.y, cm.emoji + " +1", cm.color);
        hintState = collectedCores.size >= 4
          ? { key: "🎉 全部 4 件核芯提取完毕！正在运出船坞…" }
          : { key: "✨ 提取「{core}」成功 ({n}/4)！", params: { core: t(cm.name), n: collectedCores.size } };
        renderBoard();
        refreshHeader();
        if (collectedCores.size >= 4) handleSuccessDone();
      };
    });

    coresEl.querySelector("[data-sal-secret]")?.addEventListener("click", () => {
      if (exploded || finished || secretCollected) return;
      if (isCoreCovered("secret")) {
        recordMistake(50, 50, "⚠️ 中央暗格仍被装甲压住，无法强制撬开！");
        return;
      }
      timerStarted = true;
      actionsTaken++;
      secretCollected = true;
      sfx("victory");
      addShockwave(50, 50, "#fde047", 90);
      spawnSparks(50, 50, "#fde047", 18, 3.2);
      addPopup(50, 50, `🎁 +${spec.secretStars}★`, "#fde047");
      hintState = { key: "🎁 回收隐藏星核暗格！额外奖励 +{stars} 星币！", params: { stars: spec.secretStars } };
      renderBoard();
      refreshHeader();
    });
  }

  finishBtn.onclick = () => {
    if (exploded || finished || closed) return;
    finished = true;
    closed = true;
    sfx("click");
    onResult?.({
      parts: [...collectedCores],
      exploded: false,
      bonusStars: secretCollected ? spec.secretStars : 0,
      secretBonus: secretCollected
    });
  };

  function resize() {
    if (!boardEl || closed) return;
    const w = Math.max(240, boardEl.clientWidth);
    const h = Math.max(280, boardEl.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    fxCanvas.width = Math.round(w * dpr);
    fxCanvas.height = Math.round(h * dpr);
    fCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const ro = new ResizeObserver(resize);
  ro.observe(boardEl);
  resize();

  function animate(now) {
    if (closed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.08, Math.max(0.001, (now - lastTickMs) / 1000));
    lastTickMs = now;

    if (timerStarted && !exploded && !finished) {
      timeLeft = Math.max(0, timeLeft - dt);
      const secStr = timeLeft.toFixed(1) + "s";
      if (timerEl) {
        timerEl.textContent = "⏱️ " + secStr;
        timerEl.classList.toggle("is-low", timeLeft <= 12);
      }
      if (timeLeft <= 0) {
        triggerExplode("⏱️ 反应釜超载倒计时归零，外星战舰残骸发生殉爆！");
      }
    }

    if (now < shakeUntil) {
      const amp = exploded ? 7.5 : 4.2;
      boardEl.style.transform = `translate(${((Math.random() - 0.5) * amp * 2).toFixed(1)}px, ${((Math.random() - 0.5) * amp * 2).toFixed(1)}px)`;
    } else if (boardEl.style.transform) {
      boardEl.style.transform = "";
    }

    const w = Math.max(1, boardEl.clientWidth);
    const h = Math.max(1, boardEl.clientHeight);
    fCtx.clearRect(0, 0, w, h);

    if (flashAlpha > 0.01) {
      fCtx.fillStyle = `rgba(255, 160, 90, ${flashAlpha.toFixed(2)})`;
      fCtx.fillRect(0, 0, w, h);
      flashAlpha *= 0.88;
    }

    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const s = shockwaves[i];
      s.r += (s.maxR - s.r) * 0.14 + 2.5;
      s.life -= 0.036;
      if (s.life <= 0) { shockwaves.splice(i, 1); continue; }
      fCtx.save();
      fCtx.globalAlpha = Math.max(0, s.life);
      fCtx.strokeStyle = s.color;
      fCtx.lineWidth = 3.5 * s.life;
      fCtx.beginPath();
      fCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      fCtx.stroke();
      fCtx.restore();
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.1;
      p.life -= 0.03;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      fCtx.save();
      fCtx.globalAlpha = Math.max(0, p.life);
      fCtx.fillStyle = p.color;
      fCtx.beginPath();
      fCtx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
      fCtx.fill();
      fCtx.restore();
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.y -= 0.65;
      pop.life -= 0.02;
      if (pop.life <= 0) { popups.splice(i, 1); continue; }
      fCtx.save();
      fCtx.globalAlpha = Math.max(0, pop.life);
      fCtx.font = "800 13px system-ui, sans-serif";
      fCtx.textAlign = "center";
      fCtx.fillStyle = pop.color;
      fCtx.fillText(pop.text, pop.x, pop.y);
      fCtx.restore();
    }
  }

  renderBoard();
  refreshHeader();
  rafId = requestAnimationFrame(animate);

  return {
    refreshLang() {
      renderBoard();
      refreshHeader();
    },
    dispose() {
      closed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
    }
  };
}

window.SHIP_SALVAGE_3D = { mount };
