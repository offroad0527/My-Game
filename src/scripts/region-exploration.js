/**
 * Region Exploration Modules (cg-v44):
 * - mountCoast: fallback grid coast collector (kept for compatibility; active coast uses 2.5D coast-exploration.js)
 * - mountRuins: Fullscreen 2.5D 2-Act Ancient Star-Temple Adventure:
 *   Act 1 (Seal Gate): 5 coupled bronze cog gears + 3 glowing energy circuits + sliding stone sanctuary doors.
 *   Act 2 (Interior Sanctuary): Interactive explorer inside the illustrated temple hall inspecting rune stele,
 *   eternal brazier, star amphora, ancient escapement, and unlocking the Central Star Relic Altar!
 */

const t = (...args) => (window.t ? window.t(...args) : args[0]);
const sfx = (name) => window.AUDIO_MANAGER?.play?.(name);

function mountCoast({ container, partsPool, onResult }) {
  const DURATION_MS = 24000;
  const startAt = Date.now();
  let pausedAccum = 0;
  let pauseBegin = 0;
  let closed = false;
  let wires = 0;
  const foundParts = [];
  let spots = [];
  let statusState = { key: "趁着退潮快翻找沙滩！在涨潮淹没前点击撤离。" };
  let timer = 0;
  let unsubLang = null;
  let unsubPause = null;

  function refillSpots() {
    const icons = ["🐚", "🪨", "🪵", "🏝️", "🦀", "⚓", "🪙", "🫧", "✨"];
    spots = Array.from({ length: 9 }, (_, idx) => ({
      id: idx,
      icon: icons[(idx + Math.floor(Math.random() * icons.length)) % icons.length],
      opened: false,
      kind: Math.random() < 0.72 ? "wire" : (Math.random() < 0.55 ? "part" : "empty")
    }));
    if (!spots.some((s) => s.kind === "wire")) spots[0].kind = "wire";
  }
  refillSpots();

  function elapsedMs() {
    const now = pauseBegin || Date.now();
    return Math.max(0, now - startAt - pausedAccum);
  }

  function cleanup() {
    closed = true;
    clearInterval(timer);
    unsubLang?.();
    unsubPause?.();
  }

  function finishCoast(success, timeout = false) {
    if (closed) return;
    cleanup();
    if (timeout) {
      const keptWires = Math.floor(wires / 2);
      sfx("error");
      onResult({
        success: false, timeout: true, wires: keptWires, parts: [],
        reasonKey: "涨潮太快！你被海浪拍上岸，只保住了 {kept} 根导线，漂流零件被海浪卷走了。",
        reasonParams: { kept: keptWires }
      });
      return;
    }
    sfx(wires > 0 || foundParts.length > 0 ? "victory" : "click");
    if (wires > 0 || foundParts.length > 0) window.SDK_MANAGER?.happytime?.();
    onResult({
      success: true, timeout: false, wires, parts: foundParts,
      reasonKey: "成功在涨潮前撤离！带回导线 ×{wires} 与漂流零件 ×{parts}。",
      reasonParams: { wires, parts: foundParts.length }
    });
  }

  function render() {
    if (closed) return;
    const pct = Math.min(100, Math.round((elapsedMs() / DURATION_MS) * 100));
    const secLeft = Math.max(0, Math.ceil((DURATION_MS - elapsedMs()) / 1000));
    container.innerHTML =
      '<div class="coast-scene" style="--tide:' + pct + '%">' +
        '<div class="coast-water" aria-hidden="true"><span>🌊🌊🌊</span></div>' +
        '<div class="coast-hud"><b>🌊 ' + t("退潮寻宝倒计时：{sec}秒", { sec: secLeft }) + '</b><span>' + t("潮位 {pct}%", { pct }) + '</span></div>' +
        '<div class="tide-meter"><i style="width:' + pct + '%"></i></div>' +
        '<div class="coast-grid">' +
          spots.map((s) =>
            '<button class="coast-spot ' + (s.opened ? "is-opened" : "") + '" data-spot="' + s.id + '" ' + (s.opened ? "disabled" : "") + '>' +
            (s.opened ? (s.kind === "wire" ? "⚡" : s.kind === "part" ? "🧩" : "💧") : s.icon) + '</button>'
          ).join("") +
        '</div>' +
      '</div>' +
      '<div class="goal-card"><b>' + t("已搜集：导线 ×{wires} · 漂流零件 ×{parts}", { wires, parts: foundParts.length }) + '</b>' +
      '<p id="coast-status">' + t(statusState.key, statusState.params) + '</p></div>' +
      '<div class="forest-actions"><button id="coast-refresh" class="item-choice">' + t("换片沙滩搜寻") + '</button><button id="coast-evac" class="primary-button">' + t("携带战利品撤离") + '</button></div>';

    container.querySelectorAll("[data-spot]").forEach((btn) => {
      btn.onclick = () => {
        if (closed || window.SDK_MANAGER?.isPaused?.()) return;
        const spot = spots.find((s) => s.id === Number(btn.dataset.spot));
        if (!spot || spot.opened) return;
        spot.opened = true;
        if (spot.kind === "wire") { wires++; sfx("assemble"); statusState = { key: "在贝壳下发现 1 根导线！" }; }
        else if (spot.kind === "part" && partsPool?.length) {
          const p = partsPool[Math.floor(Math.random() * partsPool.length)];
          foundParts.push(p); sfx("assemble");
          statusState = { key: "捡到漂流零件：{emoji} {partName}！", params: { emoji: p.emoji, partName: t(p.name) } };
        } else { sfx("click"); statusState = { key: "只有湿漉漉的海沙，继续翻找！" }; }
        if (spots.every((s) => s.opened)) refillSpots();
        render();
      };
    });
    container.querySelector("#coast-refresh").onclick = () => { if (!closed) { sfx("click"); refillSpots(); statusState = { key: "跑到下一段退潮沙滩继续搜寻！" }; render(); } };
    container.querySelector("#coast-evac").onclick = () => { if (!closed) finishCoast(true, false); };
  }

  unsubPause = window.SDK_MANAGER?.onPauseChange?.((paused) => {
    if (paused) pauseBegin = Date.now();
    else if (pauseBegin) { pausedAccum += Date.now() - pauseBegin; pauseBegin = 0; }
  });
  unsubLang = window.I18N?.onLangChange?.(render);
  render();
  timer = setInterval(() => {
    if (closed || window.SDK_MANAGER?.isPaused?.()) return;
    if (elapsedMs() >= DURATION_MS) { finishCoast(false, true); return; }
    render();
  }, 500);

  return { dispose: cleanup };
}

