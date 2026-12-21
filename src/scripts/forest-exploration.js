/**
 * Fullscreen 2.5D Illustrated Four-Season Forest Exploration Scene (cg-v48).
 * Automatic Spring -> Summer -> Autumn -> Winter cycle with mystery prepare phase,
 * seasonal weather & lighting, active Blanket / Bug Spray skills, and tap/WASD explorer.
 */

const t = (...args) => (window.t ? window.t(...args) : args[0]);
const sfx = (name) => window.AUDIO_MANAGER?.play?.(name);

const seasons = [
  { id: 0, icon: "🌸", short: "春", title: "春季", background: "spring", item: "树苗", intro: "春季不可砍树，但可以采集嫩树苗，带回浮岛家园种植！" },
  { id: 1, icon: "☀️", short: "夏", title: "夏季", background: "summer", item: "花卉", intro: "夏季可采集花卉，但会有虫群巡逻追击；防虫喷雾可展开绿色防护罩。" },
  { id: 2, icon: "🍁", short: "秋", title: "秋季", background: "autumn", item: "果实", intro: "秋季靠近金色果树摇一摇，果实会从枝头跌落林地，跑过去拾取吧！" },
  { id: 3, icon: "❄️", short: "冬", title: "冬季", background: "winter", item: "木料", intro: "冬季可挥斧砍伐白雪松树获取木料；小修头顶会实时消耗体温，归零会冻成冰块！" }
];

const TREE_DEFS = [
  { id: "n", x: 50, y: 27 },
  { id: "w", x: 22, y: 40 },
  { id: "e", x: 78, y: 40 },
  { id: "sw", x: 24, y: 67 },
  { id: "se", x: 76, y: 67 }
];

const NODE_SPOTS = [
  { x: 35, y: 36 },
  { x: 65, y: 36 },
  { x: 50, y: 48 },
  { x: 34, y: 61 },
  { x: 66, y: 61 }
];

function seasonStripMarkup(activeIdx, hiddenMystery = false) {
  if (hiddenMystery) {
    return (
      '<div class="season-strip" aria-label="' + t("未知季节") + '">' +
        seasons.map((s) => '<span class="season-step">' + s.icon + " " + t(s.short) + "</span>").join('<span class="season-arrow">·</span>') +
        '<span class="season-step is-active">❓ ' + t("未知") + "</span>" +
      "</div>"
    );
  }
  return (
    '<div class="season-strip" aria-label="' + t("四季轮换顺序") + '">' +
      seasons.map((s, idx) =>
        '<span class="season-step ' + (idx === activeIdx ? "is-active" : "") + '" data-season-step="' + idx + '">' +
          s.icon + " " + t(s.short) +
        "</span>"
      ).join('<span class="season-arrow">→</span>') +
    "</div>"
  );
}

const TREE_SPRITES = [
  "assets/explore/tree_spring.png",
  "assets/explore/tree_summer.png",
  "assets/explore/tree_autumn.png",
  "assets/explore/tree_winter.png"
];

function buildTreeMarkup(seasonIdx, mystery) {
  const src = mystery ? TREE_SPRITES[1] : (TREE_SPRITES[seasonIdx] || TREE_SPRITES[1]);
  return (
    '<span class="forest25d-tree-shadow"></span>' +
    '<img class="forest25d-tree-img' + (mystery ? " is-mystery" : "") + '" src="' + src + '?v=cg-v48" draggable="false" alt="">'
  );
}

