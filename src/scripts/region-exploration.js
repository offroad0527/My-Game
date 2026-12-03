/**
 * Region Exploration Modules:
 * - mountCoast: fallback grid coast collector (active coast uses coast-exploration.js)
 * - mountRuins: Fullscreen HD Miniature-Diorama Ancient Temple Vault with 5 meshed bronze/jade gears,
 *   3 glowing crystal energy conduits, visible Energy HUD, and stone vault treasure reveal.
 */
const t = (...args) => (window.t ? window.t(...args) : args[0]);
const sfx = (name) => window.AUDIO_MANAGER?.play(name);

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
        success: false,
        timeout: true,
        wires: keptWires,
        parts: [],
        reasonKey: "涨潮太快！你被海浪拍上岸，只保住了 {kept} 根导线，漂流零件被海浪卷走了。",
        reasonParams: { kept: keptWires }
      });
      return;
    }
    sfx(wires > 0 || foundParts.length > 0 ? "victory" : "click");
    if (wires > 0 || foundParts.length > 0) window.SDK_MANAGER?.happytime?.();
    onResult({
      success: true,
      timeout: false,
      wires,
      parts: foundParts,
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
        '<div class="coast-hud">' +
          '<b>🌊 ' + t("退潮寻宝倒计时：{sec}秒", { sec: secLeft }) + '</b>' +
          '<span>' + t("潮位 {pct}%", { pct }) + '</span>' +
        '</div>' +
        '<div class="tide-meter"><i style="width:' + pct + '%"></i></div>' +
        '<div class="coast-grid">' +
          spots.map((s) =>
            '<button class="coast-spot ' + (s.opened ? "is-opened" : "") + '" data-spot="' + s.id + '" ' + (s.opened ? "disabled" : "") + '>' +
            (s.opened ? (s.kind === "wire" ? "⚡" : s.kind === "part" ? "🧩" : "💧") : s.icon) +
            '</button>'
          ).join("") +
        '</div>' +
      '</div>' +
      '<div class="goal-card"><b>' + t("已搜集：导线 ×{wires} · 漂流零件 ×{parts}", { wires, parts: foundParts.length }) + '</b>' +
      '<p id="coast-status">' + t(statusState.key, statusState.params) + '</p></div>' +
      '<div class="forest-actions">' +
        '<button id="coast-refresh" class="item-choice">' + t("换片沙滩搜寻") + '</button>' +
        '<button id="coast-evac" class="primary-button">' + t("携带战利品撤离") + '</button>' +
      '</div>';

    container.querySelectorAll("[data-spot]").forEach((btn) => {
      btn.onclick = () => {
        if (closed || window.SDK_MANAGER?.isPaused?.()) return;
        const spot = spots.find((s) => s.id === Number(btn.dataset.spot));
        if (!spot || spot.opened) return;
        spot.opened = true;
        if (spot.kind === "wire") {
          wires++;
          sfx("assemble");
          statusState = { key: "在贝壳下发现 1 根导线！" };
        } else if (spot.kind === "part" && partsPool?.length) {
          const p = partsPool[Math.floor(Math.random() * partsPool.length)];
          foundParts.push(p);
          sfx("assemble");
          statusState = { key: "捡到漂流零件：{emoji} {partName}！", params: { emoji: p.emoji, partName: t(p.name) } };
        } else {
          sfx("click");
          statusState = { key: "只有湿漉漉的海沙，继续翻找！" };
        }
        if (spots.every((s) => s.opened)) refillSpots();
        render();
      };
    });

    container.querySelector("#coast-refresh").onclick = () => {
      if (closed || window.SDK_MANAGER?.isPaused?.()) return;
      sfx("click");
      refillSpots();
      statusState = { key: "跑到下一段退潮沙滩继续搜寻！" };
      render();
    };
    container.querySelector("#coast-evac").onclick = () => {
      if (closed || window.SDK_MANAGER?.isPaused?.()) return;
      finishCoast(true, false);
    };
  }

  unsubPause = window.SDK_MANAGER?.onPauseChange?.((paused) => {
    if (paused) pauseBegin = Date.now();
    else if (pauseBegin) {
      pausedAccum += Date.now() - pauseBegin;
      pauseBegin = 0;
    }
  });
  unsubLang = window.I18N?.onLangChange?.(() => render());

  render();
  timer = setInterval(() => {
    if (closed || window.SDK_MANAGER?.isPaused?.()) return;
    if (elapsedMs() >= DURATION_MS) {
      finishCoast(false, true);
      return;
    }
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

function drawBronzeGear(ctx, cx, cy, r, angle, aligned, color) {
  ctx.save();
  ctx.translate(cx, cy);

  // Subtle ambient socket shadow + alignment halo
  ctx.fillStyle = "rgba(8, 14, 24, 0.72)";
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.18, 0, Math.PI * 2);
  ctx.fill();

  if (aligned) {
    ctx.strokeStyle = "rgba(103, 232, 249, 0.88)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.16, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 12 o'clock keystone marker above gear
  ctx.fillStyle = aligned ? "#67e8f9" : "#94a3b8";
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.24);
  ctx.lineTo(-6, -r * 1.42);
  ctx.lineTo(6, -r * 1.42);
  ctx.closePath();
  ctx.fill();

  ctx.rotate(angle);

  // Cog teeth
  ctx.fillStyle = color;
  for (let i = 0; i < 10; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / 10);
    ctx.fillRect(-r * 0.14, -r * 1.08, r * 0.28, r * 0.22);
    ctx.restore();
  }

  // Metallic rim gradient
  const grad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
  grad.addColorStop(0, "#fff2c6");
  grad.addColorStop(0.45, color);
  grad.addColorStop(1, "#2a3140");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
  ctx.fill();

  // Inner stone hub
  ctx.fillStyle = "#1c2738";
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
  ctx.fill();

  // Glowing inlaid directional arrow pointing UP at angle === 0
  ctx.fillStyle = aligned ? "#67e8f9" : "#fde047";
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.44);
  ctx.lineTo(r * 0.26, -r * 0.08);
  ctx.lineTo(r * 0.1, -r * 0.08);
  ctx.lineTo(r * 0.1, r * 0.36);
  ctx.lineTo(-r * 0.1, r * 0.36);
  ctx.lineTo(-r * 0.1, -r * 0.08);
  ctx.lineTo(-r * 0.26, -r * 0.08);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function mountRuins({ container, energy = 29, energyCap = 30, energyCost = 1, onResult, onExit }) {
  window.ISLAND_MAP?.setPaused?.(true);

  let dials = [0, 0, 0, 0, 0];
  let initialDials = [0, 0, 0, 0, 0];
  let moves = 0;
  let unlocked = false;
  let doorOpen = 0;
  let closed = false;
  let statusState = {
    key: "点击古代齿轮顺时针转动 90°（会联动相邻齿轮），全部朝上即可开启遗迹宝库！",
    params: null
  };

  function rotateAt(arr, index) {
    for (const idx of RUINS_COUPLED[index] || [index]) {
      arr[idx] = (arr[idx] + 1) % 4;
    }
  }

  function generatePuzzle() {
    do {
      dials = [0, 0, 0, 0, 0];
      const steps = 4 + Math.floor(Math.random() * 2);
      for (let s = 0; s < steps; s++) rotateAt(dials, Math.floor(Math.random() * 5));
    } while (dials.every((d) => d === 0));
    initialDials = [...dials];
    moves = 0;
  }
  generatePuzzle();

  container.innerHTML =
    '<div class="scene3d-shell" style="background:#0e1622">' +
      '<img src="assets/diorama/ruins-vault.webp" class="diorama-bg-art" alt="" draggable="false">' +
      '<canvas class="scene3d-canvas" style="position:relative;z-index:2;width:100%;height:100%;display:block;touch-action:none"></canvas>' +
      '<div class="hud3d-top">' +
        '<div class="hud3d-pill">' +
          '<b>🏛️ <span id="ruins-title"></span></b>' +
          '<span id="ruins-energy-badge" style="color:#fde047;font-weight:800"></span>' +
        '</div>' +
        '<div class="hud3d-pill">' +
          '<span id="ruins-conduits"></span>' +
          '<b id="ruins-moves" style="color:#7dd3fc"></b>' +
        '</div>' +
      '</div>' +
      '<div class="hud3d-bottom">' +
        '<div id="ruins-hint" class="hud3d-hint-chip"></div>' +
        '<div class="hud3d-bar" style="justify-content:space-between">' +
          '<button id="ruins-reset" class="hud3d-ghost-btn" type="button"></button>' +
          '<span id="ruins-tip-short" style="font-size:11px;color:#bfd7ee"></span>' +
          '<button id="ruins-exit" class="hud3d-ghost-btn" type="button"></button>' +
        '</div>' +
      '</div>' +
    '</div>';

  const shell = container.querySelector(".scene3d-shell");
  const canvasEl = shell.querySelector("canvas.scene3d-canvas");
  const ctx = canvasEl.getContext("2d");
  const titleEl = shell.querySelector("#ruins-title");
  const energyEl = shell.querySelector("#ruins-energy-badge");
  const conduitsEl = shell.querySelector("#ruins-conduits");
  const movesEl = shell.querySelector("#ruins-moves");
  const hintEl = shell.querySelector("#ruins-hint");
  const resetBtn = shell.querySelector("#ruins-reset");
  const shortTipEl = shell.querySelector("#ruins-tip-short");
  const exitBtn = shell.querySelector("#ruins-exit");

  let viewW = 800;
  let viewH = 600;
  let dpr = 1;
  let rafId = 0;
  let ro = null;
  let unsubLang = null;

  const gearAngles = dials.map((d) => d * (Math.PI * 0.5));
  const targetAngles = [...gearAngles];
  const gearColors = ["#d69e50", "#5aa88f", "#ecc05e", "#5aa88f", "#d69e50"];
  const popups = [];
  const embers = Array.from({ length: 28 }, (_, i) => ({
    x: i % 2 ? 0.16 + Math.random() * 0.08 : 0.76 + Math.random() * 0.08,
    y: 0.45 + Math.random() * 0.25,
    vy: 0.08 + Math.random() * 0.08,
    phase: i
  }));

  function gearLayout() {
    const cx = viewW * 0.5;
    const cy = viewH * 0.54;
    const spread = Math.min(viewW * 0.36, viewH * 0.48, 280);
    const r = Math.max(24, Math.min(44, spread * 0.175));
    const offsets = [
      [-1.0, 0.28],
      [-0.52, -0.06],
      [0, -0.22],
      [0.52, -0.06],
      [1.0, 0.28]
    ];
    return {
      cx,
      cy,
      r,
      points: offsets.map(([ox, oy]) => ({ x: cx + ox * spread, y: cy + oy * spread }))
    };
  }

  function resize() {
    if (closed) return;
    viewW = Math.max(1, shell.clientWidth);
    viewH = Math.max(1, shell.clientHeight);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvasEl.width = Math.round(viewW * dpr);
    canvasEl.height = Math.round(viewH * dpr);
  }
  ro = new ResizeObserver(resize);
  ro.observe(shell);
  resize();

  function getLitConduits() {
    return [
      dials[0] === 0 && dials[1] === 0,
      dials[2] === 0,
      dials[3] === 0 && dials[4] === 0
    ];
  }

  function refreshHud() {
    if (closed) return;
    const litCount = getLitConduits().filter(Boolean).length;
    titleEl.textContent = t(unlocked ? "遗迹石门已开启！" : "古代齿轮封印门");
    energyEl.textContent = t("⚡ 体力 {cur}/{cap}（已消耗 ⚡{cost}）", {
      cur: energy,
      cap: energyCap,
      cost: energyCost
    });
    conduitsEl.textContent = t("能量回路 {lit}/3", { lit: litCount });
    movesEl.textContent = t("已调整 {moves} 步", { moves });
    hintEl.textContent = t(statusState.key, statusState.params || {});
    shortTipEl.textContent = t("对齐全部 5 座古代齿轮（⬆️）开启宝库");
    resetBtn.textContent = "↺ " + t("重置机关");
    resetBtn.disabled = unlocked;
    exitBtn.textContent = "← " + t("返回浮岛");
  }

  function clickGear(idx) {
    if (closed || unlocked || window.SDK_MANAGER?.isPaused?.()) return;
    rotateAt(dials, idx);
    for (const k of RUINS_COUPLED[idx] || [idx]) targetAngles[k] += Math.PI * 0.5;
    moves++;
    const lay = gearLayout();
    const gp = lay.points[idx];

    if (dials.every((d) => d === 0)) {
      unlocked = true;
      sfx("hydraulic");
      setTimeout(() => { if (!closed) sfx("victory"); }, 220);
      window.SDK_MANAGER?.happytime?.();
      popups.push({ x: gp.x, y: gp.y, text: t("🏛️ 封印解除！"), color: "#86efac", life: 1.0 });
      statusState = { key: "咔哒！齿轮全部对齐，遗迹石门轰然开启！", params: null };
      refreshHud();
      setTimeout(() => {
        if (!closed) {
          cleanup();
          onResult?.({ success: true, moves });
        }
      }, 1150);
    } else {
      sfx("unlatch");
      popups.push({ x: gp.x, y: gp.y, text: t("⚙ 齿轮联动"), color: "#fde68a", life: 0.85 });
      statusState = { key: "齿轮啮合转动，继续对齐剩余箭头。", params: null };
      refreshHud();
    }
  }

  resetBtn.onclick = () => {
    if (closed || unlocked) return;
    sfx("click");
    dials = [...initialDials];
    dials.forEach((d, i) => { targetAngles[i] = d * Math.PI * 0.5; gearAngles[i] = targetAngles[i]; });
    moves = 0;
    statusState = { key: "机关已复原，重新尝试对齐 5 个齿轮。", params: null };
    refreshHud();
  };

  exitBtn.onclick = () => {
    if (closed) return;
    cleanup();
    onExit?.();
  };

  const onPointerUp = (e) => {
    if (closed || unlocked) return;
    const rect = canvasEl.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const lay = gearLayout();
    lay.points.forEach((pt, idx) => {
      if (Math.hypot(px - pt.x, py - pt.y) <= lay.r * 1.25) clickGear(idx);
    });
  };
  canvasEl.addEventListener("pointerup", onPointerUp);

  let prev = performance.now();
  function animate(now) {
    if (closed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    const sec = now * 0.001;

    for (let i = 0; i < 5; i++) {
      gearAngles[i] += (targetAngles[i] - gearAngles[i]) * Math.min(1, dt * 14);
    }
    if (unlocked && doorOpen < 1) {
      doorOpen = Math.min(1, doorOpen + dt * 1.35);
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, viewW, viewH);

    // Rising glowing brazier embers
    ctx.fillStyle = "#ffae42";
    for (const emb of embers) {
      emb.y -= emb.vy * dt;
      if (emb.y < 0.15) emb.y = 0.62;
      ctx.globalAlpha = 0.5 + 0.4 * Math.sin(sec * 4 + emb.phase);
      ctx.beginPath();
      ctx.arc(emb.x * viewW + Math.sin(sec * 2 + emb.phase) * 6, emb.y * viewH, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    const lay = gearLayout();
    const lit = getLitConduits();

    // Inner glowing golden treasure revealed when vault doors part
    if (doorOpen > 0.02) {
      const g = ctx.createRadialGradient(lay.cx, lay.cy, 8, lay.cx, lay.cy, lay.r * 3.8 * doorOpen);
      g.addColorStop(0, "rgba(255, 244, 179, 0.95)");
      g.addColorStop(0.45, "rgba(245, 158, 11, 0.55)");
      g.addColorStop(1, "rgba(245, 158, 11, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lay.cx, lay.cy, lay.r * 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = `${Math.round(lay.r * 1.4)}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("💎👑⚙️", lay.cx, lay.cy);
    }

    // 3 glowing energy conduit beam lines linking gears to the upper keystone
    const keystone = { x: lay.cx, y: lay.cy - lay.r * 2.55 };
    const drawConduit = (from, to, isOn) => {
      ctx.save();
      ctx.strokeStyle = isOn ? "#22d3ee" : "rgba(56, 189, 248, 0.2)";
      ctx.lineWidth = isOn ? 5 : 2.5;
      ctx.shadowColor = isOn ? "#22d3ee" : "transparent";
      ctx.shadowBlur = isOn ? 14 : 0;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
      ctx.restore();
    };
    drawConduit(lay.points[0], lay.points[1], lit[0]);
    drawConduit(lay.points[1], keystone, lit[0]);
    drawConduit(lay.points[2], keystone, lit[1]);
    drawConduit(lay.points[3], keystone, lit[2]);
    drawConduit(lay.points[4], lay.points[3], lit[2]);

    // Keystone crystal orb
    const litTotal = lit.filter(Boolean).length;
    ctx.save();
    ctx.fillStyle = litTotal >= 3 ? "#67e8f9" : "#38bdf8";
    ctx.shadowColor = "#22d3ee";
    ctx.shadowBlur = 6 + litTotal * 8;
    ctx.beginPath();
    ctx.arc(keystone.x, keystone.y, 12 + litTotal * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 5 interactive Bronze/Jade Gears (slide outward subtly as vault opens)
    const splitX = doorOpen * viewW * 0.22;
    lay.points.forEach((pt, idx) => {
      const dx = idx < 2 ? -splitX : idx > 2 ? splitX : 0;
      drawBronzeGear(ctx, pt.x + dx, pt.y, lay.r, gearAngles[idx], dials[idx] === 0, gearColors[idx]);
    });

    // Popups
    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.life -= dt;
      ctx.save();
      ctx.globalAlpha = Math.max(0, pop.life);
      ctx.font = "800 13px sans-serif";
      const tw = ctx.measureText(pop.text).width + 18;
      const py = pop.y - (1.0 - pop.life) * 42;
      ctx.fillStyle = "rgba(11, 22, 38, 0.88)";
      ctx.strokeStyle = pop.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(pop.x - tw / 2, py - 12, tw, 24, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pop.color;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(pop.text, pop.x, py);
      ctx.restore();
      if (pop.life <= 0) popups.splice(i, 1);
    }

    ctx.restore();
  }
  rafId = requestAnimationFrame(animate);

  unsubLang = window.I18N?.onLangChange?.(refreshHud);
  refreshHud();

  function cleanup() {
    if (closed) return;
    closed = true;
    unsubLang?.();
    if (rafId) cancelAnimationFrame(rafId);
    ro?.disconnect();
    canvasEl.removeEventListener("pointerup", onPointerUp);
    delete container._ruinsApi;
    window.ISLAND_MAP?.setPaused?.(false);
  }

  container._ruinsApi = {
    getState: () => ({
      dials: [...dials],
      coupled: RUINS_COUPLED,
      unlocked,
      moves,
      litCount: getLitConduits().filter(Boolean).length
    }),
    getGearScreenPos: (i) => {
      const rect = canvasEl.getBoundingClientRect();
      const lay = gearLayout();
      const pt = lay.points[i];
      if (!pt) return null;
      return { x: rect.left + pt.x, y: rect.top + pt.y };
    },
    clickGear
  };

  return {
    refreshLang: refreshHud,
    dispose: cleanup
  };
}

window.REGION_EXPLORATION = { mountCoast, mountRuins };