const RUINS_COUPLED = [
  [0, 1],
  [0, 1, 2],
  [0, 2, 4],
  [2, 3, 4],
  [3, 4]
];

const GEAR_POSITIONS = [
  { x: 24, y: 63, tint: "#b78d56" },
  { x: 37, y: 53, tint: "#6f9f92" },
  { x: 50, y: 47, tint: "#c49a52" },
  { x: 63, y: 53, tint: "#6f9f92" },
  { x: 76, y: 63, tint: "#b78d56" }
];

const GEAR_LINK_PAIRS = [
  [0, 1], [1, 2], [2, 3], [3, 4], [0, 2], [2, 4]
];

const CHAMBER_NODE_DEFS = [
  { id: "stele", x: 20, y: 50, icon: "🗿", label: "星纹石碑", rewardText: "+1★ · 解锁圣坛" },
  { id: "brazier", x: 80, y: 50, icon: "🔥", label: "永恒圣火盆", rewardText: "+1⚙️ · 致盲守卫" },
  { id: "amphora", x: 26, y: 74, icon: "🏺", label: "尘封星陶罐", rewardText: "+2★" },
  { id: "escapement", x: 74, y: 74, icon: "⚙️", label: "古代星轮座", rewardText: "+1⚙️" },
  { id: "altar", x: 50, y: 34, icon: "💎", label: "中央星核圣坛", rewardText: "秘宝通关" }
];

function gearSvg(tint, aligned, rotDeg) {
  return (
    `<svg viewBox="0 0 64 64" width="58" height="58" aria-hidden="true">` +
      `<circle cx="32" cy="32" r="24" fill="${tint}" stroke="${aligned ? "#fde047" : "#334155"}" stroke-width="4" stroke-dasharray="6 4"/>` +
      `<circle cx="32" cy="32" r="16" fill="#182638" stroke="${aligned ? "#4ade80" : "#94a3b8"}" stroke-width="2"/>` +
      `<g class="ruins25d-gear-rotor" style="transform:rotate(${rotDeg}deg);transform-origin:32px 32px">` +
        `<path d="M32 14 L38 25 H34 V40 H30 V25 H26 Z" fill="${aligned ? "#4ade80" : "#fde047"}"/>` +
      `</g>` +
    `</svg>`
  );
}