function mount({ container, run, save, onResult, onEscape, returnLabel = "返回浮岛", isFloor1Intro = false }) {
  let closed = false;
  let rafId = 0;
  let freezeTimer = 0;
  let hintState = null;

  const slots = () => 5 - run.gear.length;
  const persist = () => save?.();
  const currentSeason = () => seasons[((run.season % 4) + 4) % 4];
  const nextSeason = () => seasons[(run.season + 1) % 4];

  let blanketUses = 2;
  let sprayUses = 2;
  let fullBagWarnUntil = 0;
  window.ISLAND_MAP?.setPaused?.(true);

  container.innerHTML =
    '<div class="scene3d-shell forest-3d-wrap exp25d-shell" data-season="' + (run.phase === "prepare" ? "mystery" : run.season) + '" data-warmth="' + Math.round(run.warmth ?? 100) + '" data-loot="' + (run.loot || 0) + '">' +
      '<div class="exp25d-stage" id="forest-stage">' +
        '<img class="exp25d-bg is-season-' + (run.phase === "prepare" ? "mystery" : run.season) + '" id="forest-bg" src="assets/explore/forest-glade-bg.jpg?v=cg-v48" draggable="false" alt="">' +
        '<div class="exp25d-entities" id="forest-entities"></div>' +
        '<div class="exp25d-explorer" id="forest-player">' +
          '<div class="exp25d-player-shield" id="forest-player-shield" hidden></div>' +
          '<div class="exp25d-warmth-bar" id="forest-warmth-bar" hidden><i id="forest-warmth-fill"></i></div>' +
          '<img src="assets/props/explorer.png?v=cg-v48" draggable="false" alt="">' +
          '<span class="exp25d-gear-tag" id="forest-scarf-tag" hidden>🧣</span>' +
          '<span class="exp25d-gear-tag is-ice" id="forest-ice-tag" hidden>🧊</span>' +
        '</div>' +
        '<canvas class="exp25d-fx" id="forest-fx"></canvas>' +
      '</div>' +
      '<div class="hud3d-top">' +
        '<div class="hud3d-pill" id="forest-season-hud"></div>' +
        '<div class="hud3d-pill"><b id="forest-bag"></b> · <small id="forest-status"></small></div>' +
      '</div>' +
      '<div class="hud3d-bottom" id="forest-bottom-hud" hidden>' +
        '<div class="hud3d-hint-chip" id="forest-hint"></div>' +
        '<div class="hud3d-bar">' +
          '<div id="forest-slot-icons" class="forest-slot-icons" aria-label="' + t("副本背包") + '"></div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
            '<button id="forest-use-gear" class="hud3d-ghost-btn" hidden></button>' +
            '<button id="forest-leave" class="primary-button"></button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div id="forest-overlay-slot"></div>' +
    '</div>';

  const wrap = container.querySelector(".forest-3d-wrap");
  const stageEl = wrap.querySelector("#forest-stage");
  const bgEl = wrap.querySelector("#forest-bg");
  const entitiesEl = wrap.querySelector("#forest-entities");
  const playerEl = wrap.querySelector("#forest-player");
  const shieldEl = wrap.querySelector("#forest-player-shield");
  const warmthBarEl = wrap.querySelector("#forest-warmth-bar");
  const warmthFillEl = wrap.querySelector("#forest-warmth-fill");
  const scarfEl = wrap.querySelector("#forest-scarf-tag");
  const iceEl = wrap.querySelector("#forest-ice-tag");
  const fxCanvas = wrap.querySelector("#forest-fx");
  const fCtx = fxCanvas.getContext("2d");
  const bottomHud = wrap.querySelector("#forest-bottom-hud");
  const overlaySlot = wrap.querySelector("#forest-overlay-slot");

  const player = { x: 50, y: 59, tx: 50, ty: 59, facing: 1, stunUntil: 0, targetNodeId: null, targetTreeId: null, targetDropId: null };
  let trees = [];
  let nodes = [];
  let drops = [];
  let swarms = [];
  const particles = [];
  const popups = [];
  const keysDown = new Set();

  const weatherMotes = Array.from({ length: 34 }, () => ({
    x: Math.random() * 100,
    y: Math.random() * 100,
    sp: 4 + Math.random() * 7,
    ph: Math.random() * Math.PI * 2,
    r: 2 + Math.random() * 2.5
  }));

  function addBurst(px, py, color, count = 12) {
    const sw = Math.max(1, stageEl.clientWidth);
    const sh = Math.max(1, stageEl.clientHeight);
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.2 + Math.random() * 2.6;
      particles.push({ x: (px / 100) * sw, y: (py / 100) * sh, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 0.8, color, r: 2.2 + Math.random() * 2.4, life: 1.0 });
    }
  }

  function addPopup(px, py, text, color = "#fde047") {
    const sw = Math.max(1, stageEl.clientWidth);
    const sh = Math.max(1, stageEl.clientHeight);
    popups.push({ x: (px / 100) * sw, y: (py / 100) * sh - 18, text, color, life: 1.15 });
  }

  function setHint(key, params) {
    hintState = key ? { key, params } : null;
    const hint = wrap.querySelector("#forest-hint");
    if (hint) hint.textContent = hintState ? t(hintState.key, hintState.params) : "";
  }

  function spawnGatherNodes() {
    nodes = [];
    if (run.season !== 0 && run.season !== 1) return;
    nodes = NODE_SPOTS.map((pt, idx) => ({ id: idx, x: pt.x, y: pt.y, collected: false }));
  }

  function buildSceneEntities() {
    const isMystery = run.phase === "prepare";
    bgEl.className = "exp25d-bg is-season-" + (isMystery ? "mystery" : run.season);
    wrap.dataset.season = isMystery ? "mystery" : String(run.season);
    trees = TREE_DEFS.map((d) => ({ ...d, hits: 0, shakeUntil: 0 }));
    drops = [];
    swarms = [];
    nodes = [];
    if (!isMystery) {
      spawnGatherNodes();
      if (run.season === 1) {
        swarms = [
          { id: 0, x: 32, y: 48, vx: 11, vy: 8, cooldownUntil: 0 },
          { id: 1, x: 68, y: 54, vx: -10, vy: -9, cooldownUntil: 0 }
        ];
      }
    }
    const hasBlanket = run.gear.includes("blanket");
    const hasSpray = run.gear.includes("spray");
    scarfEl.hidden = !(run.season === 3 && hasBlanket && !isMystery);
    shieldEl.hidden = !(run.season === 1 && hasSpray && !isMystery);
    warmthBarEl.hidden = !(run.season === 3 && !isMystery);
    iceEl.hidden = !run.frozen;
    renderEntitiesDom();
  }

  function renderEntitiesDom() {
    const isMystery = run.phase === "prepare";
    const treeHtmlContent = buildTreeMarkup(run.season, isMystery);
    const treeHtml = trees.map((tr) => {
      const shaking = performance.now() < tr.shakeUntil ? " is-shaking" : "";
      const chopTag = run.season === 3 && !isMystery && tr.hits > 0 ? `<em class="exp25d-chop-pip">${tr.hits}/3</em>` : "";
      return (
        `<button type="button" class="exp25d-entity forest25d-tree${shaking}" data-f-tree="${tr.id}" style="left:${tr.x}%;top:${tr.y}%">` +
          treeHtmlContent + chopTag +
        `</button>`
      );
    }).join("");

    const nodeIcon = run.season === 0 ? "🌱" : "🌼";
    const nodeHtml = nodes.filter((n) => !n.collected).map((n) =>
      `<button type="button" class="exp25d-entity exp25d-node" data-f-node="${n.id}" style="left:${n.x}%;top:${n.y}%">` +
        `<span class="exp25d-ring"></span><b>${nodeIcon}</b>` +
      `</button>`
    ).join("");

    const dropHtml = drops.filter((d) => !d.picked).map((d) =>
      `<button type="button" class="exp25d-entity exp25d-drop" data-f-drop="${d.id}" style="left:${d.x}%;top:${d.y}%">` +
        `<span class="exp25d-ring is-gold"></span><b>🍎</b>` +
      `</button>`
    ).join("");

    const swarmHtml = swarms.map((sw) =>
      `<div class="exp25d-entity forest25d-swarm" data-f-swarm="${sw.id}" style="left:${sw.x.toFixed(2)}%;top:${sw.y.toFixed(2)}%">🐝</div>`
    ).join("");

    entitiesEl.innerHTML = treeHtml + nodeHtml + dropHtml + swarmHtml;
  }

  function updateHudDom() {
    if (closed) return;
    const isPrep = run.phase === "prepare";
    const s = currentSeason();
    const seasonHud = wrap.querySelector("#forest-season-hud");
    const bagEl = wrap.querySelector("#forest-bag");
    const statusEl = wrap.querySelector("#forest-status");
    const iconsEl = wrap.querySelector("#forest-slot-icons");
    const gearBtn = wrap.querySelector("#forest-use-gear");
    const leaveBtn = wrap.querySelector("#forest-leave");

    if (seasonHud) {
      seasonHud.innerHTML = isPrep
        ? seasonStripMarkup(run.season, true)
        : seasonStripMarkup(run.season, false) + ' <small>' + t("下一季：{next}", { next: nextSeason().icon + " " + t(nextSeason().title) }) + "</small>";
    }
    if (bagEl) {
      bagEl.textContent = isPrep
        ? t("装备 {used}/5 · 季节未揭晓", { used: run.gear.length })
        : t("背包 {used}/5 · {item} ×{loot}", { used: run.gear.length + run.loot, item: t(s.item), loot: run.loot });
    }
    if (statusEl) {
      statusEl.textContent = isPrep
        ? t("选好预防装备再入林")
        : run.season === 3
          ? t("已砍木料 {loot}/{max} · 体温 {warmth}%", { loot: run.loot, max: slots(), warmth: Math.max(0, Math.ceil(run.warmth)) })
          : t("已收集 {item} {loot}/{max}", { item: t(s.item), loot: run.loot, max: slots() });
    }
    if (iconsEl) {
      const itemIcon = ["🌱", "🌼", "🍎", "🪵"][run.season];
      const items = run.gear.map((g) => (g === "blanket" ? "🧣" : "🧴")).concat(Array(run.loot).fill(itemIcon));
      iconsEl.innerHTML = Array.from({ length: 5 }, (_, idx) => "<span>" + (items[idx] || "·") + "</span>").join("");
    }
    if (gearBtn) {
      const canUseBlanket = run.season === 3 && run.gear.includes("blanket");
      const canUseSpray = run.season === 1 && run.gear.includes("spray");
      if (canUseBlanket) {
        gearBtn.hidden = false;
        gearBtn.disabled = blanketUses <= 0;
        gearBtn.textContent = "🧣 " + t("裹紧保暖 (×{n})", { n: blanketUses });
      } else if (canUseSpray) {
        gearBtn.hidden = false;
        gearBtn.disabled = sprayUses <= 0;
        gearBtn.textContent = "🧴 " + t("喷洒驱虫 (×{n})", { n: sprayUses });
      } else if (run.gear.length > 0 && !isPrep) {
        gearBtn.hidden = false;
        gearBtn.disabled = false;
        gearBtn.textContent = (run.gear.includes("blanket") ? "🧣 " : "🧴 ") + t("本季未生效");
      } else {
        gearBtn.hidden = true;
      }
    }
    if (leaveBtn) {
      const readyFast = isFloor1Intro && run.loot >= 2;
      leaveBtn.textContent = t(readyFast ? "⚡ 物资够了！立即撤离" : run.season === 3 ? "安全撤离" : returnLabel);
      leaveBtn.classList.toggle("is-ready-pulse", readyFast);
    }
    if (warmthFillEl) warmthFillEl.style.width = `${Math.max(0, Math.min(100, run.warmth ?? 100))}%`;
    wrap.dataset.warmth = String(Math.max(0, Math.round(run.warmth ?? 100)));
    wrap.dataset.loot = String(run.loot);
  }

  function complete(success, reasonKey, timeout = false) {
    if (closed) return;
    dispose();
    onResult({ success, reason: reasonKey, season: run.season, loot: success ? run.loot : 0, timeout });
  }

  function warnFullBag(x, y, hintKey = "背包已满，请点击返回带走收获！") {
    const now = performance.now();
    if (now < fullBagWarnUntil) return;
    fullBagWarnUntil = now + 2000;
    sfx("error");
    setHint(hintKey);
    addPopup(x, y, t("背包已满"), "#ffb499");
  }

  function interactNode(node, isAuto = false) {
    if (!node || node.collected || closed || run.frozen) return;
    if (run.loot >= slots()) {
      if (!isAuto) warnFullBag(node.x, node.y);
      return;
    }
    node.collected = true;
    run.loot++;
    sfx("assemble");
    addBurst(node.x, node.y, run.season === 0 ? "#78e08f" : "#ffe066", 12);
    addPopup(node.x, node.y, "+1 " + currentSeason().icon, "#d4ffbe");
    setHint(run.season === 0 ? "成功采集嫩树苗！可带回家园种植。" : "采到一朵漂亮花卉！小心躲避虫群。");
    renderEntitiesDom();
    if (nodes.every((n) => n.collected) && run.loot < slots()) {
      setTimeout(() => { if (!closed && run.phase === "active") { spawnGatherNodes(); renderEntitiesDom(); } }, 650);
    }
    persist();
    updateHudDom();
    if (isFloor1Intro && run.loot >= 2) window.TUTORIAL_SPOTLIGHT?.onForestLooted?.(true);
    else if (run.loot >= 1) window.TUTORIAL_SPOTLIGHT?.onForestLooted?.();
  }

  function pickDrop(drop, isAuto = false) {
    if (!drop || drop.picked || closed || run.frozen) return;
    if (run.loot >= slots()) {
      if (!isAuto) warnFullBag(drop.x, drop.y);
      return;
    }
    drop.picked = true;
    run.loot++;
    sfx("assemble");
    addBurst(drop.x, drop.y, "#ff7854", 10);
    addPopup(drop.x, drop.y, "+1 🍎", "#ffe4b5");
    setHint("拾取香甜果实！可带回家园丰富花园。");
    renderEntitiesDom();
    persist();
    updateHudDom();
    if (isFloor1Intro && run.loot >= 2) window.TUTORIAL_SPOTLIGHT?.onForestLooted?.(true);
    else if (run.loot >= 1) window.TUTORIAL_SPOTLIGHT?.onForestLooted?.();
  }

  function interactTree(tr, now) {
    if (!tr || closed || run.frozen) return;
    if (run.season === 0) {
      tr.shakeUntil = now + 320;
      sfx("error");
      setHint("春季护林不可砍伐大树！请采集旁边的发光嫩芽。");
      addPopup(tr.x, tr.y - 4, "🚫🌲", "#ffb499");
      renderEntitiesDom();
      return;
    }
    if (run.season === 2) {
      tr.shakeUntil = now + 360;
      sfx("click");
      addBurst(tr.x, tr.y, "#f5a642", 10);
      if (drops.filter((d) => !d.picked).length < 4) {
        const dx = Math.max(20, Math.min(80, tr.x + (Math.random() - 0.5) * 18));
        const dy = Math.max(28, Math.min(72, tr.y + 8 + (Math.random() - 0.5) * 6));
        drops.push({ id: Math.floor(Date.now() + Math.random() * 9999), x: dx, y: dy, picked: false });
      }
      setHint("树枝一晃！快去拾取掉落的金秋果实。");
      renderEntitiesDom();
      return;
    }
    if (run.season === 3) {
      if (run.loot >= slots()) {
        warnFullBag(tr.x, tr.y, "背包已满，请立刻点击「安全撤离」带回木料！");
        return;
      }
      tr.shakeUntil = now + 280;
      tr.hits++;
      sfx("dismantle");
      addBurst(tr.x, tr.y, "#e3b878", 10);
      if (tr.hits >= 3) {
        tr.hits = 0;
        run.loot++;
        sfx("assemble");
        addPopup(tr.x, tr.y - 4, "+1 🪵", "#ffe8a8");
        setHint(run.loot >= slots() ? "背包已满，快点击「安全撤离」！" : "砍下 1 份木料！注意头顶体温条，可随时安全撤离。");
      } else {
        setHint("挥斧砍伐中（{hits}/3）…", { hits: tr.hits });
      }
      renderEntitiesDom();
      persist();
      updateHudDom();
      if (isFloor1Intro && run.loot >= 2) window.TUTORIAL_SPOTLIGHT?.onForestLooted?.(true);
    else if (run.loot >= 1) window.TUTORIAL_SPOTLIGHT?.onForestLooted?.();
    }
  }

  function triggerActiveGear() {
    if (closed || run.frozen || run.phase !== "active") return;
    if (run.season === 3 && run.gear.includes("blanket")) {
      if (blanketUses <= 0) return;
      blanketUses--;
      run.warmth = Math.min(100, run.warmth + 35);
      sfx("assemble");
      addBurst(player.x, player.y, "#ffaa52", 16);
      addPopup(player.x, player.y, "🧣 +35%🌡️", "#ffe4a8");
      if (blanketUses <= 0) {
        run.gear = run.gear.filter((g) => g !== "blanket");
        scarfEl.hidden = true;
        setHint("裹紧保温毯回暖至 {warmth}%！围脖已用尽并移出背包，腾出 1 格装木料。", { warmth: Math.round(run.warmth) });
      } else {
        setHint("裹紧保温毯！体温迅速回升至 {warmth}%。", { warmth: Math.round(run.warmth) });
      }
      persist();
      updateHudDom();
      return;
    }
    if (run.season === 1 && run.gear.includes("spray")) {
      if (sprayUses <= 0) return;
      sprayUses--;
      sfx("assemble");
      addBurst(player.x, player.y, "#6ef0a6", 18);
      swarms.forEach((sw) => {
        const dx = sw.x - player.x;
        const dy = sw.y - player.y;
        const len = Math.hypot(dx, dy) || 1;
        sw.x = Math.max(18, Math.min(82, sw.x + (dx / len) * 20));
        sw.y = Math.max(24, Math.min(76, sw.y + (dy / len) * 20));
        sw.cooldownUntil = performance.now() + 3500;
      });
      addPopup(player.x, player.y, "🧴💨", "#a8ffcb");
      if (sprayUses <= 0) {
        run.gear = run.gear.filter((g) => g !== "spray");
        shieldEl.hidden = true;
        setHint("喷洒驱虫雾逼退虫群！喷雾已用尽并腾出 1 格背包。");
      } else {
        setHint("喷洒强效驱虫雾！周围虫群被全部逼退。");
      }
      persist();
      updateHudDom();
      return;
    }
    if (run.gear.length > 0) {
      sfx("click");
      addPopup(player.x, player.y, "😅", "#ffd59e");
      setHint("这件装备在本季派不上用场，下次赌运再选合适的道具吧！");
    }
  }

  function renderPrepareOverlay() {
    bottomHud.hidden = true;
    buildSceneEntities();
    updateHudDom();
    overlaySlot.innerHTML =
      '<div class="prep3d-backdrop">' +
        '<div class="prep3d-sheet">' +
          seasonStripMarkup(run.season, true) +
          "<h3>❓ " + t("神秘四季森林 · 战前备战") + "</h3>" +
          "<p>" + t("森林门后的真实季节在进入前完全保密！只能凭运气提前携带预防装备：带对了立大功，带错季节则白占 1 格背包。") + "</p>" +
          '<div class="prep3d-note">🎲 ' + t("春夏秋冬四季将在每次探索结束后自动轮转推进，入林后立即揭晓本季风景！") + "</div>" +
          '<p>' + t("副本背包共5格，每件携带物品和每份材料各占1格。保温毯与喷雾为本次借用，不消耗原有背包物品。") + "</p>" +
          '<div class="forest-gear">' +
            '<label><input type="checkbox" value="blanket" ' + (run.gear.includes("blanket") ? "checked" : "") + '> 🧣 ' + t("保温毯（若遇冬季：降温 -60% 且可主动使用回暖）") + "</label>" +
            '<label><input type="checkbox" value="spray" ' + (run.gear.includes("spray") ? "checked" : "") + '> 🧴 ' + t("防虫喷雾（若遇夏季：绿色护盾 + 可主动逼退虫群）") + "</label>" +
          "</div>" +
          '<p id="forest-slots"></p>' +
          '<div class="prep3d-actions">' +
            '<button id="forest-start" class="primary-button">🌲 ' + t("带上物品，揭晓季节并进入") + "</button>" +
            '<button id="forest-cancel" class="hud3d-ghost-btn">' + t("暂不探索") + "</button>" +
          "</div>" +
        "</div>" +
      "</div>";

    const updateGear = () => {
      run.gear = [...overlaySlot.querySelectorAll(".forest-gear input:checked")].map((i) => i.value);
      const slotsEl = overlaySlot.querySelector("#forest-slots");
      if (slotsEl) slotsEl.textContent = t("携带 {used}/5 格；剩余 {free} 格可装材料。", { used: run.gear.length, free: slots() });
      updateHudDom();
      persist();
    };
    overlaySlot.querySelectorAll(".forest-gear input").forEach((inp) => { inp.onchange = updateGear; });
    updateGear();

    overlaySlot.querySelector("#forest-cancel").onclick = () => { sfx("click"); dispose(); onEscape?.(); };
    overlaySlot.querySelector("#forest-start").onclick = () => {
      window.TUTORIAL_SPOTLIGHT?.dismiss?.();
      sfx("click");
      run.phase = "active";
      run.warmth = 100;
      run.frozen = false;
      persist();
      enterActivePlay();
    };
    window.TUTORIAL_SPOTLIGHT?.onForestPrep?.();
  }

  function enterActivePlay() {
    overlaySlot.innerHTML = "";
    bottomHud.hidden = false;
    buildSceneEntities();
    const s = currentSeason();
    addPopup(50, 40, s.icon + " " + t(s.title), "#ffe99e");
    setHint("本季揭晓为「{season}」！点击林地或方向键移动，靠近发光资源点采集。", { season: s.icon + " " + t(s.title) });
    updateHudDom();
    wrap.querySelector("#forest-use-gear").onclick = triggerActiveGear;
    wrap.querySelector("#forest-leave").onclick = () => {
      window.TUTORIAL_SPOTLIGHT?.advanceTo?.(2);
      window.TUTORIAL_SPOTLIGHT?.dismiss?.();
      sfx("click");
      complete(true, run.season === 3 ? "成功砍伐木料并安全撤离！" : "收获已妥善装进背包，安全返回浮岛！");
    };
    window.TUTORIAL_SPOTLIGHT?.onForestActive?.();
  }

  const onStageClick = (e) => {
    if (closed || run.phase !== "active" || run.frozen || performance.now() < player.stunUntil) return;
    window.TUTORIAL_SPOTLIGHT?.dismiss?.();
    const nodeBtn = e.target.closest?.("[data-f-node]");
    if (nodeBtn) {
      const n = nodes.find((x) => x.id === Number(nodeBtn.dataset.fNode));
      if (n && !n.collected) {
        if (Math.hypot(player.x - n.x, player.y - n.y) < 10) interactNode(n);
        else { player.tx = n.x; player.ty = n.y; player.targetNodeId = n.id; player.targetTreeId = null; player.targetDropId = null; }
      }
      return;
    }
    const dropBtn = e.target.closest?.("[data-f-drop]");
    if (dropBtn) {
      const d = drops.find((x) => String(x.id) === dropBtn.dataset.fDrop);
      if (d && !d.picked) {
        if (Math.hypot(player.x - d.x, player.y - d.y) < 10) pickDrop(d);
        else { player.tx = d.x; player.ty = d.y; player.targetDropId = d.id; player.targetNodeId = null; player.targetTreeId = null; }
      }
      return;
    }
    const treeBtn = e.target.closest?.("[data-f-tree]");
    if (treeBtn) {
      const tr = trees.find((x) => x.id === treeBtn.dataset.fTree);
      if (tr) {
        if (Math.hypot(player.x - tr.x, player.y - tr.y) < 14) interactTree(tr, performance.now());
        else { player.tx = tr.x; player.ty = Math.min(74, tr.y + 8); player.targetTreeId = tr.id; player.targetNodeId = null; player.targetDropId = null; }
      }
      return;
    }
    const r = stageEl.getBoundingClientRect();
    const px = Math.max(16, Math.min(84, ((e.clientX - r.left) / r.width) * 100));
    const py = Math.max(24, Math.min(76, ((e.clientY - r.top) / r.height) * 100));
    player.tx = px;
    player.ty = py;
    player.targetNodeId = null;
    player.targetTreeId = null;
    player.targetDropId = null;
  };
  stageEl.addEventListener("click", onStageClick);

  const onKeyDown = (e) => {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "KeyW", "KeyA", "KeyS", "KeyD"].includes(e.code)) keysDown.add(e.code);
  };
  const onKeyUp = (e) => { keysDown.delete(e.code); };
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  function resizeFx() {
    if (closed) return;
    const sw = Math.max(200, stageEl.clientWidth);
    const sh = Math.max(240, stageEl.clientHeight);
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

    if (run.phase === "active" && !run.frozen) {
      if (run.season === 3) {
        const drainPerSec = run.gear.includes("blanket") ? 1.9 : 4.6;
        run.warmth = Math.max(0, run.warmth - drainPerSec * dt);
        if (Math.random() < 0.14) updateHudDom();
        if (run.warmth <= 0) {
          run.frozen = true;
          iceEl.hidden = false;
          sfx("error");
          addPopup(player.x, player.y, "🥶", "#9be7ff");
          setHint("小修冻僵了，正在送回浮岛…");
          updateHudDom();
          freezeTimer = setTimeout(() => complete(false, "寒风刺骨，小修被冻僵强制送回浮岛！", true), 950);
        }
      }

      if (now >= player.stunUntil) {
        let kx = 0, ky = 0;
        if (keysDown.has("ArrowLeft") || keysDown.has("KeyA")) kx -= 1;
        if (keysDown.has("ArrowRight") || keysDown.has("KeyD")) kx += 1;
        if (keysDown.has("ArrowUp") || keysDown.has("KeyW")) ky -= 1;
        if (keysDown.has("ArrowDown") || keysDown.has("KeyS")) ky += 1;
        if (kx || ky) {
          const l = Math.hypot(kx, ky) || 1;
          player.tx = Math.max(16, Math.min(84, player.x + (kx / l) * 6));
          player.ty = Math.max(24, Math.min(76, player.y + (ky / l) * 6));
          player.targetNodeId = null; player.targetTreeId = null; player.targetDropId = null;
        }
        const dx = player.tx - player.x, dy = player.ty - player.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.8) {
          const step = Math.min(dist, 36 * dt);
          player.x += (dx / dist) * step;
          player.y += (dy / dist) * step;
          if (Math.abs(dx) > 0.2) player.facing = dx >= 0 ? 1 : -1;
        } else {
          if (player.targetNodeId !== null) {
            const n = nodes.find((q) => q.id === player.targetNodeId);
            player.targetNodeId = null;
            if (n && !n.collected) interactNode(n);
          } else if (player.targetDropId !== null) {
            const d = drops.find((q) => q.id === player.targetDropId);
            player.targetDropId = null;
            if (d && !d.picked) pickDrop(d);
          } else if (player.targetTreeId !== null) {
            const tr = trees.find((q) => q.id === player.targetTreeId);
            player.targetTreeId = null;
            if (tr) interactTree(tr, now);
          }
        }
        if (run.loot < slots()) {
          for (const n of nodes) if (!n.collected && Math.hypot(player.x - n.x, player.y - n.y) < 7.5) interactNode(n, true);
          for (const d of drops) if (!d.picked && Math.hypot(player.x - d.x, player.y - d.y) < 7.5) pickDrop(d, true);
        }
      }

      const hasSpray = run.gear.includes("spray");
      swarms.forEach((sw, idx) => {
        const dx = player.x - sw.x, dy = player.y - sw.y;
        const d = Math.hypot(dx, dy) || 1;
        const chaseSpd = hasSpray ? 5.5 : 10.5;
        sw.x += (dx / d) * chaseSpd * dt + sw.vx * dt * 0.4;
        sw.y += (dy / d) * chaseSpd * dt + sw.vy * dt * 0.4;
        if (sw.x < 18 || sw.x > 82) sw.vx *= -1;
        if (sw.y < 24 || sw.y > 74) sw.vy *= -1;
        const el = entitiesEl.querySelector(`[data-f-swarm="${idx}"]`);
        if (el) { el.style.left = `${sw.x.toFixed(2)}%`; el.style.top = `${sw.y.toFixed(2)}%`; }
        if (d < 8 && now > sw.cooldownUntil) {
          sw.cooldownUntil = now + 2600;
          if (hasSpray) {
            sfx("click");
            addPopup(player.x, player.y, "🛡️", "#a8ffba");
            setHint("防虫绿色护盾弹开了虫群！");
            sw.vx = (-dx / d) * 18;
            sw.vy = (-dy / d) * 18;
          } else {
            player.stunUntil = now + 900;
            sfx("error");
            addBurst(player.x, player.y, "#ffe066", 10);
            if (run.loot > 0) {
              run.loot--;
              addPopup(player.x, player.y, "🐝 -1 🌼", "#ffb499");
              setHint("被夏季虫群惊扰跌落了 1 朵花！若带防虫喷雾可免疫。");
              persist();
              updateHudDom();
            } else {
              addPopup(player.x, player.y, "🐝", "#ffb499");
              setHint("小心！虫群在嗡嗡追击，快躲开！");
            }
          }
        }
      });
    }

    playerEl.style.left = `${player.x.toFixed(2)}%`;
    playerEl.style.top = `${player.y.toFixed(2)}%`;
    playerEl.style.setProperty("--facing", String(player.facing));

    const sw = Math.max(1, stageEl.clientWidth), sh = Math.max(1, stageEl.clientHeight);
    fCtx.clearRect(0, 0, sw, sh);
    const moteCols = ["#ffb5d6", "#fff294", "#f97316", "#ffffff"];
    const mCol = run.phase === "prepare" ? "#e2f1ff" : moteCols[run.season] || "#fff";
    const sec = now * 0.001;
    weatherMotes.forEach((m) => {
      m.y += (run.season === 1 ? -m.sp : m.sp) * dt * 0.55;
      if (m.y > 100) m.y = 0;
      if (m.y < 0) m.y = 100;
      const mx = ((m.x + Math.sin(sec * 1.4 + m.ph) * 2.5) / 100) * sw;
      const my = (m.y / 100) * sh;
      fCtx.fillStyle = mCol;
      fCtx.globalAlpha = 0.65;
      fCtx.beginPath();
      fCtx.arc(mx, my, m.r, 0, Math.PI * 2);
      fCtx.fill();
    });
    fCtx.globalAlpha = 1;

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

  wrap._forestApi = {
    getTargetPoints() {
      const list = [];
      entitiesEl.querySelectorAll("[data-f-tree]").forEach((el) => {
        const r = el.getBoundingClientRect();
        list.push({ kind: "tree", id: el.dataset.fTree, x: r.left + r.width / 2, y: r.top + r.height / 2 });
      });
      entitiesEl.querySelectorAll("[data-f-node]").forEach((el) => {
        const r = el.getBoundingClientRect();
        list.push({ kind: "node", id: el.dataset.fNode, x: r.left + r.width / 2, y: r.top + r.height / 2 });
      });
      return list;
    }
  };

  function dispose() {
    if (closed) return;
    closed = true;
    window.TUTORIAL_SPOTLIGHT?.dismiss?.();
    cancelAnimationFrame(rafId);
    clearTimeout(freezeTimer);
    ro.disconnect();
    stageEl.removeEventListener("click", onStageClick);
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.ISLAND_MAP?.setPaused?.(false);
  }

  if (run.phase === "active") enterActivePlay();
  else renderPrepareOverlay();
  rafId = requestAnimationFrame(animate);

  return {
    dispose,
    refreshLang() {
      if (run.phase === "prepare") renderPrepareOverlay();
      else { updateHudDom(); setHint(hintState?.key, hintState?.params); }
    }
  };
}

window.FOREST_EXPLORATION = { seasons, mount };
