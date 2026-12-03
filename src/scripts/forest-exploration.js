/**
 * Fullscreen HD Miniature-Diorama Four-Season Forest exploration scene.
 * Prepare phase hides the upcoming season as a mystery risk/reward gamble;
 * equipped Blanket & Bug Spray provide both passive perks and active in-forest skills.
 */
const t = (...args) => (window.t ? window.t(...args) : args[0]);
const sfx = (name) => window.AUDIO_MANAGER?.play(name);

const SEASON_ART = [
  "assets/diorama/forest-spring.webp",
  "assets/diorama/forest-summer.webp",
  "assets/diorama/forest-autumn.webp",
  "assets/diorama/forest-winter.webp"
];

const seasons = [
  {
    id: 0,
    icon: "🌸",
    short: "春",
    title: "春季",
    background: "spring",
    item: "树苗",
    intro: "春季不可砍树，但可以采集嫩树苗，带回浮岛家园种植！"
  },
  {
    id: 1,
    icon: "☀️",
    short: "夏",
    title: "夏季",
    background: "summer",
    item: "花卉",
    intro: "夏季可采集花卉，但会有虫群巡逻追击；防虫喷雾可展开绿色防护罩。"
  },
  {
    id: 2,
    icon: "🍁",
    short: "秋",
    title: "秋季",
    background: "autumn",
    item: "果实",
    intro: "秋季靠近金色果树摇一摇，果实会从枝头跌落林地，跑过去拾取吧！"
  },
  {
    id: 3,
    icon: "❄️",
    short: "冬",
    title: "冬季",
    background: "winter",
    item: "木料",
    intro: "冬季可挥斧砍伐白雪松树获取木料；小修头顶会实时消耗体温，归零会冻成冰块！"
  }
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

function mount({ container, run, save, onResult, onEscape }) {
  let closed = false;
  let rafId = 0;
  let resizeObserver = null;
  let hintState = null;

  const slots = () => 5 - run.gear.length;
  const persist = () => save?.();
  const currentSeason = () => seasons[((run.season % 4) + 4) % 4];
  const nextSeason = () => seasons[(run.season + 1) % 4];

  let blanketUses = 2;
  let sprayUses = 2;

  window.ISLAND_MAP?.setPaused?.(true);

  container.innerHTML =
    '<div class="scene3d-shell forest-3d-wrap" style="background:#0f1928" data-season="' + (run.phase === "prepare" ? "mystery" : run.season) + '" data-warmth="' + Math.round(run.warmth ?? 100) + '" data-loot="' + (run.loot || 0) + '">' +
      '<img id="forest-bg-art" class="diorama-bg-art" alt="" draggable="false">' +
      '<canvas class="forest-3d-canvas" style="position:relative;z-index:2;width:100%;height:100%;display:block;touch-action:none"></canvas>' +
      '<div class="hud3d-top">' +
        '<div class="hud3d-pill" id="forest-season-hud"></div>' +
        '<div class="hud3d-pill"><b id="forest-bag"></b> · <small id="forest-status"></small></div>' +
      "</div>" +
      '<div class="hud3d-bottom" id="forest-bottom-hud" hidden>' +
        '<div class="hud3d-hint-chip" id="forest-hint"></div>' +
        '<div class="hud3d-bar">' +
          '<div id="forest-slot-icons" class="forest-slot-icons" aria-label="' + t("副本背包") + '"></div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
            '<button id="forest-use-gear" class="hud3d-ghost-btn" hidden></button>' +
            '<button id="forest-leave" class="primary-button"></button>' +
          "</div>" +
        "</div>" +
      "</div>" +
      '<div id="forest-overlay-slot"></div>' +
    "</div>";

  const wrap = container.querySelector(".forest-3d-wrap");
  const bgArt = container.querySelector("#forest-bg-art");
  const canvasEl = container.querySelector("canvas.forest-3d-canvas");
  const ctx = canvasEl.getContext("2d");
  const overlaySlot = container.querySelector("#forest-overlay-slot");
  const bottomHud = container.querySelector("#forest-bottom-hud");

  let viewW = 800;
  let viewH = 600;
  let dpr = 1;

  // Map glade logical space x:[-6..6], z:[-4.5..4.5] to canvas CSS pixels cleanly inside HUD margins
  function worldToScreen(wx, wz) {
    const padX = Math.max(46, viewW * 0.09);
    const topY = Math.max(92, viewH * 0.16);
    const botY = Math.max(115, viewH * 0.22);
    const sx = padX + ((wx + 6) / 12) * Math.max(10, viewW - padX * 2);
    const sy = topY + ((wz + 4.5) / 9) * Math.max(10, viewH - topY - botY);
    return { x: sx, y: sy };
  }

  function screenToWorld(clientX, clientY) {
    const rect = canvasEl.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const padX = Math.max(46, viewW * 0.09);
    const topY = Math.max(92, viewH * 0.16);
    const botY = Math.max(115, viewH * 0.22);
    const wx = ((px - padX) / Math.max(10, viewW - padX * 2)) * 12 - 6;
    const wz = ((py - topY) / Math.max(10, viewH - topY - botY)) * 9 - 4.5;
    return {
      wx: Math.max(-5.6, Math.min(5.6, wx)),
      wz: Math.max(-4.2, Math.min(4.2, wz)),
      px,
      py
    };
  }

  function resize() {
    if (closed) return;
    viewW = Math.max(1, wrap.clientWidth);
    viewH = Math.max(1, wrap.clientHeight);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvasEl.width = Math.round(viewW * dpr);
    canvasEl.height = Math.round(viewH * dpr);
  }
  resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(wrap);
  resize();

  const bigTreeDefs = [
    { id: "t1", x: -4.1, z: -2.5 },
    { id: "t2", x: 0.0, z: -3.2 },
    { id: "t3", x: 4.1, z: -2.4 },
    { id: "t4", x: -3.4, z: 1.5 },
    { id: "t5", x: 3.4, z: 1.5 }
  ];

  let bigTrees = [];
  let nodes = [];
  let drops = [];
  let swarms = [];
  let freezeTimer = 0;
  const popups = [];
  const particles = [];
  const motes = Array.from({ length: 42 }, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    r: 2 + (i % 3) * 1.4,
    phase: i * 0.6
  }));

  const keysDown = new Set();
  const player = {
    x: 0,
    z: 2.3,
    tx: 0,
    tz: 2.3,
    action: null,
    actionUntil: 0,
    stunUntil: 0,
    targetNodeId: null,
    targetTreeId: null
  };

  function addPopup(wx, wz, text, color = "#fff9d6") {
    popups.push({ wx, wz, text, color, life: 1.05 });
  }

  function emitBurst(wx, wz, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 0.03 + Math.random() * 0.06;
      particles.push({ wx, wz, vx: Math.cos(a) * spd, vz: Math.sin(a) * spd, vy: 0.08 + Math.random() * 0.05, oy: 0, color, life: 1.0 });
    }
  }

  function spawnGatherNodes() {
    if (run.season !== 0 && run.season !== 1) {
      nodes = [];
      return;
    }
    const coords = [[-2.6, -0.5], [2.6, -0.4], [-1.9, 2.3], [1.9, 2.1], [0, -1.3]];
    nodes = coords.map(([nx, nz], idx) => ({
      id: idx,
      x: nx,
      z: nz,
      collected: false,
      hue: run.season === 0 ? "#7ee89c" : (idx % 2 ? "#ffd466" : "#ff94b2")
    }));
  }

  function buildMysteryEntrance() {
    bgArt.src = SEASON_ART[0];
    bgArt.style.filter = "brightness(0.65) saturate(0.85)";
    wrap.dataset.season = "mystery";
    bigTrees = [];
    nodes = [];
    drops = [];
    swarms = [];
  }

  function buildSeasonScene() {
    bgArt.src = SEASON_ART[((run.season % 4) + 4) % 4];
    bgArt.style.filter = "brightness(0.95)";
    wrap.dataset.season = String(run.season);

    bigTrees = bigTreeDefs.map((def) => ({ ...def, hits: 0, shakeUntil: 0 }));
    drops = [];
    swarms = [];
    spawnGatherNodes();

    if (run.season === 1) {
      swarms = [
        { x: -3.5, z: -1.2, vx: 0.034, vz: 0.025, cooldownUntil: 0 },
        { x: 3.6, z: 1.2, vx: -0.034, vz: -0.025, cooldownUntil: 0 }
      ];
    }
  }

  function setHint(key, params) {
    hintState = key ? { key, params } : null;
    const hint = wrap.querySelector("#forest-hint");
    if (hint) hint.textContent = hintState ? t(hintState.key, hintState.params) : "";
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
    if (leaveBtn) leaveBtn.textContent = t(run.season === 3 ? "安全撤离" : "返回浮岛");
    wrap.dataset.season = isPrep ? "mystery" : String(run.season);
    wrap.dataset.warmth = String(Math.max(0, Math.round(run.warmth ?? 100)));
    wrap.dataset.loot = String(run.loot);
  }

  function triggerActiveGear() {
    if (closed || run.frozen || run.phase !== "active") return;
    if (run.season === 3 && run.gear.includes("blanket")) {
      if (blanketUses <= 0) {
        sfx("error");
        setHint("保温毯备用热袋已用完，注意头顶体温并适时撤离！");
        return;
      }
      blanketUses--;
      run.warmth = Math.min(100, run.warmth + 35);
      sfx("assemble");
      emitBurst(player.x, player.z, "#ffaa52", 16);
      addPopup(player.x, player.z, "🧣 +35%🌡️", "#ffe4a8");
      setHint("裹紧保温毯！体温迅速回升至 {warmth}%。", { warmth: Math.round(run.warmth) });
      persist();
      updateHudDom();
      return;
    }
    if (run.season === 1 && run.gear.includes("spray")) {
      if (sprayUses <= 0) {
        sfx("error");
        setHint("防虫喷雾罐已喷空！依靠绿色防护罩小心移动。");
        return;
      }
      sprayUses--;
      sfx("assemble");
      emitBurst(player.x, player.z, "#6ef0a6", 18);
      swarms.forEach((sw) => {
        const dx = sw.x - player.x;
        const dz = sw.z - player.z;
        const len = Math.hypot(dx, dz) || 1;
        sw.x = Math.max(-5.5, Math.min(5.5, sw.x + (dx / len) * 2.8));
        sw.z = Math.max(-4.2, Math.min(4.2, sw.z + (dz / len) * 2.8));
        sw.cooldownUntil = performance.now() + 3500;
      });
      addPopup(player.x, player.z, "🧴💨", "#a8ffcb");
      setHint("喷洒强效驱虫雾！周围虫群被全部逼退。");
      updateHudDom();
      return;
    }
    if (run.gear.length > 0) {
      sfx("click");
      addPopup(player.x, player.z, "😅", "#ffd59e");
      setHint("这件装备在本季派不上用场，下次赌运再选合适的道具吧！");
    }
  }

  function complete(success, reasonKey, timeout = false) {
    if (closed) return;
    dispose();
    onResult({ success, reason: reasonKey, season: run.season, loot: success ? run.loot : 0, timeout });
  }

  function renderPrepareOverlay() {
    bottomHud.hidden = true;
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
      if (slotsEl) {
        slotsEl.textContent = t("携带 {used}/5 格；剩余 {free} 格可装材料。", { used: run.gear.length, free: slots() });
      }
      updateHudDom();
      persist();
    };
    overlaySlot.querySelectorAll(".forest-gear input").forEach((inp) => { inp.onchange = updateGear; });
    updateGear();

    overlaySlot.querySelector("#forest-cancel").onclick = () => {
      sfx("click");
      dispose();
      onEscape?.();
    };
    overlaySlot.querySelector("#forest-start").onclick = () => {
      sfx("click");
      run.phase = "active";
      run.warmth = 100;
      run.frozen = false;
      persist();
      enterActivePlay();
    };
  }

  function enterActivePlay() {
    overlaySlot.innerHTML = "";
    bottomHud.hidden = false;
    buildSeasonScene();
    const s = currentSeason();
    addPopup(0, 1.4, s.icon + " " + t(s.title), "#ffe99e");
    setHint("本季揭晓为「{season}」！点击林地或方向键移动，靠近发光资源点采集。", { season: s.icon + " " + t(s.title) });
    updateHudDom();
    wrap.querySelector("#forest-use-gear").onclick = triggerActiveGear;
    wrap.querySelector("#forest-leave").onclick = () => {
      sfx("click");
      complete(true, run.season === 3 ? "成功砍伐木料并安全撤离！" : "收获已妥善装进背包，安全返回浮岛！");
    };
  }

  function interactNode(node) {
    if (node.collected || closed || run.frozen) return;
    if (run.loot >= slots()) {
      sfx("error");
      setHint("背包已满，请点击返回浮岛带走收获！");
      addPopup(node.x, node.z, t("背包已满"), "#ffb499");
      return;
    }
    node.collected = true;
    run.loot++;
    player.action = "dig";
    player.actionUntil = performance.now() + 260;
    sfx("assemble");
    emitBurst(node.x, node.z, run.season === 0 ? "#78e08f" : "#ffe066", 12);
    addPopup(node.x, node.z, "+1 " + currentSeason().icon, "#d4ffbe");
    setHint(run.season === 0 ? "成功采集嫩树苗！可带回家园种植。" : "采到一朵漂亮花卉！小心躲避虫群。");
    if (nodes.every((n) => n.collected) && run.loot < slots()) {
      setTimeout(() => { if (!closed && run.phase === "active") spawnGatherNodes(); }, 650);
    }
    persist();
    updateHudDom();
  }

  function interactTree(tree, now) {
    if (closed || run.frozen) return;
    if (run.season === 0) {
      tree.shakeUntil = now + 320;
      sfx("error");
      setHint("春季护林不可砍伐大树！请采集旁边的发光嫩芽。");
      addPopup(tree.x, tree.z, "🚫🌲", "#ffb499");
      return;
    }
    if (run.season === 2) {
      tree.shakeUntil = now + 360;
      player.action = "dig";
      player.actionUntil = now + 240;
      sfx("click");
      emitBurst(tree.x, tree.z, "#f5a642", 10);
      if (drops.filter((d) => !d.picked).length < 4) {
        const dx = Math.max(-5.2, Math.min(5.2, tree.x + (Math.random() - 0.5) * 2.2));
        const dz = Math.max(-3.8, Math.min(3.8, tree.z + 1.15 + (Math.random() - 0.5) * 0.8));
        drops.push({ id: Date.now() + Math.random(), x: dx, z: dz, picked: false, bounce: 1 });
      }
      setHint("树枝一晃！快去拾取掉落的金秋果实。");
      return;
    }
    if (run.season === 3) {
      if (run.loot >= slots()) {
        sfx("error");
        setHint("背包已满，请立刻点击「安全撤离」带回木料！");
        return;
      }
      tree.shakeUntil = now + 280;
      player.action = "chop";
      player.actionUntil = now + 260;
      tree.hits++;
      sfx("dismantle");
      emitBurst(tree.x, tree.z, "#e3b878", 10);
      if (tree.hits >= 3) {
        tree.hits = 0;
        run.loot++;
        sfx("assemble");
        addPopup(tree.x, tree.z, "+1 🪵", "#ffe8a8");
        setHint(run.loot >= slots() ? "背包已满，快点击「安全撤离」！" : "砍下 1 份木料！注意头顶体温条，可随时安全撤离。");
      } else {
        setHint("挥斧砍伐中（{hits}/3）…", { hits: tree.hits });
      }
      persist();
      updateHudDom();
    }
  }

  const onPointerDown = (e) => {
    if (closed || run.phase !== "active" || run.frozen) return;
    if (performance.now() < player.stunUntil) return;
    const { wx, wz, px, py } = screenToWorld(e.clientX, e.clientY);

    for (const node of nodes) {
      if (node.collected) continue;
      const p = worldToScreen(node.x, node.z);
      if (Math.hypot(px - p.x, py - p.y) < 34) {
        if (Math.hypot(player.x - node.x, player.z - node.z) < 1.25) interactNode(node);
        else { player.tx = node.x; player.tz = node.z; player.targetNodeId = node.id; player.targetTreeId = null; }
        return;
      }
    }
    for (const tr of bigTrees) {
      const p = worldToScreen(tr.x, tr.z);
      if (Math.hypot(px - p.x, py - p.y) < 42) {
        if (Math.hypot(player.x - tr.x, player.z - tr.z) < 1.6) interactTree(tr, performance.now());
        else {
          const ang = Math.atan2(player.z - tr.z, player.x - tr.x);
          player.tx = tr.x + Math.cos(ang) * 1.15;
          player.tz = tr.z + Math.sin(ang) * 1.15;
          player.targetTreeId = tr.id;
          player.targetNodeId = null;
        }
        return;
      }
    }
    player.tx = wx;
    player.tz = wz;
    player.targetNodeId = null;
    player.targetTreeId = null;
  };
  canvasEl.addEventListener("pointerdown", onPointerDown);

  const onKeyDown = (e) => {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "KeyW", "KeyA", "KeyS", "KeyD"].includes(e.code)) {
      keysDown.add(e.code);
    }
  };
  const onKeyUp = (e) => keysDown.delete(e.code);
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  let prevTime = performance.now();
  function animate(now) {
    if (closed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - prevTime) / 1000);
    prevTime = now;
    if (window.SDK_MANAGER?.isPaused?.()) return;
    const sec = now * 0.001;

    // Gameplay update in active mode
    let moving = false;
    if (run.phase === "active" && !run.frozen) {
      if (now >= player.stunUntil) {
        let vx = 0;
        let vz = 0;
        if (keysDown.has("ArrowLeft") || keysDown.has("KeyA")) vx -= 1;
        if (keysDown.has("ArrowRight") || keysDown.has("KeyD")) vx += 1;
        if (keysDown.has("ArrowUp") || keysDown.has("KeyW")) vz -= 1;
        if (keysDown.has("ArrowDown") || keysDown.has("KeyS")) vz += 1;

        if (vx || vz) {
          const len = Math.hypot(vx, vz) || 1;
          player.x = Math.max(-5.5, Math.min(5.5, player.x + (vx / len) * dt * 4.5));
          player.z = Math.max(-4.1, Math.min(4.1, player.z + (vz / len) * dt * 4.5));
          player.tx = player.x;
          player.tz = player.z;
          moving = true;
        } else {
          const dx = player.tx - player.x;
          const dz = player.tz - player.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.14) {
            const step = Math.min(dist, dt * 4.6);
            player.x += (dx / dist) * step;
            player.z += (dz / dist) * step;
            moving = true;
          } else {
            if (player.targetNodeId !== null) {
              const node = nodes.find((n) => n.id === player.targetNodeId);
              player.targetNodeId = null;
              if (node) interactNode(node);
            } else if (player.targetTreeId !== null) {
              const tr = bigTrees.find((item) => item.id === player.targetTreeId);
              player.targetTreeId = null;
              if (tr) interactTree(tr, now);
            }
          }
        }
      }

      // Collect bounced Autumn fruits
      for (const drop of drops) {
        if (drop.picked) continue;
        drop.bounce = Math.max(0, drop.bounce - dt * 2.5);
        if (Math.hypot(player.x - drop.x, player.z - drop.z) < 0.85) {
          if (run.loot >= slots()) {
            sfx("error");
            setHint("背包已满，无法拾取更多金秋果实！");
          } else {
            drop.picked = true;
            run.loot++;
            sfx("assemble");
            emitBurst(drop.x, drop.z, "#ff7854", 10);
            addPopup(drop.x, drop.z, "+1 🍎", "#ffdca8");
            setHint("拾取香甜果实！可继续摇果树或返回浮岛。");
            persist();
            updateHudDom();
          }
        }
      }

      // Summer bug swarm patrol
      for (const sw of swarms) {
        sw.x += sw.vx * dt * 48;
        sw.z += sw.vz * dt * 48;
        if (sw.x < -5.3 || sw.x > 5.3) sw.vx *= -1;
        if (sw.z < -4.0 || sw.z > 4.0) sw.vz *= -1;
        if (Math.hypot(player.x - sw.x, player.z - sw.z) < 0.88 && now > sw.cooldownUntil) {
          sw.cooldownUntil = now + 2200;
          if (run.gear.includes("spray")) {
            sfx("click");
            addPopup(player.x, player.z, "🧴✓", "#a8ffcb");
            setHint("防虫绿色护盾弹开了虫群！");
          } else {
            player.stunUntil = now + 1100;
            sfx("error");
            emitBurst(player.x, player.z, "#ffe066", 10);
            if (run.loot > 0) {
              run.loot--;
              addPopup(player.x, player.z, "-1 🌼", "#ffb499");
              setHint("被虫群撞晕，掉落了 1 份花卉！建议携带防虫喷雾。");
              updateHudDom();
            } else {
              addPopup(player.x, player.z, "😵🐝", "#ffb499");
              setHint("小心！虫群在嗡嗡追击，快躲开！");
            }
          }
        }
      }

      // Winter warmth countdown
      if (run.season === 3) {
        const rate = run.gear.includes("blanket") ? 1.5 : 3.8;
        run.warmth = Math.max(0, run.warmth - rate * dt);
        updateHudDom();
        if (run.warmth <= 0) {
          run.frozen = true;
          sfx("error");
          addPopup(player.x, player.z, "❄️🧊", "#ccefff");
          setHint("体温归零，小修冻成冰块滑出了冬季森林！");
          freezeTimer = setTimeout(() => {
            complete(false, "冬季失温被冻出森林，本次未带回材料。", true);
          }, 1050);
        }
      }
    }

    // Render crisp high-DPI canvas overlay
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, viewW, viewH);

    // Subtle seasonal drifting particles
    const pColor = ["#ffb8d9", "#ffe680", "#ff9e4a", "#f0f9ff"][((run.season % 4) + 4) % 4];
    ctx.fillStyle = pColor;
    for (const m of motes) {
      m.y += (run.season === 1 ? -0.15 : 0.36) * dt * 0.35;
      m.x += Math.sin(sec + m.phase) * dt * 0.025;
      if (m.y > 1.05) m.y = -0.05;
      if (m.y < -0.05) m.y = 1.05;
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.arc(m.x * viewW, m.y * viewH, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Interactive tree medallions in Autumn (fruit shake) & Winter (chop)
    for (const tr of bigTrees) {
      const p = worldToScreen(tr.x, tr.z);
      const wobble = tr.shakeUntil > now ? Math.sin(now * 0.05) * 6 : 0;
      const actionable = run.season === 2 || run.season === 3;
      const ringCol = run.season === 2 ? "#fbbf24" : run.season === 3 ? "#7dd3fc" : "rgba(255,255,255,0.28)";
      ctx.save();
      ctx.translate(p.x + wobble, p.y);
      ctx.strokeStyle = ringCol;
      ctx.lineWidth = actionable ? 2.5 : 1.5;
      ctx.fillStyle = "rgba(12, 22, 38, 0.72)";
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = "22px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(run.season === 2 ? "🍎🌳" : run.season === 0 ? "🌸" : "🌲", 0, 1);
      if (run.season === 3 && tr.hits > 0) {
        ctx.fillStyle = "#fde047";
        ctx.font = "800 11px sans-serif";
        ctx.fillText(`${tr.hits}/3`, 0, -28);
      }
      ctx.restore();
    }

    // Glowing gather nodes (Spring saplings, Summer flowers)
    for (const node of nodes) {
      if (node.collected) continue;
      const p = worldToScreen(node.x, node.z);
      const pulse = 1 + Math.sin(sec * 4 + node.id) * 0.14;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.strokeStyle = node.hue;
      ctx.lineWidth = 2.5;
      ctx.fillStyle = "rgba(10, 24, 34, 0.78)";
      ctx.beginPath();
      ctx.arc(0, 0, 18 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = "20px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(run.season === 0 ? "🌱" : "🌼", 0, 1);
      ctx.restore();
    }

    // Dropped Autumn apples
    for (const drop of drops) {
      if (drop.picked) continue;
      const p = worldToScreen(drop.x, drop.z);
      const hopY = Math.sin(drop.bounce * Math.PI) * 14;
      ctx.save();
      ctx.translate(p.x, p.y - hopY);
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 2;
      ctx.fillStyle = "rgba(38, 18, 10, 0.8)";
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = "18px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🍎", 0, 1);
      ctx.restore();
    }

    // Summer bug swarms
    for (const sw of swarms) {
      const p = worldToScreen(sw.x, sw.z);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.fillStyle = "rgba(239, 68, 68, 0.25)";
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = "18px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let b = 0; b < 3; b++) {
        ctx.fillText("🐝", Math.cos(sec * 5 + b * 2.1) * 11, Math.sin(sec * 6 + b * 2.1) * 8);
      }
      ctx.restore();
    }

    // Animated Tinker Explorer
    const tp = worldToScreen(player.x, player.z);
    const bob = moving ? Math.abs(Math.sin(sec * 12)) * 4 : Math.sin(sec * 2.5) * 1.5;
    ctx.save();
    ctx.translate(tp.x, tp.y - bob);
    if (run.season === 1 && run.gear.includes("spray") && run.phase === "active") {
      ctx.strokeStyle = "rgba(74, 222, 128, 0.85)";
      ctx.fillStyle = "rgba(74, 222, 128, 0.16)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    if (run.frozen) {
      ctx.fillStyle = "rgba(186, 230, 253, 0.72)";
      ctx.strokeStyle = "#7dd3fc";
      ctx.lineWidth = 3;
      ctx.fillRect(-20, -24, 40, 44);
      ctx.strokeRect(-20, -24, 40, 44);
    }
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath();
    ctx.ellipse(0, 18 + bob, 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = "28px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(run.season === 3 ? "🪓🧑‍🔧" : "🧑‍🔧", 0, 0);
    if (run.season === 3 && run.gear.includes("blanket")) {
      ctx.font = "14px sans-serif";
      ctx.fillText("🧣", 14, 6);
    }
    // Clean overhead warmth bar in Winter (no "3D" word!)
    if (run.season === 3 && run.phase === "active") {
      const wVal = Math.max(0, Math.min(100, Math.round(run.warmth)));
      ctx.fillStyle = "rgba(13, 24, 40, 0.88)";
      ctx.beginPath();
      ctx.roundRect(-42, -40, 84, 16, 8);
      ctx.fill();
      ctx.fillStyle = wVal < 30 ? "#ef4444" : "#38bdf8";
      ctx.beginPath();
      ctx.roundRect(-39, -37, Math.max(4, (78 * wVal) / 100), 10, 5);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = "700 9px sans-serif";
      ctx.fillText(`🌡️ ${t("体温")} ${wVal}%`, 0, -31);
    }
    ctx.restore();

    // Burst sparks & popups
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.wx += pt.vx;
      pt.wz += pt.vz;
      pt.oy += pt.vy * 140 * dt;
      pt.vy -= 0.12 * dt * 20;
      pt.life -= dt * 1.8;
      const sp = worldToScreen(pt.wx, pt.wz);
      ctx.globalAlpha = Math.max(0, pt.life);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y - pt.oy, 4, 0, Math.PI * 2);
      ctx.fill();
      if (pt.life <= 0) particles.splice(i, 1);
    }
    ctx.globalAlpha = 1;

    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.life -= dt;
      const sp = worldToScreen(pop.wx, pop.wz);
      ctx.save();
      ctx.globalAlpha = Math.max(0, pop.life);
      ctx.font = "800 13px sans-serif";
      const tw = ctx.measureText(pop.text).width + 18;
      const yOff = (1.05 - pop.life) * 34;
      ctx.fillStyle = "rgba(11, 22, 38, 0.85)";
      ctx.strokeStyle = pop.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(sp.x - tw / 2, sp.y - 34 - yOff, tw, 24, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pop.color;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(pop.text, sp.x, sp.y - 22 - yOff);
      ctx.restore();
      if (pop.life <= 0) popups.splice(i, 1);
    }

    ctx.restore();
  }

  wrap._forestApi = {
    getTargetPoints() {
      const rect = canvasEl.getBoundingClientRect();
      return [
        ...bigTrees.map((tr) => {
          const p = worldToScreen(tr.x, tr.z);
          return { kind: "tree", id: tr.id, x: rect.left + p.x, y: rect.top + p.y };
        }),
        ...nodes.filter((n) => !n.collected).map((n) => {
          const p = worldToScreen(n.x, n.z);
          return { kind: "node", id: String(n.id), x: rect.left + p.x, y: rect.top + p.y };
        })
      ];
    }
  };

  function dispose() {
    if (closed) return;
    closed = true;
    clearTimeout(freezeTimer);
    if (rafId) cancelAnimationFrame(rafId);
    resizeObserver?.disconnect();
    canvasEl?.removeEventListener("pointerdown", onPointerDown);
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.ISLAND_MAP?.setPaused?.(false);
  }

  if (run.phase === "active") enterActivePlay();
  else {
    buildMysteryEntrance();
    renderPrepareOverlay();
  }

  rafId = requestAnimationFrame(animate);

  return {
    dispose,
    refreshLang() {
      if (run.phase === "prepare") renderPrepareOverlay();
      else {
        updateHudDom();
        setHint(hintState?.key, hintState?.params);
      }
    }
  };
}

window.FOREST_EXPLORATION = { seasons, mount };