function mountRuins({ container, energy = 29, energyCap = 30, energyCost = 1, returnLabel = "返回浮岛", onResult, onExit }) {
  window.ISLAND_MAP?.setPaused?.(true);

  let phase = "gate"; // "gate" -> "chamber"
  let dials = [0, 0, 0, 0, 0];
  let visualSteps = [0, 0, 0, 0, 0];
  let initialDials = [0, 0, 0, 0, 0];
  let needClicks = [0, 0, 0, 0, 0];
  let initialNeedClicks = [0, 0, 0, 0, 0];
  let activeGearIdx = null;
  let hintGearIdx = null;
  let moves = 0;
  let unlocked = false;
  let closed = false;
  let rafId = 0;
  let transitionTimer = 0;
  let statusState = { key: "青铜链条连着联动齿轮！全部对齐正上方 ▲ 即可开门（可点下方「提示一步」）。", params: null };

  // Act 2 Sanctuary Chamber state
  const chamberDone = new Set();
  let extraGears = 0;
  let bonusStars = 0;
  let hearts = 3;
  let guardsStunUntil = 0;
  let playerInvulnUntil = 0;
  let guardsCaughtOut = false;
  const guards = [
    { id: 0, x: 28, y: 44, minX: 24, maxX: 72, dir: 1, spd: 14.5, range: 18.5 },
    { id: 1, x: 72, y: 63, minX: 26, maxX: 76, dir: -1, spd: 13.0, range: 17.5 }
  ];
  const explorer = { x: 50, y: 79, tx: 50, ty: 79, facing: 1, targetNodeId: null };
  const keysDown = new Set();
  const particles = [];
  const popups = [];

  function rotateAt(arr, index) {
    for (const idx of RUINS_COUPLED[index] || [index]) arr[idx] = (arr[idx] + 1) % 4;
  }

  function generatePuzzle() {
    do {
      dials = [0, 0, 0, 0, 0];
      needClicks = [0, 0, 0, 0, 0];
      const steps = 4 + Math.floor(Math.random() * 2);
      for (let s = 0; s < steps; s++) {
        const g = Math.floor(Math.random() * 5);
        rotateAt(dials, g);
        needClicks[g] = (needClicks[g] + 3) % 4;
      }
    } while (dials.every((d) => d === 0));
    initialDials = [...dials];
    initialNeedClicks = [...needClicks];
    visualSteps = [...dials];
    moves = 0;
    hintGearIdx = null;
  }
  generatePuzzle();

  container.innerHTML =
    '<div class="scene3d-shell exp25d-shell ruins25d-wrap">' +
      '<div class="exp25d-stage" id="ruins-stage">' +
        '<img class="exp25d-bg" id="ruins-bg" src="assets/explore/ruins-gate-bg.jpg?v=cg-v44" draggable="false" alt="">' +
        '<div class="ruins25d-gate-layer" id="ruins-gate-layer">' +
          '<div class="ruins25d-portal-glow" id="ruins-portal-glow"></div>' +
          '<div class="ruins25d-door-mask"><div class="ruins25d-door is-left" id="ruins-door-l"></div><div class="ruins25d-door is-right" id="ruins-door-r"></div></div>' +
          '<svg class="ruins25d-links" id="ruins-links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"></svg>' +
          '<div class="ruins25d-circuits" id="ruins-circuits"></div>' +
          '<div class="ruins25d-gears" id="ruins-gears"></div>' +
        '</div>' +
        '<div class="ruins25d-chamber-layer" id="ruins-chamber-layer" hidden>' +
          '<div class="exp25d-entities" id="ruins-chamber-nodes"></div>' +
          '<div class="exp25d-entities ruins25d-guards" id="ruins-guards"></div>' +
          '<div class="exp25d-explorer" id="ruins-player"><img src="assets/props/explorer.png?v=cg-v44" draggable="false" alt=""></div>' +
        '</div>' +
        '<canvas class="exp25d-fx" id="ruins-fx"></canvas>' +
      '</div>' +
      '<div class="hud3d-top">' +
        '<div class="hud3d-pill"><b>🏛️ <span id="ruins-title"></span></b><span id="ruins-energy-badge" style="color:#fde047;font-weight:800"></span></div>' +
        '<div class="hud3d-pill"><span id="ruins-conduits"></span><b id="ruins-moves" style="color:#7dd3fc"></b></div>' +
      '</div>' +
      '<div class="hud3d-bottom">' +
        '<div id="ruins-hint" class="hud3d-hint-chip"></div>' +
        '<div class="hud3d-bar" style="justify-content:space-between">' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
            '<button id="ruins-reset" class="hud3d-ghost-btn" type="button"></button>' +
            '<button id="ruins-hint-btn" class="hud3d-ghost-btn" type="button"></button>' +
          '</div>' +
          '<span id="ruins-tip-short" style="font-size:11px;color:#bfd7ee"></span>' +
          '<button id="ruins-exit" class="primary-button" type="button"></button>' +
        '</div>' +
      '</div>' +
    '</div>';

  const shell = container.querySelector(".scene3d-shell");
  const stageEl = shell.querySelector("#ruins-stage");
  const bgEl = shell.querySelector("#ruins-bg");
  const gateLayer = shell.querySelector("#ruins-gate-layer");
  const chamberLayer = shell.querySelector("#ruins-chamber-layer");
  const linksSvg = shell.querySelector("#ruins-links");
  const circuitsEl = shell.querySelector("#ruins-circuits");
  const gearsEl = shell.querySelector("#ruins-gears");
  const chamberNodesEl = shell.querySelector("#ruins-chamber-nodes");
  const guardsEl = shell.querySelector("#ruins-guards");
  const playerEl = shell.querySelector("#ruins-player");
  const fxCanvas = shell.querySelector("#ruins-fx");
  const fCtx = fxCanvas.getContext("2d");

  const titleEl = shell.querySelector("#ruins-title");
  const energyEl = shell.querySelector("#ruins-energy-badge");
  const conduitsEl = shell.querySelector("#ruins-conduits");
  const movesEl = shell.querySelector("#ruins-moves");
  const hintEl = shell.querySelector("#ruins-hint");
  const resetBtn = shell.querySelector("#ruins-reset");
  const hintBtn = shell.querySelector("#ruins-hint-btn");
  const shortTipEl = shell.querySelector("#ruins-tip-short");
  const exitBtn = shell.querySelector("#ruins-exit");

  function addPopup(px, py, text, color = "#fde047") {
    const sw = Math.max(1, stageEl.clientWidth), sh = Math.max(1, stageEl.clientHeight);
    popups.push({ x: (px / 100) * sw, y: (py / 100) * sh - 16, text, color, life: 1.15 });
  }

  function addBurst(px, py, color, count = 14) {
    const sw = Math.max(1, stageEl.clientWidth), sh = Math.max(1, stageEl.clientHeight);
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.4 + Math.random() * 2.8;
      particles.push({ x: (px / 100) * sw, y: (py / 100) * sh, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 0.8, color, r: 2.3 + Math.random() * 2.5, life: 1.0 });
    }
  }

  function getLitConduits() {
    return [
      dials[0] === 0 && dials[1] === 0,
      dials[2] === 0,
      dials[3] === 0 && dials[4] === 0
    ];
  }

  function refreshHud() {
    if (closed) return;
    if (phase === "gate") {
      const lit = getLitConduits().filter(Boolean).length;
      titleEl.textContent = t("古代齿轮封印门");
      energyEl.textContent = "⚡ " + t("体力 {cur}/{cap} (已消耗 ⚡{cost})", { cur: energy, cap: energyCap, cost: energyCost });
      conduitsEl.textContent = t("能量回路 {lit}/3", { lit });
      movesEl.textContent = t("已调整 {moves} 步", { moves });
      hintEl.textContent = t(statusState.key, statusState.params || {});
      resetBtn.hidden = false;
      resetBtn.textContent = "↺ " + t("重置");
      resetBtn.disabled = unlocked;
      if (hintBtn) {
        hintBtn.hidden = false;
        hintBtn.textContent = "💡 " + t("提示一步");
        hintBtn.disabled = unlocked;
      }
      shortTipEl.textContent = t("全部指针朝上 ▲ 开启密室");
      exitBtn.className = "hud3d-ghost-btn";
      exitBtn.textContent = "← " + t(returnLabel);
    } else {
      const found = chamberDone.size;
      const altarOpen = chamberDone.has("stele") || chamberDone.has("brazier");
      titleEl.textContent = t("古代遗迹密室");
      energyEl.textContent = `❤️×${hearts} · ⚙️+${extraGears} · ✦+${bonusStars}`;
      conduitsEl.textContent = t("遗迹探索 {n}/5", { n: found });
      movesEl.textContent = altarOpen ? "💎 " + t("圣坛已解封") : "🔒 " + t("先查石碑或火盆");
      hintEl.textContent = t(statusState.key, statusState.params || {});
      resetBtn.hidden = true;
      if (hintBtn) hintBtn.hidden = true;
      shortTipEl.textContent = t("躲开守卫红光 · 点燃圣火可定身守卫");
      exitBtn.className = "primary-button";
      exitBtn.textContent = found > 0 ? "📦 " + t("带走宝物撤离") : "← " + t(returnLabel);
    }
  }

  function renderLinks() {
    const activeTargets = activeGearIdx !== null ? new Set(RUINS_COUPLED[activeGearIdx] || []) : null;
    linksSvg.innerHTML = GEAR_LINK_PAIRS.map(([a, b]) => {
      const pa = GEAR_POSITIONS[a], pb = GEAR_POSITIONS[b];
      const isAct = activeTargets && ((a === activeGearIdx && activeTargets.has(b)) || (b === activeGearIdx && activeTargets.has(a)));
      const mx = (pa.x + pb.x) * 0.5;
      const my = (pa.y + pb.y) * 0.5 + (Math.abs(a - b) > 1 ? 10 : 0);
      return `<path class="ruins25d-link-chain${isAct ? " is-active" : ""}" d="M${pa.x} ${pa.y} Q${mx} ${my} ${pb.x} ${pb.y}"/>`;
    }).join("");
  }

  function renderGate() {
    const lit = getLitConduits();
    const linkedSet = activeGearIdx !== null ? new Set(RUINS_COUPLED[activeGearIdx] || []) : new Set();
    circuitsEl.innerHTML = [0, 1, 2].map((i) =>
      `<span class="ruins25d-beacon ${lit[i] ? "is-lit" : ""}" style="left:${35 + i * 15}%;top:32%">${lit[i] ? "💎" : "◇"}</span>`
    ).join("");
    renderLinks();
    gearsEl.innerHTML = GEAR_POSITIONS.map((pos, idx) => {
      const aligned = dials[idx] === 0;
      const deg = visualSteps[idx] * 90;
      const isLinked = linkedSet.has(idx);
      const isHint = hintGearIdx === idx && !aligned;
      return (
        `<button type="button" class="ruins25d-gear${aligned ? " is-aligned" : ""}${isLinked ? " is-linked" : ""}${isHint ? " is-hinted" : ""}" data-r-gear="${idx}" ` +
          `style="left:${pos.x}%;top:${pos.y}%" ${unlocked ? "disabled" : ""} aria-label="${t("古代齿轮")}">` +
          `<span class="ruins25d-notch ${aligned ? "is-aligned" : ""}">▲</span>` +
          gearSvg(pos.tint, aligned, deg) +
          `<span class="ruins25d-gear-num">${idx + 1}</span>` +
        `</button>`
      );
    }).join("");
    gearsEl.querySelectorAll("[data-r-gear]").forEach((btn) => {
      const gi = Number(btn.dataset.rGear);
      btn.onpointerenter = () => {
        if (activeGearIdx === gi) return;
        activeGearIdx = gi;
        renderLinks();
        gearsEl.querySelectorAll("[data-r-gear]").forEach((b) => {
          b.classList.toggle("is-linked", (RUINS_COUPLED[gi] || []).includes(Number(b.dataset.rGear)));
        });
      };
      btn.onclick = () => clickGear(gi);
    });
  }

  function renderChamberNodes() {
    const altarReady = chamberDone.has("stele") || chamberDone.has("brazier");
    chamberNodesEl.innerHTML = CHAMBER_NODE_DEFS.map((nd) => {
      const done = chamberDone.has(nd.id);
      const locked = nd.id === "altar" && !altarReady;
      const cls = done ? "is-done" : locked ? "is-locked" : "is-ready";
      return (
        `<button type="button" class="exp25d-entity ruins25d-node ${cls}" data-c-node="${nd.id}" style="left:${nd.x}%;top:${nd.y}%">` +
          `<span class="exp25d-ring ${nd.id === "altar" ? "is-gold" : ""}"></span>` +
          `<b>${done ? "✅" : locked ? "🔒" : nd.icon}</b>` +
          `<small>${t(nd.label)}</small>` +
        `</button>`
      );
    }).join("");
  }

  function renderGuardsDom() {
    guardsEl.innerHTML = guards.map((g) =>
      `<div class="exp25d-entity ruins25d-guard" data-r-guard="${g.id}" style="left:${g.x}%;top:${g.y}%">` +
        `<span class="coast25d-danger-ring"></span>` +
        `<span class="ruins25d-guard-body">🗿</span><em class="ruins25d-guard-stun" hidden>💫</em>` +
      `</div>`
    ).join("");
  }

  function enterChamber() {
    if (closed) return;
    phase = "chamber";
    gateLayer.hidden = true;
    chamberLayer.hidden = false;
    bgEl.src = "assets/explore/ruins-chamber-bg.jpg?v=cg-v44";
    statusState = { key: "密室有青铜守卫巡逻！先绕去点燃「永恒圣火盆」致盲守卫 4.5 秒，再开圣坛拿宝！" };
    addBurst(50, 50, "#fde047", 24);
    addPopup(50, 40, "🏛️ " + t("遗迹密室已开启"), "#fde047");
    renderChamberNodes();
    renderGuardsDom();
    refreshHud();
  }

  function finishRuins(relicsFound = chamberDone.size) {
    if (closed) return;
    cleanup();
    onResult?.({
      extraGears,
      bonusStars,
      relicsFound,
      altarClaimed: chamberDone.has("altar"),
      caughtOut: guardsCaughtOut
    });
  }

  function clickGear(index) {
    if (closed || unlocked || phase !== "gate" || index < 0 || index >= 5) return;
    moves++;
    activeGearIdx = index;
    hintGearIdx = null;
    sfx("assemble");
    const affected = RUINS_COUPLED[index] || [index];
    affected.forEach((gi) => {
      dials[gi] = (dials[gi] + 1) % 4;
      visualSteps[gi] += 1;
    });
    needClicks[index] = (needClicks[index] + 3) % 4;
    const gp = GEAR_POSITIONS[index];
    addBurst(gp.x, gp.y, "#fde047", 10);

    if (dials.every((d) => d === 0)) {
      unlocked = true;
      sfx("victory");
      window.SDK_MANAGER?.happytime?.();
      gateLayer.classList.add("is-opening");
      statusState = { key: "✨ 五座古代齿轮全部归位！封印石门正在缓缓打开，准备进入遗迹密室…" };
      addBurst(50, 55, "#fde047", 26);
      addPopup(50, 42, "✨ " + t("封印解除！"), "#fde047");
      renderGate();
      refreshHud();
      transitionTimer = setTimeout(enterChamber, 920);
      return;
    }

    const alignedCount = dials.filter((d) => d === 0).length;
    const linkedNames = affected.map((x) => x + 1).join("+");
    statusState = {
      key: "已转动 {gear} 号齿轮（联动 {list} 号）· 当前 {aligned}/5 朝上。",
      params: { gear: index + 1, list: linkedNames, aligned: alignedCount }
    };
    renderGate();
    refreshHud();
  }

  function inspectNode(nodeId) {
    if (closed || phase !== "chamber" || chamberDone.has(nodeId) || guardsCaughtOut) return;
    const nd = CHAMBER_NODE_DEFS.find((x) => x.id === nodeId);
    if (!nd) return;
    if (nodeId === "altar" && !chamberDone.has("stele") && !chamberDone.has("brazier")) {
      sfx("error");
      addPopup(nd.x, nd.y, "🔒", "#fda4af");
      statusState = { key: "中央星核圣坛仍被符文锁住！请先探查左侧「星纹石碑」或右侧「永恒圣火盆」。" };
      refreshHud();
      return;
    }
    chamberDone.add(nodeId);
    sfx("victory");
    addBurst(nd.x, nd.y, "#fde047", 16);
    const now = performance.now();
    if (nodeId === "stele") {
      bonusStars += 1;
      guardsStunUntil = Math.max(guardsStunUntil, now + 2500);
      addPopup(nd.x, nd.y, t("+1 ★ 🔓 守卫震慑"), "#7dd3fc");
      statusState = { key: "破译「星纹石碑」！获 +1 ★、守卫短暂震慑 2.5s，中央圣坛已解封！" };
    } else if (nodeId === "brazier") {
      extraGears += 1;
      guardsStunUntil = Math.max(guardsStunUntil, now + 4500);
      addPopup(nd.x, nd.y, t("+1 ⚙️ 🔥致盲 4.5s"), "#fb923c");
      statusState = { key: "点燃「永恒圣火盆」！强光致盲全体守卫 4.5 秒，趁机拿圣坛秘宝！" };
    } else if (nodeId === "amphora") {
      bonusStars += 2;
      addPopup(nd.x, nd.y, "+2 ★ 🏺", "#fde047");
      statusState = { key: "打开「尘封星陶罐」，收获密封星币 +2 ★！" };
    } else if (nodeId === "escapement") {
      extraGears += 1;
      addPopup(nd.x, nd.y, "+1 ⚙️", "#a7f3d0");
      statusState = { key: "从「古代星轮座」完整卸下精密齿轮 +1 ⚙️！" };
    } else if (nodeId === "altar") {
      const bothLit = chamberDone.has("stele") && chamberDone.has("brazier");
      extraGears += 1;
      bonusStars += bothLit ? 4 : 2;
      window.SDK_MANAGER?.happytime?.();
      addPopup(nd.x, nd.y, bothLit ? "+1⚙️ +4★ 💎" : "+1⚙️ +2★ 💎", "#fde047");
      statusState = { key: "🎉 夺取「中央星核圣坛」秘宝！正带着全部遗迹战利品返回…" };
      renderChamberNodes();
      refreshHud();
      transitionTimer = setTimeout(() => finishRuins(chamberDone.size), 720);
      return;
    }
    renderChamberNodes();
    refreshHud();
  }

  const onStageClick = (e) => {
    if (closed || phase !== "chamber") return;
    const nodeBtn = e.target.closest?.("[data-c-node]");
    if (nodeBtn) {
      const nid = nodeBtn.dataset.cNode;
      const nd = CHAMBER_NODE_DEFS.find((x) => x.id === nid);
      if (nd) {
        if (Math.hypot(explorer.x - nd.x, explorer.y - nd.y) < 12) inspectNode(nid);
        else { explorer.tx = nd.x; explorer.ty = nd.y; explorer.targetNodeId = nid; }
      }
      return;
    }
    const r = stageEl.getBoundingClientRect();
    explorer.tx = Math.max(15, Math.min(85, ((e.clientX - r.left) / r.width) * 100));
    explorer.ty = Math.max(30, Math.min(82, ((e.clientY - r.top) / r.height) * 100));
    explorer.targetNodeId = null;
  };
  stageEl.addEventListener("click", onStageClick);

  const onKeyDown = (e) => {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "KeyW", "KeyA", "KeyS", "KeyD"].includes(e.code)) keysDown.add(e.code);
  };
  const onKeyUp = (e) => { keysDown.delete(e.code); };
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  resetBtn.onclick = () => {
    if (closed || unlocked || phase !== "gate") return;
    sfx("click");
    dials = [...initialDials];
    needClicks = [...initialNeedClicks];
    visualSteps = [...initialDials];
    activeGearIdx = null;
    hintGearIdx = null;
    moves = 0;
    statusState = { key: "机关已重置回初始位置，再试一次对齐全部朝上！" };
    renderGate();
    refreshHud();
  };

  hintBtn.onclick = () => {
    if (closed || unlocked || phase !== "gate") return;
    const g = needClicks.findIndex((c) => c > 0);
    if (g < 0) return;
    sfx("click");
    activeGearIdx = g;
    hintGearIdx = g;
    const list = (RUINS_COUPLED[g] || [g]).map((x) => x + 1).join("+");
    statusState = { key: "💡 提示：点击高亮的 {gear} 号齿轮（会联动 {list} 号）！", params: { gear: g + 1, list } };
    renderGate();
    refreshHud();
  };

  exitBtn.onclick = () => {
    if (closed) return;
    if (phase === "chamber") finishRuins(chamberDone.size);
    else { cleanup(); onExit?.(); }
  };

  function resizeFx() {
    if (closed) return;
    const sw = Math.max(200, stageEl.clientWidth), sh = Math.max(240, stageEl.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    fxCanvas.width = Math.round(sw * dpr);
    fxCanvas.height = Math.round(sh * dpr);
    fCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const ro = new ResizeObserver(resizeFx);
  ro.observe(stageEl);
  resizeFx();

  let prev = performance.now();
  function animate(now) {
    if (closed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, Math.max(0.001, (now - prev) / 1000));
    prev = now;
    const sw = Math.max(1, stageEl.clientWidth), sh = Math.max(1, stageEl.clientHeight);
    fCtx.clearRect(0, 0, sw, sh);

    if (phase === "chamber") {
      if (!guardsCaughtOut) {
        let kx = 0, ky = 0;
        if (keysDown.has("ArrowLeft") || keysDown.has("KeyA")) kx -= 1;
        if (keysDown.has("ArrowRight") || keysDown.has("KeyD")) kx += 1;
        if (keysDown.has("ArrowUp") || keysDown.has("KeyW")) ky -= 1;
        if (keysDown.has("ArrowDown") || keysDown.has("KeyS")) ky += 1;
        if (kx || ky) {
          const l = Math.hypot(kx, ky) || 1;
          explorer.tx = Math.max(15, Math.min(85, explorer.x + (kx / l) * 6));
          explorer.ty = Math.max(30, Math.min(82, explorer.y + (ky / l) * 6));
          explorer.targetNodeId = null;
        }
        const dx = explorer.tx - explorer.x, dy = explorer.ty - explorer.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.8) {
          const step = Math.min(dist, 38 * dt);
          explorer.x += (dx / dist) * step;
          explorer.y += (dy / dist) * step;
          if (Math.abs(dx) > 0.2) explorer.facing = dx >= 0 ? 1 : -1;
        } else if (explorer.targetNodeId) {
          const tid = explorer.targetNodeId;
          explorer.targetNodeId = null;
          inspectNode(tid);
        }
        for (const nd of CHAMBER_NODE_DEFS) {
          if (!chamberDone.has(nd.id) && Math.hypot(explorer.x - nd.x, explorer.y - nd.y) < 7.5) inspectNode(nd.id);
        }
      }

      const guardsStunned = now < guardsStunUntil;
      guards.forEach((g) => {
        if (!guardsStunned && !guardsCaughtOut) {
          g.x += g.dir * g.spd * dt;
          if (g.x <= g.minX) { g.x = g.minX; g.dir = 1; }
          if (g.x >= g.maxX) { g.x = g.maxX; g.dir = -1; }
        }
        const gEl = guardsEl.querySelector(`[data-r-guard="${g.id}"]`);
        if (gEl) {
          gEl.style.left = `${g.x.toFixed(2)}%`;
          gEl.style.top = `${g.y.toFixed(2)}%`;
          gEl.classList.toggle("is-stunned", guardsStunned);
          const sTag = gEl.querySelector(".ruins25d-guard-stun");
          if (sTag) sTag.hidden = !guardsStunned;
        }
        const gx = (g.x / 100) * sw, gy = (g.y / 100) * sh;
        const faceAng = g.dir > 0 ? 0 : Math.PI;
        const radPx = (g.range / 100) * sw;
        fCtx.save();
        if (guardsStunned) {
          fCtx.strokeStyle = "rgba(148, 163, 184, 0.5)";
          fCtx.setLineDash([4, 4]);
          fCtx.beginPath();
          fCtx.arc(gx, gy, radPx * 0.45, 0, Math.PI * 2);
          fCtx.stroke();
        } else {
          const coneGrad = fCtx.createRadialGradient(gx, gy, 4, gx, gy, radPx);
          coneGrad.addColorStop(0, "rgba(244, 63, 94, 0.42)");
          coneGrad.addColorStop(1, "rgba(244, 63, 94, 0.04)");
          fCtx.fillStyle = coneGrad;
          fCtx.beginPath();
          fCtx.moveTo(gx, gy);
          fCtx.arc(gx, gy, radPx, faceAng - 0.54, faceAng + 0.54);
          fCtx.closePath();
          fCtx.fill();
        }
        fCtx.restore();

        if (!guardsStunned && !guardsCaughtOut && now >= playerInvulnUntil) {
          const ex = explorer.x - g.x, ey = explorer.y - g.y;
          const ed = Math.hypot(ex, ey);
          let angDiff = Math.abs(Math.atan2(ey, ex) - faceAng);
          if (angDiff > Math.PI) angDiff = Math.PI * 2 - angDiff;
          if (ed < 6 || (ed < g.range && angDiff < 0.52)) {
            hearts = Math.max(0, hearts - 1);
            playerInvulnUntil = now + 2200;
            explorer.x = 50; explorer.y = 79; explorer.tx = 50; explorer.ty = 79; explorer.targetNodeId = null;
            sfx("error");
            addBurst(explorer.x, explorer.y, "#fb7185", 16);
            addPopup(g.x, g.y, "🚨 -1 ❤️", "#fda4af");
            if (hearts <= 0) {
              guardsCaughtOut = true;
              statusState = { key: "🚨 警报大作！护心耗尽被守卫驱离密室…" };
              refreshHud();
              transitionTimer = setTimeout(() => finishRuins(chamberDone.size), 780);
            } else {
              statusState = { key: "被青铜守卫发现！剩余 {hp}/3 护心，点燃🔥火盆可致盲守卫。", params: { hp: hearts } };
              refreshHud();
            }
          }
        }
      });

      playerEl.classList.toggle("is-invuln", now < playerInvulnUntil);
      playerEl.style.left = `${explorer.x.toFixed(2)}%`;
      playerEl.style.top = `${explorer.y.toFixed(2)}%`;
      playerEl.style.setProperty("--facing", String(explorer.facing));
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx; p.y += p.vy; p.vy += 0.08; p.life -= 0.032;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      fCtx.globalAlpha = Math.max(0, p.life);
      fCtx.fillStyle = p.color;
      fCtx.beginPath();
      fCtx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
      fCtx.fill();
    }
    fCtx.globalAlpha = 1;
    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.y -= 0.7; pop.life -= 0.022;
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

  const unsubLang = window.I18N?.onLangChange?.(refreshHud);
  renderGate();
  refreshHud();
  rafId = requestAnimationFrame(animate);

  function cleanup() {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(rafId);
    clearTimeout(transitionTimer);
    ro.disconnect();
    unsubLang?.();
    stageEl.removeEventListener("click", onStageClick);
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    delete container._ruinsApi;
    window.ISLAND_MAP?.setPaused?.(false);
  }

  container._ruinsApi = {
    getState: () => ({
      dials: [...dials],
      coupled: RUINS_COUPLED,
      unlocked,
      moves,
      litCount: getLitConduits().filter(Boolean).length,
      phase,
      chamberFound: chamberDone.size,
      extraGears,
      bonusStars
    }),
    getPhase: () => phase,
    getChamberNodes: () => CHAMBER_NODE_DEFS.map((nd) => ({ ...nd, done: chamberDone.has(nd.id) })),
    getGearScreenPos: (i) => {
      const el = gearsEl.querySelector(`[data-r-gear="${i}"]`);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    },
    clickGear,
    inspectNode
  };

  return { refreshLang: refreshHud, dispose: cleanup };
}

window.REGION_EXPLORATION = { mountCoast, mountRuins };
