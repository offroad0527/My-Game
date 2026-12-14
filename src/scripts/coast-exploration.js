/**
 * Fullscreen 2.5D Illustrated Coastal Tide Hunt Scene (cg-v42).
 * Illustrated sandy cove with animated rising surf tide, 11 buried treasure mounds,
 * grumpy smoking alarm clock cameo, 5-trash ocean cleanup mission, and tap/WASD explorer.
 */

const t = (...args) => (window.t ? window.t(...args) : args[0]);
const sfx = (name) => window.AUDIO_MANAGER?.play?.(name);

const DURATION_MS = 28000;

const ANCHOR_SPECS = [
  { kind: "starfish", icon: "⭐", x: 24, y: 36 },
  { kind: "shell", icon: "🐚", x: 50, y: 34 },
  { kind: "bottle", icon: "🍾", x: 76, y: 37 },
  { kind: "wirebox", icon: "📦", x: 20, y: 50 },
  { kind: "plastic", icon: "🛍️", x: 48, y: 49 },
  { kind: "crab", icon: "🦀", x: 74, y: 50 },
  { kind: "octopus", icon: "🐙", x: 84, y: 40 },
  { kind: "boot", icon: "🥾", x: 22, y: 66 },
  { kind: "scroll", icon: "📜", x: 42, y: 66 },
  { kind: "ring", icon: "⚙️", x: 64, y: 67 },
  { kind: "clam", icon: "🌊", x: 82, y: 65 }
];

const TRASH_SPECS = [
  { type: "can", icon: "🥫", x: 24, y: 42 },
  { type: "net", icon: "🕸️", x: 40, y: 56 },
  { type: "cup", icon: "🥤", x: 58, y: 40 },
  { type: "tire", icon: "🛞", x: 72, y: 60 },
  { type: "foam", icon: "🧊", x: 82, y: 45 }
];

