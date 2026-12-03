/**
 * Fullscreen HD Miniature-Diorama Coastal Tide Hunt.
 * Features assets/diorama/coast-beach.webp with an animated rising turquoise tide wave,
 * sand mounds, starfish, grumpy smoking alarm clock, eco-freeze lock bubbles, and 5 ocean trash items.
 */
const t = (...args) => (window.t ? window.t(...args) : args[0]);
const sfx = (name) => window.AUDIO_MANAGER?.play(name);

function mount({ container, partsPool = [], onResult, startPaused = false }) {
  const DURATION_MS = 38000;
  let closed = false;
  let rafId = 0;
  let resizeObserver = null;

  let active = !startPaused;
  let ecoActive = false;
  let ecoCompleted = false;
  let trashItems = [];
  const tempFX = [];
  const popups = [];

  let wires = 0;
  let gears = 0;
  let bonusStars = 0;
  let ecoStars = 0;
  let rollBonus = 0;
  const foundParts = [];
  let dugCount = 0;
  let elapsedTideMs = 0;

  let statusState = { key: "退潮露出 11 处可疑凸起，涨潮淹没前点击下方撤离即可带走全部战利品。" };
  let bannerState = { key: "点击沙滩任意位置跑过去挖掘半埋宝物！" };
  const keysDown = new Set();

  window.ISLAND_MAP?.setPaused?.(true);

  container.innerHTML =
    '<div class="scene3d-shell coast-3d-wrap" style="background:#0a1829" data-eco="0" data-dug="0">' +
      '<img src="assets/diorama/coast-beach.webp" class="diorama-bg-art" alt="" draggable="false">' +
      '<canvas class="coast-3d-canvas" style="position:relative;z-index:2;width:100%;height:100%;display:block;touch-action:none"></canvas>' +
      '<div class="hud3d-top">' +
        '<div class="hud3d-pill" style="flex-direction:column;align-items:flex-start;gap:5px">' +
          '<b id="coast-timer"></b>' +
          '<div class="tide-meter"><i id="coast-tide-fill" style="width:0%"></i></div>' +
        "</div>" +
        '<div class="hud3d-pill"><b id="coast-loot-chip"></b></div>' +
      "</div>" +
      '<div class="hud3d-bottom" id="coast-bottom-hud" hidden>' +
        '<div class="hud3d-hint-chip" id="coast-banner-title"></div>' +
        '<div class="hud3d-bar">' +
          '<span id="coast-status" style="font-size:11px;color:#dbeafe;flex:1;min-width:160px"></span>' +
          '<button id="coast-evac" class="primary-button"></button>' +
        "</div>" +
      "</div>" +
      '<div id="coast-overlay-slot"></div>' +
    "</div>";

  const wrap = container.querySelector(".coast-3d-wrap");
  const canvasEl = container.querySelector("canvas.coast-3d-canvas");
  const ctx = canvasEl.getContext("2d");
  const overlaySlot = container.querySelector("#coast-overlay-slot");
  const bottomHud = container.querySelector("#coast-bottom-hud");

  let viewW = 800;
  let viewH = 600;
  let dpr = 1;

  function worldToScreen(wx, wz) {
    const padX = Math.max(40, viewW * 0.08);
    const topY = Math.max(100, viewH * 0.22);
    const botY = Math.max(125, viewH * 0.28);
    const sx = padX + ((wx + 6) / 12) * Math.max(10, viewW - padX * 2);
    const sy = topY + ((wz + 4) / 7.5) * Math.max(10, viewH - topY - botY);
    return { x: sx, y: sy };
  }

  function screenToWorld(clientX, clientY) {
    const rect = canvasEl.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const padX = Math.max(40, viewW * 0.08);
    const topY = Math.max(100, viewH * 0.22);
    const botY = Math.max(125, viewH * 0.28);
    const wx = ((px - padX) / Math.max(10, viewW - padX * 2)) * 12 - 6;
    const wz = ((py - topY) / Math.max(10, viewH - topY - botY)) * 7.5 - 4;
    return {
      wx: Math.max(-5.6, Math.min(5.6, wx)),
      wz: Math.max(-3.6, Math.min(3.3, wz)),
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

  const anchorSpecs = [
    { kind: "starfish", x: -4.2, z: -2.0, icon: "⭐", ring: "#f8b43c" },
    { kind: "shell", x: -1.8, z: -2.6, icon: "🐚", ring: "#ffb7b2" },
    { kind: "bottle", x: 1.5, z: -2.3, icon: "🍾", ring: "#89d6b3" },
    { kind: "octopus", x: 4.1, z: -1.8, icon: "🐙", ring: "#f26b6b" },
    { kind: "plastic", x: -3.2, z: -0.2, icon: "🛍️", ring: "#4ee08a" },
    { kind: "wirebox", x: 0.2, z: -0.5, icon: "📦", ring: "#66d2ff" },
    { kind: "crab", x: 3.1, z: 0.1, icon: "🦀", ring: "#ff7a59" },
    { kind: "boot", x: -4.5, z: 1.6, icon: "🥾", ring: "#f7cd52" },
    { kind: "scroll", x: -1.3, z: 1.5, icon: "📜", ring: "#d4b082" },
    { kind: "ring", x: 1.8, z: 1.4, icon: "⚙️", ring: "#d99d57" },
    { kind: "clam", x: 4.3, z: 1.5, icon: "🟣", ring: "#c084fc" }
  ];
  const anchors = anchorSpecs.map((a, idx) => ({ ...a, id: idx, dug: false }));

  const player = {
    x: 0,
    z: 2.3,
    tx: 0,
    tz: 2.3,
    digUntil: 0,
    stunUntil: 0,
    targetAnchorId: null,
    targetTrashId: null
  };

  function addPopup(wx, wz, text, color = "#fff9d6") {
    popups.push({ wx, wz, text, color, life: 1.05 });
  }

  function emitSand(wx, wz, color = "#ebd08a", count = 10) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 0.03 + Math.random() * 0.06;
      tempFX.push({ kind: "particle", wx, wz, vx: Math.cos(a) * spd, vz: Math.sin(a) * spd, vy: 0.08 + Math.random() * 0.05, oy: 0, color, life: 1.0 });
    }
  }

  function spawnOceanTrash() {
    const coords = [
      { type: "can", x: -4.1, z: -0.5, icon: "🥫" },
      { type: "net", x: -1.7, z: 1.2, icon: "🕸️" },
      { type: "cup", x: 1.3, z: -0.4, icon: "🥤" },
      { type: "tire", x: 3.4, z: 1.6, icon: "🛞" },
      { type: "foam", x: 4.4, z: -0.2, icon: "📦" }
    ];
    trashItems = coords.map((item, idx) => ({ ...item, id: idx, picked: false }));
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
        const left = trashItems.filter((item) => !item.picked).length;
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

  function pickPart() {
    return partsPool.length ? partsPool[Math.floor(Math.random() * partsPool.length)] : null;
  }

  function digAnchor(anchor) {
    if (anchor.dug || closed) return;
    if (ecoActive) {
      sfx("error");
      bannerState = { key: "♻️ 环保清扫期间：其他宝物已冻结！" };
      statusState = { key: "请专心先捡完沙滩上剩余的海洋垃圾，才能继续挖掘宝藏。" };
      addPopup(anchor.x, anchor.z, "🔒♻️", "#ffb499");
      refreshDomHud();
      return;
    }
    anchor.dug = true;
    dugCount++;
    player.digUntil = performance.now() + 320;
    emitSand(anchor.x, anchor.z, "#ebd08a", 12);

    switch (anchor.kind) {
      case "starfish": {
        bonusStars += 2; sfx("assemble");
        bannerState = { key: "⭐ 翻出闪亮海星！" };
        statusState = { key: "拾取沙地海星，收获 +2 星币。" };
        addPopup(anchor.x, anchor.z, "+2 ★", "#ffe98c");
        break;
      }
      case "shell": {
        bonusStars += 3; sfx("victory");
        bannerState = { key: "🐚 打开大贝壳，发现珍珠！" };
        statusState = { key: "洁白珍珠闪闪发光，收获 +3 星币。" };
        addPopup(anchor.x, anchor.z, "+3 ★ ⚪", "#fff3e6");
        break;
      }
      case "bottle": {
        sfx("click");
        bannerState = { key: "🍾 挖到一个空酒瓶…" };
        statusState = { key: "里面只有半口咸海水和昨天沙蟹的吐槽：今天也没中奖。" };
        addPopup(anchor.x, anchor.z, "🍾💨", "#cfe8f2");
        break;
      }
      case "octopus": {
        wires += 1; gears += 1; sfx("error");
        tempFX.push({ kind: "angryClock", wx: anchor.x, wz: anchor.z, life: 3.4, oy: 0 });
        bannerState = { key: "🐙 拔起章鱼触手——竟然拽出个冒烟暴躁闹钟！" };
        statusState = { key: "它生气地噗噗冒烟丢下导线 ×1、齿轮 ×1 后跑去工坊串门了！" };
        addPopup(anchor.x, anchor.z, "⏰💢", "#ff9e85");
        break;
      }
      case "plastic": {
        ecoActive = true;
        sfx("dismantle");
        spawnOceanTrash();
        bannerState = { key: "🛍️ 触发海洋环保清扫任务（已暂停涨潮）！" };
        statusState = { key: "小修换上垃圾夹！捡完沙滩上 5 件海洋垃圾才可撤离。" };
        addPopup(anchor.x, anchor.z, "♻️ 0/5", "#9cffc8");
        break;
      }
      case "wirebox": {
        wires += 2; sfx("assemble");
        bannerState = { key: "📦 挖出漂流防潮木箱！" };
        statusState = { key: "箱子里捆着干爽的铜导线 ×2。" };
        addPopup(anchor.x, anchor.z, "+2 ⚡", "#c2f0ff");
        break;
      }
      case "crab": {
        wires += 1;
        const part = pickPart();
        if (part && !foundParts.some((p) => p.id === part.id)) foundParts.push(part);
        player.stunUntil = performance.now() + 500;
        sfx("error");
        tempFX.push({ kind: "crab", wx: anchor.x, wz: anchor.z, vx: anchor.x > 0 ? 0.05 : -0.05, vz: -0.03, life: 1.8 });
        bannerState = { key: "🦀 横行小螃蟹冲了出来！" };
        statusState = part
          ? { key: "被吓了一跳！螃蟹留下一截导线与「{part}」。", params: { part: t(part.name) } }
          : { key: "被螃蟹钳子吓了一跳，捡到导线 ×1！" };
        addPopup(anchor.x, anchor.z, "🦀!", "#ffb099");
        break;
      }
      case "boot": {
        gears += 1; sfx("assemble");
        bannerState = { key: "🥾 捞到一只亮黄雨靴！" };
        statusState = { key: "倒出一只生锈却还挺顺滑的齿轮 ×1。" };
        addPopup(anchor.x, anchor.z, "+1 ⚙️", "#ffe599");
        break;
      }
      case "scroll": {
        rollBonus += 1; bonusStars += 1; sfx("victory");
        bannerState = { key: "📜 破译海盗漂流瓶！" };
        statusState = { key: "瓶内藏有顺风密语：+1 星币，下次掷骰点数 +1！" };
        addPopup(anchor.x, anchor.z, "+1 ★ 🎲+1", "#ffe6a8");
        break;
      }
      case "ring": {
        gears += 2; sfx("assemble");
        bannerState = { key: "⚙️ 发现沉船黄铜齿环！" };
        statusState = { key: "拆下完好的飞船齿轮 ×2。" };
        addPopup(anchor.x, anchor.z, "+2 ⚙️", "#ffd29e");
        break;
      }
      case "clam": {
        wires += 1; bonusStars += 1; sfx("click");
        bannerState = { key: "🌊 紫色蛤蜊猛打了个喷嚏！" };
        statusState = { key: "喷出一根亮晶晶的导线和 1 枚星币！" };
        addPopup(anchor.x, anchor.z, "+1 ⚡ +1 ★", "#c9f5ff");
        break;
      }
    }
    refreshDomHud();
  }

  function pickTrash(item) {
    if (item.picked || closed) return;
    item.picked = true;
    player.digUntil = performance.now() + 260;
    sfx("click");
    emitSand(item.x, item.z, "#7de8a6", 10);
    const done = trashItems.filter((it) => it.picked).length;
    addPopup(item.x, item.z, `♻️ ${done}/5`, "#a8ffcb");
    if (done >= trashItems.length) {
      ecoActive = false;
      ecoCompleted = true;
      ecoStars += 5;
      sfx("victory");
      bannerState = { key: "🏆 解锁成就「海洋卫士」！" };
      statusState = { key: "沙滩 5 件垃圾全部清理完毕！获赠 +5 星币，涨潮重新计时且可随时撤离。" };
      addPopup(player.x, player.z, "+5 ★ 🏆", "#ffe880");
    } else {
      bannerState = { key: "♻️ 已夹起海洋垃圾（{done}/5）", params: { done } };
      statusState = { key: "继续点击其余发光绿色圆环完成环保清扫！" };
    }
    refreshDomHud();
  }

  function finishHunt(success, reasonKey, reasonParams = undefined) {
    if (closed) return;
    dispose();
    onResult({
      success,
      wires,
      gears,
      stars: bonusStars + ecoStars,
      rollBonus,
      ecoCompleted,
      parts: foundParts,
      reasonKey,
      reasonParams
    });
  }

  const onPointerDown = (e) => {
    if (closed || !active || performance.now() < player.stunUntil) return;
    const { wx, wz, px, py } = screenToWorld(e.clientX, e.clientY);

    for (const it of trashItems) {
      if (it.picked) continue;
      const p = worldToScreen(it.x, it.z);
      if (Math.hypot(px - p.x, py - p.y) < 34) {
        if (Math.hypot(player.x - it.x, player.z - it.z) < 1.1) pickTrash(it);
        else { player.tx = it.x; player.tz = it.z; player.targetTrashId = it.id; player.targetAnchorId = null; }
        return;
      }
    }
    for (const anc of anchors) {
      if (anc.dug) continue;
      const p = worldToScreen(anc.x, anc.z);
      if (Math.hypot(px - p.x, py - p.y) < 34) {
        if (ecoActive) { digAnchor(anc); return; }
        if (Math.hypot(player.x - anc.x, player.z - anc.z) < 1.1) digAnchor(anc);
        else { player.tx = anc.x; player.tz = anc.z; player.targetAnchorId = anc.id; player.targetTrashId = null; }
        return;
      }
    }
    player.tx = wx;
    player.tz = wz;
    player.targetAnchorId = null;
    player.targetTrashId = null;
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

  wrap.querySelector("#coast-evac").onclick = () => {
    if (ecoActive || closed) return;
    sfx(wires + gears + foundParts.length > 0 ? "victory" : "click");
    if (wires + gears + foundParts.length > 0) window.SDK_MANAGER?.happytime?.();
    finishHunt(true, "成功在涨潮前撤离！带回导线 ×{wires}、齿轮 ×{gears}、星币 +{stars} 与零件 ×{parts}。", {
      wires, gears, stars: bonusStars + ecoStars, parts: foundParts.length
    });
  };

  let prevTime = performance.now();
  function animate(now) {
    if (closed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - prevTime) / 1000);
    prevTime = now;
    if (window.SDK_MANAGER?.isPaused?.()) return;
    const sec = now * 0.001;

    if (active && !ecoActive) {
      elapsedTideMs += dt * 1000;
      if (Math.floor(elapsedTideMs / 500) !== Math.floor((elapsedTideMs - dt * 1000) / 500)) {
        refreshDomHud();
      }
      if (elapsedTideMs >= DURATION_MS) {
        const keptWires = Math.floor(wires / 2);
        const keptGears = Math.floor(gears / 2);
        sfx("error");
        wires = keptWires;
        gears = keptGears;
        foundParts.length = 0;
        finishHunt(false, "涨潮太快！你被海浪拍回高处，只保住了导线 ×{wires}、齿轮 ×{gears} 与 +{stars} 星币。", {
          wires: keptWires, gears: keptGears, stars: bonusStars + ecoStars
        });
        return;
      }
    }

    let moving = false;
    if (active && now >= player.stunUntil) {
      let vx = 0;
      let vz = 0;
      if (keysDown.has("ArrowLeft") || keysDown.has("KeyA")) vx -= 1;
      if (keysDown.has("ArrowRight") || keysDown.has("KeyD")) vx += 1;
      if (keysDown.has("ArrowUp") || keysDown.has("KeyW")) vz -= 1;
      if (keysDown.has("ArrowDown") || keysDown.has("KeyS")) vz += 1;

      if (vx || vz) {
        const len = Math.hypot(vx, vz) || 1;
        player.x = Math.max(-5.5, Math.min(5.5, player.x + (vx / len) * dt * 4.5));
        player.z = Math.max(-3.6, Math.min(3.3, player.z + (vz / len) * dt * 4.5));
        player.tx = player.x;
        player.tz = player.z;
        moving = true;
      } else {
        const dx = player.tx - player.x;
        const dz = player.tz - player.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.14) {
          const step = Math.min(dist, dt * 4.7);
          player.x += (dx / dist) * step;
          player.z += (dz / dist) * step;
          moving = true;
        } else {
          if (player.targetTrashId !== null) {
            const it = trashItems.find((q) => q.id === player.targetTrashId);
            player.targetTrashId = null;
            if (it && !it.picked) pickTrash(it);
          } else if (player.targetAnchorId !== null) {
            const anc = anchors.find((q) => q.id === player.targetAnchorId);
            player.targetAnchorId = null;
            if (anc && !anc.dug) digAnchor(anc);
          }
        }
      }
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, viewW, viewH);

    // Rising animated turquoise ocean tide + seafoam crest at bottom
    const tidePct = Math.min(1, elapsedTideMs / DURATION_MS);
    const waveTop = viewH * (0.86 - tidePct * 0.44);
    const grad = ctx.createLinearGradient(0, waveTop - 16, 0, viewH);
    grad.addColorStop(0, "rgba(56, 224, 240, 0.56)");
    grad.addColorStop(0.28, "rgba(18, 165, 200, 0.68)");
    grad.addColorStop(1, "rgba(12, 74, 110, 0.78)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, viewH);
    for (let x = 0; x <= viewW; x += 24) {
      const y = waveTop + Math.sin(x * 0.02 + sec * 3.2) * 8;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(viewW, viewH);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(235, 252, 255, 0.8)";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Buried anchor hotspots (frozen with translucent lock bubble during eco mission!)
    for (const anc of anchors) {
      if (anc.dug) continue;
      const p = worldToScreen(anc.x, anc.z);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.globalAlpha = ecoActive ? 0.48 : 1;
      ctx.strokeStyle = ecoActive ? "#94a3b8" : anc.ring;
      ctx.lineWidth = 2.5;
      ctx.fillStyle = "rgba(14, 26, 44, 0.76)";
      ctx.beginPath();
      ctx.arc(0, 0, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = "19px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(anc.icon, 0, 1);
      if (ecoActive) {
        ctx.font = "12px sans-serif";
        ctx.fillText("❄️", 13, -13);
      }
      ctx.restore();
    }

    // Eco mission green rings & ocean trash items
    for (const it of trashItems) {
      if (it.picked) continue;
      const p = worldToScreen(it.x, it.z);
      const pulse = 1 + Math.sin(sec * 5 + it.id) * 0.14;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.strokeStyle = "#4ade80";
      ctx.lineWidth = 3;
      ctx.fillStyle = "rgba(10, 46, 28, 0.84)";
      ctx.beginPath();
      ctx.arc(0, 0, 21 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = "20px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(it.icon, 0, 1);
      ctx.restore();
    }

    // Tinker Explorer
    const tp = worldToScreen(player.x, player.z);
    const bob = moving ? Math.abs(Math.sin(sec * 12)) * 4 : Math.sin(sec * 2.5) * 1.5;
    ctx.save();
    ctx.translate(tp.x, tp.y - bob);
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath();
    ctx.ellipse(0, 18 + bob, 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = "28px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(ecoActive ? "🧑‍🔧🤏" : "🧑‍🔧⛏️", 0, 0);
    ctx.restore();

    // FX: particles, fuming grumpy alarm clock, fleeing crab
    for (let i = tempFX.length - 1; i >= 0; i--) {
      const fx = tempFX[i];
      fx.life -= dt;
      if (fx.kind === "particle") {
        fx.wx += fx.vx;
        fx.wz += fx.vz;
        fx.oy += fx.vy * 140 * dt;
        fx.vy -= 0.12 * dt * 20;
        const sp = worldToScreen(fx.wx, fx.wz);
        ctx.globalAlpha = Math.max(0, fx.life);
        ctx.fillStyle = fx.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y - fx.oy, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else if (fx.kind === "angryClock") {
        const sp = worldToScreen(fx.wx, fx.wz);
        ctx.save();
        ctx.translate(sp.x + Math.sin(sec * 36) * 3, sp.y - 18);
        ctx.font = "28px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("⏰💢💨", 0, 0);
        ctx.restore();
      } else if (fx.kind === "crab") {
        fx.wx += fx.vx;
        fx.wz += fx.vz;
        const sp = worldToScreen(fx.wx, fx.wz);
        ctx.font = "22px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("🦀💨", sp.x, sp.y);
      }
      if (fx.life <= 0) tempFX.splice(i, 1);
    }

    // Popups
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

  wrap._coastApi = {
    getTargetPoints() {
      const rect = canvasEl.getBoundingClientRect();
      return [
        ...anchors.filter((a) => !a.dug).map((a) => {
          const p = worldToScreen(a.x, a.z);
          return { kind: a.kind, id: String(a.id), x: rect.left + p.x, y: rect.top + p.y };
        }),
        ...trashItems.filter((it) => !it.picked).map((it) => {
          const p = worldToScreen(it.x, it.z);
          return { kind: "trash", id: String(it.id), x: rect.left + p.x, y: rect.top + p.y };
        })
      ];
    }
  };

  function startHunt() {
    active = true;
    elapsedTideMs = 0;
    overlaySlot.innerHTML = "";
    bottomHud.hidden = false;
    refreshDomHud();
  }

  function showIntroOverlay({ statusText, onStart, onBack }) {
    bottomHud.hidden = true;
    overlaySlot.innerHTML =
      '<div class="prep3d-backdrop">' +
        '<div class="prep3d-sheet">' +
          '<div class="forest-season-badge">🌊 ' + t("海岸 · 区域探索") + "</div>" +
          "<h3>" + t("海岸潮汐寻宝") + "</h3>" +
          "<p>" + t("消耗 1 体力趁退潮翻找导线与漂流零件，务必在涨潮淹没前携带战利品撤离。") + "</p>" +
          '<p>' + t("每圈首次落点仍额外获得 1 个区域材料。") + "</p>" +
          '<p id="region-status" style="color:#ffd19c">' + (statusText || "") + "</p>" +
          '<div class="prep3d-actions">' +
            '<button id="start-region" class="primary-button">' + t("开始探索 · ⚡1") + "</button>" +
            '<button id="coast-back-intro" class="hud3d-ghost-btn">' + t("返回浮岛") + "</button>" +
          "</div>" +
        "</div>" +
      "</div>";
    overlaySlot.querySelector("#start-region").onclick = onStart;
    overlaySlot.querySelector("#coast-back-intro").onclick = onBack;
  }

  function dispose() {
    if (closed) return;
    closed = true;
    if (rafId) cancelAnimationFrame(rafId);
    resizeObserver?.disconnect();
    canvasEl?.removeEventListener("pointerdown", onPointerDown);
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.ISLAND_MAP?.setPaused?.(false);
  }

  if (startPaused) {
    bottomHud.hidden = true;
  } else {
    startHunt();
  }
  rafId = requestAnimationFrame(animate);

  return {
    dispose,
    startHunt,
    showIntroOverlay,
    refreshLang() {
      refreshDomHud();
    }
  };
}

window.COAST_EXPLORATION = { mount };