function mount({ container, partsPool = [], onResult, startPaused = false }) {
  window.ISLAND_MAP?.setPaused?.(true);

  container.innerHTML =
    '<div class="scene3d-shell coast-3d-wrap exp25d-shell" data-eco="0" data-dug="0">' +
      '<div class="exp25d-stage" id="coast-stage">' +
        '<img class="exp25d-bg" src="assets/explore/coast-bay-bg.jpg?v=cg-v42" draggable="false" alt="">' +
        '<canvas class="exp25d-fx is-tide-layer" id="coast-fx"></canvas>' +
        '<div class="exp25d-entities" id="coast-entities"></div>' +
        '<div class="exp25d-entities coast25d-hazards" id="coast-hazards"></div>' +
        '<div class="exp25d-explorer" id="coast-player">' +
          '<img src="assets/props/explorer.png?v=cg-v42" draggable="false" alt="">' +
        '</div>' +
      '</div>' +
      '<div class="hud3d-top">' +
        '<div class="hud3d-pill"><b id="coast-timer">🌊</b><div class="tide-meter"><i id="coast-tide-fill" style="width:0%"></i></div></div>' +
        '<div class="hud3d-pill"><span id="coast-loot-chip">⚡ 0 · ✦ 0</span></div>' +
      '</div>' +
      '<div class="hud3d-bottom" id="coast-bottom-hud" hidden>' +
        '<div class="hud3d-hint-chip" id="coast-banner-title">' + t("点击沙滩任意位置跑过去挖掘半埋宝物！") + '</div>' +
        '<div class="hud3d-bar">' +
          '<small id="coast-status" style="flex:1 1 220px;color:#d8ebfa;font-size:11px;line-height:1.45"></small>' +
          '<button id="coast-evac" class="primary-button">' + t("携带战利品撤离") + '</button>' +
        '</div>' +
      '</div>' +
      '<div id="coast-overlay-slot"></div>' +
    '</div>';

  const wrap = container.querySelector(".coast-3d-wrap");
  const stageEl = wrap.querySelector("#coast-stage");
  const entitiesEl = wrap.querySelector("#coast-entities");
  const hazardsEl = wrap.querySelector("#coast-hazards");
  const playerEl = wrap.querySelector("#coast-player");
  const fxCanvas = wrap.querySelector("#coast-fx");
  const fCtx = fxCanvas.getContext("2d");
  const bottomHud = wrap.querySelector("#coast-bottom-hud");
  const overlaySlot = wrap.querySelector("#coast-overlay-slot");

  const anchors = ANCHOR_SPECS.map((a, idx) => ({ id: idx, ...a, dug: false }));
  let trashItems = [];
  let active = !startPaused;
  let ecoActive = false;
  let ecoCompleted = false;
  let wires = 0, gears = 0, bonusStars = 0, ecoStars = 0, dugCount = 0;
  const foundParts = [];
  let elapsedTideMs = 0;
  let closed = false, rafId = 0;
  let statusState = { key: "退潮露出宝藏与巡逻海怪：踩发光「震荡海螺」可震晕海怪，涨潮前带宝撤离！" };
  let bannerState = { key: "小心巡逻海怪！趁空档挖宝，踩震荡海螺可震晕海怪！" };
  const keysDown = new Set();

  const player = { x: 50, y: 74, tx: 50, ty: 74, facing: 1, stunUntil: 0, invulnUntil: 0, targetAnchorId: null, targetTrashId: null, targetConch: false };
  const seaMonsters = [
    { id: 0, icon: "🦀", x: 26, y: 42, minX: 18, maxX: 82, dir: 1, spd: 16.5, stunUntil: 0 },
    { id: 1, icon: "🐙", x: 74, y: 60, minX: 20, maxX: 80, dir: -1, spd: 13.5, stunUntil: 0 }
  ];
  const conch = { x: 34, y: 56, ready: true, respawnAt: 0 };
  const shockwaves = [];
  const particles = [], popups = [], critters = [];
  const gulls = [
    { x: 15, y: 12, sp: 8, ph: 0 },
    { x: 52, y: 18, sp: 6.5, ph: 2.1 },
    { x: 82, y: 14, sp: 9.2, ph: 4.0 }
  ];

  function emitSand(px, py, color = "#e8c474", count = 11) {
    const sw = Math.max(1, stageEl.clientWidth), sh = Math.max(1, stageEl.clientHeight);
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.2 + Math.random() * 2.5;
      particles.push({ x: (px / 100) * sw, y: (py / 100) * sh, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 0.9, color, r: 2.2 + Math.random() * 2.2, life: 1.0 });
    }
  }

  function addPopup(px, py, text, color = "#fde047") {
    const sw = Math.max(1, stageEl.clientWidth), sh = Math.max(1, stageEl.clientHeight);
    popups.push({ x: (px / 100) * sw, y: (py / 100) * sh - 16, text, color, life: 1.15 });
  }

  function renderEntitiesDom() {
    const ancHtml = anchors.filter((a) => !a.dug).map((a) =>
      `<button type="button" class="exp25d-entity coast25d-mound${ecoActive ? " is-dimmed" : ""}" data-c-anchor="${a.id}" style="left:${a.x}%;top:${a.y}%">` +
        `<span class="exp25d-ring is-sand"></span>` +
        `<span class="coast25d-sandcap"></span>` +
        `<b>${a.icon}</b>` +
      `</button>`
    ).join("");
    const trHtml = trashItems.filter((it) => !it.picked).map((it) =>
      `<button type="button" class="exp25d-entity exp25d-node coast25d-trash" data-c-trash="${it.id}" style="left:${it.x}%;top:${it.y}%">` +
        `<span class="exp25d-ring is-eco"></span><b>${it.icon}</b>` +
      `</button>`
    ).join("");
    const conchHtml = conch.ready
      ? `<button type="button" class="exp25d-entity exp25d-node coast25d-conch" data-c-conch="1" style="left:${conch.x}%;top:${conch.y}%">` +
          `<span class="exp25d-ring is-conch"></span><b>🐚⚡</b>` +
        `</button>`
      : "";
    entitiesEl.innerHTML = ancHtml + trHtml + conchHtml;
  }

  function renderMonstersDom() {
    hazardsEl.innerHTML = seaMonsters.map((m) =>
      `<div class="exp25d-entity coast25d-monster" data-c-monster="${m.id}" style="left:${m.x}%;top:${m.y}%">` +
        `<span class="coast25d-danger-ring"></span><b>${m.icon}</b><em class="coast25d-stun-tag" hidden>💫</em>` +
      `</div>`
    ).join("");
  }

  function refreshDomHud() {
    if (closed) return;
    const pct = Math.min(100, Math.round((elapsedTideMs / DURATION_MS) * 100));
    const secLeft = Math.max(0, Math.ceil((DURATION_MS - elapsedTideMs) / 1000));
    const timerEl = wrap.querySelector("#coast-timer");
    const fillEl = wrap.querySelector("#coast-tide-fill");
    const lootEl = wrap.querySelector("#coast-loot-chip");
    const bannerEl = wrap.querySelector("#coast-banner-title");
    const statusEl = wrap.querySelector("#coast-status");
    const evacBtn = wrap.querySelector("#coast-evac");

    if (timerEl) {
      timerEl.textContent = ecoActive
        ? t("♻️ 海洋环保任务中（潮水已暂停）")
        : t("🌊 涨潮倒计时：{sec}秒 · 潮位 {pct}%", { sec: secLeft, pct });
    }
    if (fillEl) fillEl.style.width = pct + "%";
    if (lootEl) {
      lootEl.textContent = t("导线 ×{wires} · 齿轮 ×{gears} · 零件 ×{parts} · 星币 +{stars}", {
        wires, gears, parts: foundParts.length, stars: bonusStars + ecoStars
      });
    }
    if (bannerEl) bannerEl.textContent = t(bannerState.key, bannerState.params);
    if (statusEl) statusEl.textContent = t(statusState.key, statusState.params);
    if (evacBtn) {
      if (ecoActive) {
        const left = trashItems.filter((it) => !it.picked).length;
        evacBtn.disabled = true;
        evacBtn.textContent = t("清理海洋垃圾（还剩 {left}/5）", { left });
      } else {
        evacBtn.disabled = false;
        evacBtn.textContent = t("携带战利品撤离");
      }
    }
    wrap.dataset.eco = ecoActive ? "1" : "0";
    wrap.dataset.dug = String(dugCount);
  }

  const pickPart = () => (partsPool.length ? partsPool[Math.floor(Math.random() * partsPool.length)] : null);

  function digAnchor(anc) {
    if (!anc || anc.dug || closed) return;
    if (ecoActive) {
      sfx("error");
      bannerState = { key: "♻️ 环保清扫期间：其他宝物已冻结！" };
      statusState = { key: "请专心先捡完沙滩上剩余的海洋垃圾，才能继续挖掘宝藏。" };
      addPopup(anc.x, anc.y, "🔒♻️", "#ffb499");
      refreshDomHud();
      return;
    }
    anc.dug = true;
    dugCount++;
    emitSand(anc.x, anc.y, "#ebd08a", 12);

    switch (anc.kind) {
      case "starfish": {
        bonusStars += 2; sfx("assemble");
        bannerState = { key: "⭐ 翻出闪亮海星！" };
        statusState = { key: "拾取沙地海星，收获 +2 星币。" };
        addPopup(anc.x, anc.y, "+2 ★", "#ffe98c");
        break;
      }
      case "shell": {
        bonusStars += 3; sfx("victory");
        bannerState = { key: "🐚 打开大贝壳，发现珍珠！" };
        statusState = { key: "洁白珍珠闪闪发光，收获 +3 星币。" };
        addPopup(anc.x, anc.y, "+3 ★ ⚪", "#fff3e6");
        break;
      }
      case "bottle": {
        sfx("click");
        bannerState = { key: "🍾 挖到一个空酒瓶…" };
        statusState = { key: "里面只有半口咸海水和昨天沙蟹的吐槽：今天也没中奖。" };
        addPopup(anc.x, anc.y, "🍾💨", "#cfe8f2");
        break;
      }
      case "octopus": {
        wires += 1; gears += 1; sfx("error");
        critters.push({ kind: "clock", x: anc.x, y: anc.y, life: 3.0 });
        bannerState = { key: "🐙 拔起章鱼触手——竟然拽出个冒烟暴躁闹钟！" };
        statusState = { key: "它生气地噗噗冒烟丢下导线 ×1、齿轮 ×1 后跑去工坊串门了！" };
        addPopup(anc.x, anc.y, "⏰💢", "#ff9e85");
        break;
      }
      case "plastic": {
        ecoActive = true;
        sfx("dismantle");
        trashItems = TRASH_SPECS.map((tr, idx) => ({ id: idx, ...tr, picked: false }));
        bannerState = { key: "🛍️ 触发海洋环保清扫任务（已暂停涨潮）！" };
        statusState = { key: "小修换上垃圾夹！捡完沙滩上 5 件海洋垃圾才可撤离。" };
        addPopup(anc.x, anc.y, "♻️ 0/5", "#9cffc8");
        break;
      }
      case "wirebox": {
        wires += 2; sfx("assemble");
        bannerState = { key: "📦 挖出漂流防潮木箱！" };
        statusState = { key: "箱子里捆着干爽的铜导线 ×2。" };
        addPopup(anc.x, anc.y, "+2 ⚡", "#c2f0ff");
        break;
      }
      case "crab": {
        wires += 1;
        const part = pickPart();
        if (part && !foundParts.some((p) => p.id === part.id)) foundParts.push(part);
        player.stunUntil = performance.now() + 500;
        sfx("error");
        critters.push({ kind: "crab", x: anc.x, y: anc.y, vx: anc.x > 50 ? 18 : -18, life: 1.6 });
        bannerState = { key: "🦀 横行小螃蟹冲了出来！" };
        statusState = part
          ? { key: "被吓了一跳！螃蟹留下一截导线与「{part}」。", params: { part: t(part.name) } }
          : { key: "被螃蟹钳子吓了一跳，捡到导线 ×1！" };
        addPopup(anc.x, anc.y, "🦀!", "#ffb099");
        break;
      }
      case "boot": {
        gears += 1; sfx("assemble");
        bannerState = { key: "🥾 捞到一只亮黄雨靴！" };
        statusState = { key: "倒出一只生锈却还挺顺滑的齿轮 ×1。" };
        addPopup(anc.x, anc.y, "+1 ⚙️", "#ffe599");
        break;
      }
      case "scroll": {
        bonusStars += 2; sfx("victory");
        bannerState = { key: "📜 破译海盗漂流瓶！" };
        statusState = { key: "瓶内藏有顺风密语：获得 +2 星币！" };
        addPopup(anc.x, anc.y, "+2 ★", "#ffe6a8");
        break;
      }
      case "ring": {
        gears += 2; sfx("assemble");
        bannerState = { key: "⚙️ 发现沉船黄铜齿环！" };
        statusState = { key: "拆下完好的飞船齿轮 ×2。" };
        addPopup(anc.x, anc.y, "+2 ⚙️", "#ffd29e");
        break;
      }
      case "clam": {
        wires += 1; bonusStars += 1; sfx("click");
        bannerState = { key: "🌊 紫色蛤蜊猛打了个喷嚏！" };
        statusState = { key: "喷出一根亮晶晶的导线和 1 枚星币！" };
        addPopup(anc.x, anc.y, "+1 ⚡ +1 ★", "#c9f5ff");
        break;
      }
    }
    renderEntitiesDom();
    refreshDomHud();
  }

  function pickTrash(it) {
    if (!it || it.picked || closed) return;
    it.picked = true;
    ecoStars += 1;
    sfx("assemble");
    emitSand(it.x, it.y, "#7bf2ae", 10);
    const cleaned = trashItems.filter((x) => x.picked).length;
    addPopup(it.x, it.y, `♻️ ${cleaned}/5`, "#9effc6");
    if (cleaned >= 5) {
      ecoActive = false;
      ecoCompleted = true;
      ecoStars += 4;
      sfx("victory");
      window.SDK_MANAGER?.happytime?.();
      bannerState = { key: "🌟 海洋环保小卫士！海滩重焕洁净！" };
      statusState = { key: "清扫完 5 件海洋垃圾获额外 +4 星币！涨潮恢复，可继续挖宝或撤离。" };
      addPopup(50, 42, "+4 ★ ♻️", "#fff09c");
    } else {
      bannerState = { key: "♻️ 正在清理海洋垃圾 ({done}/5)", params: { done: cleaned } };
      statusState = { key: "每捡 1 件垃圾奖励 +1 星币，清完即可恢复寻宝。" };
    }
    renderEntitiesDom();
    refreshDomHud();
  }

  function triggerConch(now = performance.now()) {
    if (!conch.ready || closed) return;
    conch.ready = false;
    conch.respawnAt = now + 7000;
    const sw = Math.max(1, stageEl.clientWidth), sh = Math.max(1, stageEl.clientHeight);
    shockwaves.push({ x: (conch.x / 100) * sw, y: (conch.y / 100) * sh, r: 8, maxR: Math.max(sw, sh) * 0.48, life: 1.0 });
    seaMonsters.forEach((m) => { m.stunUntil = now + 3500; });
    sfx("shield");
    emitSand(conch.x, conch.y, "#38bdf8", 14);
    addPopup(conch.x, conch.y, t("🌊⚡ 震晕海怪 3.5s!"), "#7dd3fc");
    bannerState = { key: "🐚 震荡海螺触发！海怪全员晕眩 3.5 秒，趁现在抓紧挖宝！" };
    statusState = { key: "海螺声波已击晕巡逻海怪，海螺将在 7 秒后重新充能。" };
    renderEntitiesDom();
    refreshDomHud();
  }

  function finishHunt(success, reasonKey, reasonParams = undefined, emptyRetreat = false) {
    if (closed) return;
    dispose();
    onResult({
      success,
      emptyRetreat,
      wires,
      gears,
      stars: bonusStars + ecoStars,
      ecoCompleted,
      parts: foundParts,
      reasonKey,
      reasonParams
    });
  }

  const onStageClick = (e) => {
    if (!active || closed || performance.now() < player.stunUntil) return;
    const cBtn = e.target.closest?.("[data-c-conch]");
    if (cBtn && conch.ready) {
      if (Math.hypot(player.x - conch.x, player.y - conch.y) < 10) triggerConch();
      else { player.tx = conch.x; player.ty = conch.y; player.targetConch = true; player.targetTrashId = null; player.targetAnchorId = null; }
      return;
    }
    const tBtn = e.target.closest?.("[data-c-trash]");
    if (tBtn) {
      const it = trashItems.find((x) => x.id === Number(tBtn.dataset.cTrash));
      if (it && !it.picked) {
        if (Math.hypot(player.x - it.x, player.y - it.y) < 10) pickTrash(it);
        else { player.tx = it.x; player.ty = it.y; player.targetTrashId = it.id; player.targetAnchorId = null; player.targetConch = false; }
      }
      return;
    }
    const aBtn = e.target.closest?.("[data-c-anchor]");
    if (aBtn) {
      const anc = anchors.find((x) => x.id === Number(aBtn.dataset.cAnchor));
      if (anc && !anc.dug) {
        if (Math.hypot(player.x - anc.x, player.y - anc.y) < 10) digAnchor(anc);
        else { player.tx = anc.x; player.ty = anc.y; player.targetAnchorId = anc.id; player.targetTrashId = null; player.targetConch = false; }
      }
      return;
    }
    const r = stageEl.getBoundingClientRect();
    player.tx = Math.max(12, Math.min(88, ((e.clientX - r.left) / r.width) * 100));
    player.ty = Math.max(28, Math.min(82, ((e.clientY - r.top) / r.height) * 100));
    player.targetAnchorId = null;
    player.targetTrashId = null;
    player.targetConch = false;
  };
  stageEl.addEventListener("click", onStageClick);

  const onKeyDown = (e) => {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "KeyW", "KeyA", "KeyS", "KeyD"].includes(e.code)) keysDown.add(e.code);
  };
  const onKeyUp = (e) => { keysDown.delete(e.code); };
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  wrap.querySelector("#coast-evac").onclick = () => {
    if (ecoActive || closed) return;
    const totalLoot = wires + gears + bonusStars + ecoStars + foundParts.length;
    if (totalLoot <= 0) {
      sfx("click");
      finishHunt(false, "空手撤离海岸，本次未挖掘任何宝物或带回战利品。", undefined, true);
      return;
    }
    sfx("victory");
    finishHunt(true, "赶在涨潮前安全撤离！带走导线 ×{wires}、齿轮 ×{gears}、星币 +{stars}。", {
      wires, gears, stars: bonusStars + ecoStars
    });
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

  let lastMs = performance.now();
  function animate(now) {
    if (closed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastMs) / 1000));
    lastMs = now;
    const sec = now * 0.001;

    if (active && !ecoActive) {
      elapsedTideMs = Math.min(DURATION_MS, elapsedTideMs + dt * 1000);
      if (Math.random() < 0.14) refreshDomHud();
      if (elapsedTideMs >= DURATION_MS) {
        const lostW = wires > 1 ? Math.floor(wires / 2) : 0;
        const lostG = gears > 1 ? Math.floor(gears / 2) : 0;
        wires -= lostW; gears -= lostG;
        sfx("error");
        finishHunt(false, "涨潮慢了一步被海水打湿撤离，冲掉了部分收获，仅保住导线 ×{wires}、齿轮 ×{gears}。", { wires, gears });
        return;
      }
    }

    if (active && !conch.ready && now >= conch.respawnAt) {
      conch.ready = true;
      conch.x = 26 + Math.random() * 48;
      conch.y = 48 + Math.random() * 20;
      addPopup(conch.x, conch.y, "🐚⚡", "#7dd3fc");
      renderEntitiesDom();
    }

    if (active && now >= player.stunUntil) {
      let kx = 0, ky = 0;
      if (keysDown.has("ArrowLeft") || keysDown.has("KeyA")) kx -= 1;
      if (keysDown.has("ArrowRight") || keysDown.has("KeyD")) kx += 1;
      if (keysDown.has("ArrowUp") || keysDown.has("KeyW")) ky -= 1;
      if (keysDown.has("ArrowDown") || keysDown.has("KeyS")) ky += 1;
      if (kx || ky) {
        const len = Math.hypot(kx, ky) || 1;
        player.tx = Math.max(12, Math.min(88, player.x + (kx / len) * 6));
        player.ty = Math.max(28, Math.min(82, player.y + (ky / len) * 6));
        player.targetAnchorId = null; player.targetTrashId = null; player.targetConch = false;
      }
      const dx = player.tx - player.x, dy = player.ty - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.8) {
        const step = Math.min(dist, 38 * dt);
        player.x += (dx / dist) * step;
        player.y += (dy / dist) * step;
        if (Math.abs(dx) > 0.2) player.facing = dx >= 0 ? 1 : -1;
      } else {
        if (player.targetConch) {
          player.targetConch = false;
          if (conch.ready) triggerConch(now);
        } else if (player.targetTrashId !== null) {
          const it = trashItems.find((q) => q.id === player.targetTrashId);
          player.targetTrashId = null;
          if (it && !it.picked) pickTrash(it);
        } else if (player.targetAnchorId !== null) {
          const anc = anchors.find((q) => q.id === player.targetAnchorId);
          player.targetAnchorId = null;
          if (anc && !anc.dug) digAnchor(anc);
        }
      }
      if (conch.ready && Math.hypot(player.x - conch.x, player.y - conch.y) < 7.5) triggerConch(now);
      for (const it of trashItems) if (!it.picked && Math.hypot(player.x - it.x, player.y - it.y) < 7.5) pickTrash(it);
      if (!ecoActive) {
        for (const anc of anchors) if (!anc.dug && Math.hypot(player.x - anc.x, player.y - anc.y) < 7.5) digAnchor(anc);
      }
    }

    if (active) {
      seaMonsters.forEach((m) => {
        const stunned = now < m.stunUntil;
        if (!stunned) {
          m.x += m.dir * m.spd * dt;
          if (m.x <= m.minX) { m.x = m.minX; m.dir = 1; }
          if (m.x >= m.maxX) { m.x = m.maxX; m.dir = -1; }
        }
        const el = hazardsEl.querySelector(`[data-c-monster="${m.id}"]`);
        if (el) {
          el.style.left = `${m.x.toFixed(2)}%`;
          el.style.top = `${m.y.toFixed(2)}%`;
          el.classList.toggle("is-stunned", stunned);
          const tag = el.querySelector(".coast25d-stun-tag");
          if (tag) tag.hidden = !stunned;
        }
        if (!ecoActive && !stunned && now >= player.invulnUntil && Math.hypot(player.x - m.x, player.y - m.y) < 8.5) {
          player.stunUntil = now + 750;
          player.invulnUntil = now + 2000;
          player.y = Math.min(82, player.y + 7);
          player.tx = player.x;
          player.ty = player.y;
          sfx("error");
          emitSand(player.x, player.y, "#fb7185", 14);
          let dropTxt = "💥!";
          if (wires > 0) { wires--; dropTxt = "💥 -1 ⚡"; }
          else if (gears > 0) { gears--; dropTxt = "💥 -1 ⚙️"; }
          else if (bonusStars > 0) { bonusStars--; dropTxt = "💥 -1 ★"; }
          addPopup(player.x, player.y, dropTxt, "#fda4af");
          bannerState = { key: "⚠️ 撞上巡逻海怪！被击退震落战利品！" };
          statusState = { key: "躲开海怪红圈，或踩亮蓝色「震荡海螺」击晕海怪再挖宝！" };
          refreshDomHud();
        }
      });
    }

    playerEl.classList.toggle("is-invuln", now < player.invulnUntil);
    playerEl.style.left = `${player.x.toFixed(2)}%`;
    playerEl.style.top = `${player.y.toFixed(2)}%`;
    playerEl.style.setProperty("--facing", String(player.facing));

    const sw = Math.max(1, stageEl.clientWidth), sh = Math.max(1, stageEl.clientHeight);
    fCtx.clearRect(0, 0, sw, sh);

    // Animated rising translucent tide & rolling white surf foam
    const tidePct = elapsedTideMs / DURATION_MS;
    const tideY = sh * (0.25 + tidePct * 0.46) + Math.sin(sec * 2.2) * 5;
    const wg = fCtx.createLinearGradient(0, sh * 0.16, 0, tideY);
    wg.addColorStop(0, "rgba(14, 165, 233, 0.34)");
    wg.addColorStop(0.75, "rgba(56, 189, 248, 0.36)");
    wg.addColorStop(1, "rgba(186, 230, 253, 0.45)");
    fCtx.fillStyle = wg;
    fCtx.beginPath();
    fCtx.moveTo(0, 0);
    fCtx.lineTo(sw, 0);
    fCtx.lineTo(sw, tideY);
    for (let x = sw; x >= 0; x -= 16) {
      fCtx.lineTo(x, tideY + Math.sin(x * 0.04 + sec * 3.1) * 6);
    }
    fCtx.closePath();
    fCtx.fill();

    fCtx.strokeStyle = "rgba(255, 255, 255, 0.78)";
    fCtx.lineWidth = 3.2;
    fCtx.beginPath();
    for (let x = 0; x <= sw; x += 12) {
      const wy = tideY + Math.sin(x * 0.04 + sec * 3.1) * 6;
      if (x === 0) fCtx.moveTo(x, wy);
      else fCtx.lineTo(x, wy);
    }
    fCtx.stroke();

    // Gliding seagulls
    fCtx.strokeStyle = "rgba(255,255,255,0.86)";
    fCtx.lineWidth = 2;
    gulls.forEach((g) => {
      g.x = (g.x + g.sp * dt) % 112;
      const gx = ((g.x - 6) / 100) * sw;
      const gy = (g.y / 100) * sh + Math.sin(sec * 2.5 + g.ph) * 4;
      const flap = Math.sin(sec * 8 + g.ph) * 4;
      fCtx.beginPath();
      fCtx.moveTo(gx - 9, gy - flap);
      fCtx.quadraticCurveTo(gx - 4, gy - 5, gx, gy);
      fCtx.quadraticCurveTo(gx + 4, gy - 5, gx + 9, gy - flap);
      fCtx.stroke();
    });

    // Animated grumpy clock & scuttling crab sprites
    fCtx.font = "22px system-ui, sans-serif";
    fCtx.textAlign = "center";
    for (let i = critters.length - 1; i >= 0; i--) {
      const c = critters[i];
      c.life -= dt;
      if (c.life <= 0) { critters.splice(i, 1); continue; }
      if (c.kind === "crab") {
        c.x += c.vx * dt;
        fCtx.fillText("🦀", (c.x / 100) * sw, (c.y / 100) * sh);
      } else {
        const cx = (c.x / 100) * sw + Math.sin(sec * 35) * 3;
        const cy = (c.y / 100) * sh;
        fCtx.fillText("⏰", cx, cy);
        if (Math.random() < 0.25) particles.push({ x: cx, y: cy - 12, vx: (Math.random() - 0.5), vy: -1.4, color: "#94a3b8", r: 3, life: 0.7 });
      }
    }

    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const wv = shockwaves[i];
      wv.r += (wv.maxR - wv.r) * 0.14 + 4;
      wv.life -= 0.032;
      if (wv.life <= 0) { shockwaves.splice(i, 1); continue; }
      fCtx.save();
      fCtx.globalAlpha = Math.max(0, wv.life * 0.8);
      fCtx.strokeStyle = "#38bdf8";
      fCtx.lineWidth = 3.5;
      fCtx.beginPath();
      fCtx.arc(wv.x, wv.y, wv.r, 0, Math.PI * 2);
      fCtx.stroke();
      fCtx.restore();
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

  wrap._coastApi = {
    getTargetPoints() {
      const list = [];
      entitiesEl.querySelectorAll("[data-c-anchor]").forEach((el) => {
        const id = Number(el.dataset.cAnchor);
        const a = anchors[id];
        const r = el.getBoundingClientRect();
        list.push({ kind: a?.kind || "anchor", id: String(id), x: r.left + r.width / 2, y: r.top + r.height / 2 });
      });
      entitiesEl.querySelectorAll("[data-c-trash]").forEach((el) => {
        const r = el.getBoundingClientRect();
        list.push({ kind: "trash", id: el.dataset.cTrash, x: r.left + r.width / 2, y: r.top + r.height / 2 });
      });
      return list;
    }
  };

  function startHunt() {
    active = true;
    elapsedTideMs = 0;
    overlaySlot.innerHTML = "";
    bottomHud.hidden = false;
    renderEntitiesDom();
    renderMonstersDom();
    refreshDomHud();
  }

  function showIntroOverlay({ statusText, onStart, onBack, backLabel = "返回浮岛" }) {
    bottomHud.hidden = true;
    overlaySlot.innerHTML =
      '<div class="prep3d-backdrop">' +
        '<div class="prep3d-sheet">' +
          '<div class="forest-season-badge">🌊 ' + t("海岸 · 区域探索") + '</div>' +
          '<h3>' + t("海岸潮汐寻宝") + '</h3>' +
          '<p>' + t("消耗 1 体力趁退潮翻找导线与漂流零件；躲避巡逻海怪，踩亮「震荡海螺」可击晕它们，涨潮前带走战利品撤离。") + '</p>' +
          '<p>' + t("每圈首次落点仍额外获得 1 个区域材料。") + '</p>' +
          '<p id="region-status" style="color:#ffd19c">' + (statusText || "") + '</p>' +
          '<div class="prep3d-actions">' +
            '<button id="start-region" class="primary-button">' + t("开始探索 · ⚡1") + '</button>' +
            '<button id="coast-back-intro" class="hud3d-ghost-btn">' + t(backLabel) + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    overlaySlot.querySelector("#start-region").onclick = onStart;
    overlaySlot.querySelector("#coast-back-intro").onclick = onBack;
  }

  function dispose() {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(rafId);
    ro.disconnect();
    stageEl.removeEventListener("click", onStageClick);
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.ISLAND_MAP?.setPaused?.(false);
  }

  renderEntitiesDom();
  renderMonstersDom();
  if (startPaused) bottomHud.hidden = true;
  else startHunt();
  rafId = requestAnimationFrame(animate);

  return {
    dispose,
    startHunt,
    showIntroOverlay,
    refreshLang() { refreshDomHud(); }
  };
}

window.COAST_EXPLORATION = { mount };
