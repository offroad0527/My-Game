/* 海岸潮汐寻宝：可点击行走/方向键移动 + 11 类半埋锚点挖掘 + 海洋环保清扫任务。 */
(() => {
  const t = (...args) => (window.t ? window.t(...args) : args[0]);
  const sfx = (name) => window.AUDIO_MANAGER?.play(name);

  const W = 420;
  const H = 300;
  const DURATION_MS = 28000;

  function mount({ container, partsPool = [], onResult }) {
    container.innerHTML =
      '<div class="coast-canvas-wrap" data-eco="0" data-dug="0">' +
        '<div class="coast-hud-bar">' +
          '<b id="coast-timer">🌊</b>' +
          '<span id="coast-loot-chip">⚡ 0 · ✦ 0</span>' +
        '</div>' +
        '<div class="tide-meter"><i id="coast-tide-fill" style="width:0%"></i></div>' +
        '<canvas class="coast-canvas" width="' + W + '" height="' + H + '" aria-label="' + t("海岸沙滩寻宝画布") + '"></canvas>' +
      '</div>' +
      '<div class="goal-card coast-banner">' +
        '<b id="coast-banner-title">' + t("点击沙滩任意位置跑过去挖掘半埋宝物！") + '</b>' +
        '<p id="coast-status">' + t("退潮露出 11 处可疑凸起，涨潮淹没前点击下方撤离即可带走全部战利品。") + '</p>' +
      '</div>' +
      '<div class="forest-actions">' +
        '<button id="coast-evac" class="primary-button">' + t("携带战利品撤离") + '</button>' +
      '</div>';

    const wrap = container.querySelector(".coast-canvas-wrap");
    const canvas = container.querySelector(".coast-canvas");
    const ctx = canvas.getContext("2d");
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resizeCanvas() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    resizeCanvas();

    const anchorDefs = [
      { kind: "starfish", x: 56, y: 126 },
      { kind: "shell", x: 146, y: 144 },
      { kind: "bottle", x: 245, y: 124 },
      { kind: "octopus", x: 356, y: 146 },
      { kind: "plastic", x: 205, y: 184 },
      { kind: "wirebox", x: 86, y: 204 },
      { kind: "crab", x: 324, y: 208 },
      { kind: "boot", x: 58, y: 256 },
      { kind: "scroll", x: 168, y: 252 },
      { kind: "ring", x: 274, y: 258 },
      { kind: "clam", x: 370, y: 250 }
    ];

    // Shuffle anchor positions slightly while preserving guaranteed spread
    const anchors = anchorDefs.map((a, idx) => ({
      id: idx,
      kind: a.kind,
      x: a.x + ((idx % 2 ? 1 : -1) * 4),
      y: a.y,
      dug: false
    }));

    const player = {
      x: 210,
      y: 266,
      tx: 210,
      ty: 266,
      facing: 1,
      walkT: 0,
      digUntil: 0,
      stunUntil: 0,
      angryClockUntil: 0,
      targetAnchorId: null,
      targetTrashId: null
    };

    let ecoActive = false;
    let ecoCompleted = false;
    let trashItems = [];
    let crabs = [];
    let particles = [];
    let footprints = [];
    let popups = [];

    let wires = 0;
    let gears = 0;
    let bonusStars = 0;
    let ecoStars = 0;
    let rollBonus = 0;
    const foundParts = [];
    let dugCount = 0;

    let elapsedTideMs = 0;
    let lastFrameMs = performance.now();
    let closed = false;
    let raf = 0;
    let statusState = { key: "退潮露出 11 处可疑凸起，涨潮淹没前点击下方撤离即可带走全部战利品。" };
    let bannerState = { key: "点击沙滩任意位置跑过去挖掘半埋宝物！" };
    const keysDown = new Set();

    function spawnPopup(x, y, textKey, color = "#fff9d6", params = undefined) {
      popups.push({ x, y, textKey, params, color, life: 1 });
    }

    function emitSand(x, y, color = "#e3c078", count = 12) {
      for (let i = 0; i < count; i++) {
        const a = -Math.PI * Math.random();
        const spd = 1 + Math.random() * 2.4;
        particles.push({
          x, y,
          vx: Math.cos(a) * spd + (Math.random() - 0.5),
          vy: Math.sin(a) * spd - 0.7,
          r: 2.2 + Math.random() * 2.2,
          color,
          life: 1,
          decay: 0.032
        });
      }
    }

    function pickUnownedOrRandomPart() {
      if (!partsPool.length) return null;
      return partsPool[Math.floor(Math.random() * partsPool.length)];
    }

    function refreshDomHud() {
      if (closed) return;
      const pct = Math.min(100, Math.round((elapsedTideMs / DURATION_MS) * 100));
      const secLeft = Math.max(0, Math.ceil((DURATION_MS - elapsedTideMs) / 1000));
      const timerEl = container.querySelector("#coast-timer");
      const fillEl = container.querySelector("#coast-tide-fill");
      const lootEl = container.querySelector("#coast-loot-chip");
      const bannerEl = container.querySelector("#coast-banner-title");
      const statusEl = container.querySelector("#coast-status");
      const evacBtn = container.querySelector("#coast-evac");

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
      wrap.dataset.trashLeft = String(trashItems.filter((item) => !item.picked).length);
    }

    function spawnEcoTrash() {
      const trashTypes = ["🧴", "🥫", "🕸️", "🥤", "🥡"];
      const spots = [
        [72, 168], [156, 224], [248, 164], [326, 240], [368, 174]
      ];
      trashItems = spots.map(([x, y], i) => ({
        id: i,
        icon: trashTypes[i],
        x,
        y,
        picked: false
      }));
      ecoActive = true;
      bannerState = { key: "守护海洋，人人有责！" };
      statusState = { key: "拿到垃圾夹！快操控小修走过去夹起全部 5 个海洋垃圾再撤离（潮水已暂停）。" };
      refreshDomHud();
    }

    function digAnchor(anchor) {
      if (anchor.dug || closed) return;
      anchor.dug = true;
      dugCount++;
      player.digUntil = performance.now() + 340;
      emitSand(anchor.x, anchor.y, "#e9c983", 16);

      switch (anchor.kind) {
        case "starfish": {
          bonusStars += 2;
          sfx("assemble");
          bannerState = { key: "海星下面藏着亮晶晶的星币！" };
          statusState = { key: "翻出半埋海星，获得 +2 星币！" };
          spawnPopup(anchor.x, anchor.y - 14, "+2 ★", "#ffe066");
          break;
        }
        case "shell": {
          bonusStars += 3;
          sfx("victory");
          bannerState = { key: "闪耀彩色贝壳！开出大珍珠！" };
          statusState = { key: "挖出珍贵珍珠，兑换 +3 星币！" };
          spawnPopup(anchor.x, anchor.y - 14, "+3 ★", "#ffd4fa");
          break;
        }
        case "bottle": {
          sfx("click");
          bannerState = { key: "就是一个空酒瓶，完全没什么用！" };
          statusState = { key: "拔出一个绿玻璃空酒瓶，晃了晃里面只有海风。" };
          spawnPopup(anchor.x, anchor.y - 14, "🍾", "#b6f0c4");
          break;
        }
        case "octopus": {
          player.angryClockUntil = performance.now() + 2400;
          const part = pickUnownedOrRandomPart();
          if (part) foundParts.push(part);
          rollBonus += 1;
          sfx("dismantle");
          emitSand(anchor.x, anchor.y - 16, "#4f545e", 14);
          bannerState = { key: "触手下拽出正在冒烟发脾气的「暴躁闹钟」！" };
          statusState = part
            ? { key: "暴躁闹钟气鼓鼓喷烟并震出零件 {emoji} {partName}（下次掷骰 +1 步）！", params: { emoji: part.emoji, partName: t(part.name) } }
            : { key: "暴躁闹钟气鼓鼓喷烟，赋予你下次掷骰 +1 步！" };
          spawnPopup(anchor.x, anchor.y - 16, "⏰💢", "#ff7a61");
          break;
        }
        case "plastic": {
          sfx("assemble");
          spawnEcoTrash();
          spawnPopup(anchor.x, anchor.y - 16, "♻️", "#8ef5a8");
          break;
        }
        case "wirebox": {
          wires += 2;
          const part = Math.random() < 0.5 ? pickUnownedOrRandomPart() : null;
          if (part) foundParts.push(part);
          sfx("assemble");
          bannerState = { key: "挖到半埋的漂流电线箱！" };
          statusState = part
            ? { key: "收获导线 ×2 与漂流零件 {emoji} {partName}！", params: { emoji: part.emoji, partName: t(part.name) } }
            : { key: "整理漂流木箱，获得导线 ×2！" };
          spawnPopup(anchor.x, anchor.y - 14, "⚡×2", "#8de6ff");
          break;
        }
        case "crab": {
          player.stunUntil = performance.now() + 800;
          crabs.push({ x: anchor.x, y: anchor.y, vx: anchor.x > W * 0.5 ? -2.8 : 2.8, life: 1 });
          const part = pickUnownedOrRandomPart();
          if (part) foundParts.push(part);
          else bonusStars += 1;
          sfx("error");
          bannerState = { key: "哇！小沙丘钻出横着跑的小螃蟹，吓了小修一跳！" };
          statusState = part
            ? { key: "螃蟹夹着零件逃跑时掉下了 {emoji} {partName}！", params: { emoji: part.emoji, partName: t(part.name) } }
            : { key: "小修吓跳起来，捡到螃蟹留下的 +1 星币！" };
          spawnPopup(anchor.x, anchor.y - 16, "🦀!", "#ff9870");
          break;
        }
        case "boot": {
          bonusStars += 1;
          sfx("click");
          bannerState = { key: "一只泡水破雨靴！" };
          statusState = { key: "倒出 +1 星币！里面还有股淡淡的海鲜味。" };
          spawnPopup(anchor.x, anchor.y - 14, "🥾 +1★", "#ffe680");
          break;
        }
        case "scroll": {
          bonusStars += 1;
          sfx("click");
          bannerState = { key: "海盗的防水小竹筒！" };
          statusState = { key: "里面写着海盗购物清单（香蕉、船锚、防晒霜），附带 +1 星币。" };
          spawnPopup(anchor.x, anchor.y - 14, "📜 +1★", "#fff1b8");
          break;
        }
        case "ring": {
          gears += 1;
          sfx("assemble");
          bannerState = { key: "差点以为挖到钻戒——结果是个船用齿轮！" };
          statusState = { key: "获得机械齿轮 ×1，工坊正好用得上。" };
          spawnPopup(anchor.x, anchor.y - 14, "⚙️ +1", "#d4ecff");
          break;
        }
        case "clam": {
          wires += 1;
          bonusStars += 1;
          sfx("assemble");
          emitSand(anchor.x, anchor.y - 8, "#aeeeff", 10);
          bannerState = { key: "打瞌睡的大贝壳打了个喷嚏！" };
          statusState = { key: "喷出导线 ×1 与星币 +1！" };
          spawnPopup(anchor.x, anchor.y - 14, "⚡+1 ★+1", "#b5f4ff");
          break;
        }
      }
      refreshDomHud();
    }

    function pickTrash(item) {
      if (item.picked || closed) return;
      item.picked = true;
      sfx("assemble");
      emitSand(item.x, item.y, "#8ef5a8", 12);
      spawnPopup(item.x, item.y - 14, "♻️ ✓", "#9effb0");
      const remaining = trashItems.filter((x) => !x.picked).length;
      if (remaining === 0) {
        ecoActive = false;
        ecoCompleted = true;
        ecoStars += 5;
        sfx("victory");
        window.SDK_MANAGER?.happytime?.();
        bannerState = { key: "海洋卫士达成！获得 +5 星币环保奖励！" };
        statusState = { key: "沙滩变得干干净净！潮水继续上涨，现在可以安全撤离了。" };
      } else {
        statusState = { key: "用垃圾夹收起 1 件垃圾，还剩 {left} 件！", params: { left: remaining } };
      }
      refreshDomHud();
    }

    function cleanup() {
      closed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      unsubLang?.();
    }

    function finishCoast(timeout) {
      if (closed) return;
      cleanup();
      if (timeout) {
        const keptWires = Math.floor(wires / 2);
        const keptStars = ecoStars + Math.floor(bonusStars / 2);
        sfx("error");
        onResult({
          success: false,
          timeout: true,
          wires: keptWires,
          gears,
          stars: keptStars,
          rollBonus,
          parts: [],
          ecoCleared: ecoCompleted,
          reasonKey: "涨潮太快！海浪淹没沙滩，只保住了导线 ×{wires} 与星币 +{stars}，未装箱零件被冲走了。",
          reasonParams: { wires: keptWires, stars: keptStars }
        });
        return;
      }
      const totalStars = bonusStars + ecoStars;
      sfx(wires > 0 || gears > 0 || totalStars > 0 || foundParts.length > 0 ? "victory" : "click");
      if (wires > 0 || totalStars > 0 || foundParts.length > 0) window.SDK_MANAGER?.happytime?.();
      onResult({
        success: true,
        timeout: false,
        wires,
        gears,
        stars: totalStars,
        rollBonus,
        parts: foundParts,
        ecoCleared: ecoCompleted,
        reasonKey: "顺利撤离海滩！带回导线 ×{wires}、齿轮 ×{gears}、零件 ×{parts} 与星币 +{stars}。",
        reasonParams: { wires, gears, parts: foundParts.length, stars: totalStars }
      });
    }

    function drawAnchor(a, time, waterY) {
      if (a.dug) {
        // Dug sand pit
        ctx.fillStyle = "rgba(153, 118, 62, 0.55)";
        ctx.beginPath(); ctx.ellipse(a.x, a.y + 4, 14, 6, 0, 0, Math.PI * 2); ctx.fill();
        return;
      }
      const submerged = a.y < waterY + 4;
      ctx.save();
      ctx.globalAlpha = submerged ? 0.45 : 1;
      // Sand mound base
      ctx.fillStyle = "#d9b16a";
      ctx.beginPath(); ctx.ellipse(a.x, a.y + 6, 15, 6, 0, 0, Math.PI * 2); ctx.fill();

      const bob = Math.sin(time * 4 + a.id) * 1.4;
      if (a.kind === "starfish") {
        ctx.fillStyle = "#f2784b";
        ctx.beginPath();
        ctx.moveTo(a.x, a.y - 10 + bob); ctx.lineTo(a.x + 6, a.y + 3); ctx.lineTo(a.x - 9, a.y + 4);
        ctx.closePath(); ctx.fill();
      } else if (a.kind === "shell") {
        ctx.fillStyle = "#ff9ec4";
        ctx.beginPath(); ctx.arc(a.x, a.y + 2, 11, Math.PI, 0); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "#fff5fa"; ctx.lineWidth = 1.4; ctx.stroke();
      } else if (a.kind === "bottle") {
        ctx.save(); ctx.translate(a.x, a.y - 2); ctx.rotate(0.45);
        ctx.fillStyle = "#5aa870"; ctx.fillRect(-4, -9, 8, 12);
        ctx.fillStyle = "#a9dfba"; ctx.fillRect(-2.5, -13, 5, 5);
        ctx.restore();
      } else if (a.kind === "octopus") {
        ctx.strokeStyle = "#8a5bbd"; ctx.lineWidth = 5; ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(a.x - 4, a.y + 4);
        ctx.quadraticCurveTo(a.x + Math.sin(time * 6) * 6, a.y - 6, a.x + 4, a.y - 11 + bob);
        ctx.stroke();
      } else if (a.kind === "plastic") {
        ctx.fillStyle = "#eef6fa";
        ctx.beginPath();
        ctx.moveTo(a.x - 9, a.y + 3); ctx.lineTo(a.x - 5, a.y - 9 + bob);
        ctx.lineTo(a.x + 6, a.y - 7 + bob); ctx.lineTo(a.x + 10, a.y + 4);
        ctx.closePath(); ctx.fill();
      } else if (a.kind === "wirebox") {
        ctx.fillStyle = "#9e6b43";
        ctx.fillRect(a.x - 10, a.y - 5, 20, 10);
        ctx.strokeStyle = "#ffcf4d"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(a.x + 5, a.y - 5); ctx.quadraticCurveTo(a.x + 12, a.y - 13, a.x + 15, a.y - 8); ctx.stroke();
      } else if (a.kind === "crab") {
        ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 1.5;
        const r1 = ((time * 18 + a.id * 4) % 12);
        ctx.beginPath(); ctx.arc(a.x - 3, a.y - 4 - r1, 2.5, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(a.x + 4, a.y - 2 - (r1 * 0.7), 2, 0, Math.PI * 2); ctx.stroke();
      } else if (a.kind === "boot") {
        ctx.fillStyle = "#e8bd38";
        ctx.beginPath(); ctx.roundRect(a.x - 8, a.y - 9, 14, 12, 4); ctx.fill();
      } else if (a.kind === "scroll") {
        ctx.fillStyle = "#d1a866"; ctx.fillRect(a.x - 8, a.y - 6, 16, 8);
        ctx.fillStyle = "#8a5a32"; ctx.fillRect(a.x - 9, a.y - 6, 3, 8);
      } else if (a.kind === "ring") {
        ctx.strokeStyle = "#d9e8f5"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(a.x, a.y - 2, 7, Math.PI * 0.9, Math.PI * 2.1); ctx.stroke();
      } else {
        ctx.fillStyle = "#8ca9c4";
        ctx.beginPath(); ctx.ellipse(a.x, a.y, 12, 7, 0, Math.PI, 0); ctx.fill();
      }

      // Subtle glint ring
      if (!submerged) {
        ctx.strokeStyle = "rgba(255, 250, 200, " + (0.35 + Math.sin(time * 5 + a.id) * 0.25) + ")";
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(a.x, a.y + 4, 17, 7, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    }

    function drawTrash(item, time) {
      if (item.picked) return;
      ctx.save();
      ctx.strokeStyle = "rgba(94, 232, 130, " + (0.55 + Math.sin(time * 7) * 0.35) + ")";
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.ellipse(item.x, item.y + 6, 15, 7, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.font = "22px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(item.icon, item.x, item.y - 4 + Math.sin(time * 4 + item.id) * 2);
      ctx.restore();
    }

    function drawExplorer(now, time) {
      const stunned = now < player.stunUntil;
      const digging = now < player.digUntil;
      const hop = stunned
        ? Math.abs(Math.sin((player.stunUntil - now) * 0.02)) * 16
        : Math.abs(Math.sin(player.walkT * 10)) * (Math.hypot(player.tx - player.x, player.ty - player.y) > 4 ? 5 : 1);

      ctx.save();
      ctx.translate(player.x, player.y - hop);

      // Shadow
      ctx.fillStyle = "rgba(40, 32, 18, 0.28)";
      ctx.beginPath(); ctx.ellipse(0, 12 + hop, 13, 5, 0, 0, Math.PI * 2); ctx.fill();

      // Body
      ctx.fillStyle = "#4c997b";
      ctx.beginPath(); ctx.roundRect(-9, -8, 18, 18, 7); ctx.fill();
      // Backpack
      ctx.fillStyle = "#8b7054";
      ctx.fillRect(player.facing > 0 ? -12 : 7, -6, 5, 13);
      // Head + helmet
      ctx.fillStyle = "#f2c19c";
      ctx.beginPath(); ctx.arc(0, -14, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#e8cc72";
      ctx.beginPath(); ctx.arc(0, -16, 10, Math.PI, 0); ctx.fill();

      // Tool: Trash Grabber or Shovel when digging
      if (ecoActive) {
        ctx.strokeStyle = "#cfe3eb"; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(player.facing * 8, 0); ctx.lineTo(player.facing * 20, -6); ctx.stroke();
      } else if (digging) {
        ctx.strokeStyle = "#b8c7d4"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(player.facing * 8, -2); ctx.lineTo(player.facing * 18, 10); ctx.stroke();
      }

      if (stunned) {
        ctx.font = "700 14px sans-serif";
        ctx.fillStyle = "#ff4e33";
        ctx.textAlign = "center";
        ctx.fillText("!", 0, -30);
      } else if (now < player.angryClockUntil) {
        // Mini smoking grumpy clock popup!
        ctx.font = "16px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("⏰💢", Math.sin(time * 36) * 2, -32);
      }
      ctx.restore();
    }

    function tick(now) {
      if (closed || !canvas.isConnected) return;
      raf = requestAnimationFrame(tick);
      const dt = Math.min(80, now - lastFrameMs);
      lastFrameMs = now;
      if (window.SDK_MANAGER?.isPaused?.()) return;

      if (!ecoActive) {
        elapsedTideMs += dt;
        if (elapsedTideMs >= DURATION_MS) {
          finishCoast(true);
          return;
        }
      }

      const waterY = 42 + (elapsedTideMs / DURATION_MS) * 195;

      // Keyboard movement
      let kx = 0, ky = 0;
      if (keysDown.has("ArrowLeft") || keysDown.has("KeyA")) kx -= 1;
      if (keysDown.has("ArrowRight") || keysDown.has("KeyD")) kx += 1;
      if (keysDown.has("ArrowUp") || keysDown.has("KeyW")) ky -= 1;
      if (keysDown.has("ArrowDown") || keysDown.has("KeyS")) ky += 1;
      if (kx || ky) {
        player.targetAnchorId = null;
        player.targetTrashId = null;
        player.tx = Math.max(22, Math.min(W - 22, player.x + kx * 18));
        player.ty = Math.max(Math.max(84, waterY + 10), Math.min(H - 18, player.y + ky * 18));
      }

      // Move Tinker toward target
      if (now >= player.stunUntil) {
        const dx = player.tx - player.x;
        const dy = player.ty - player.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 3) {
          const speed = 3.1 * (dt / 16.67);
          const step = Math.min(dist, speed);
          player.x += (dx / dist) * step;
          player.y += (dy / dist) * step;
          player.facing = dx >= 0 ? 1 : -1;
          player.walkT += dt * 0.015;
          if (Math.random() < 0.25) footprints.push({ x: player.x, y: player.y + 10, life: 1 });
        } else {
          if (player.targetAnchorId !== null) {
            const a = anchors.find((x) => x.id === player.targetAnchorId);
            player.targetAnchorId = null;
            if (a && !a.dug && a.y >= waterY + 2) digAnchor(a);
          }
          if (player.targetTrashId !== null) {
            const tr = trashItems.find((x) => x.id === player.targetTrashId);
            player.targetTrashId = null;
            if (tr && !tr.picked) pickTrash(tr);
          }
        }
      }

      // Auto-pick nearby trash during eco mission
      if (ecoActive) {
        for (const tr of trashItems) {
          if (!tr.picked && Math.hypot(tr.x - player.x, tr.y - player.y) < 24) {
            pickTrash(tr);
          }
        }
      }

      const time = now / 1000;

      // Render scene
      ctx.save();
      ctx.scale(dpr, dpr);

      // Golden sand
      const sandG = ctx.createLinearGradient(0, 60, 0, H);
      sandG.addColorStop(0, "#e5c37a");
      sandG.addColorStop(1, "#f7e0a3");
      ctx.fillStyle = sandG;
      ctx.fillRect(0, 0, W, H);

      // Wet sand band ahead of water
      ctx.fillStyle = "rgba(189, 145, 76, 0.42)";
      ctx.fillRect(0, 0, W, waterY + 14);

      // Footprints
      for (let i = footprints.length - 1; i >= 0; i--) {
        const f = footprints[i];
        f.life -= 0.015;
        if (f.life <= 0) { footprints.splice(i, 1); continue; }
        ctx.fillStyle = `rgba(145, 110, 58, ${f.life * 0.45})`;
        ctx.beginPath(); ctx.ellipse(f.x, f.y, 4, 2, 0, 0, Math.PI * 2); ctx.fill();
      }

      // Anchors & Eco trash
      anchors.forEach((a) => drawAnchor(a, time, waterY));
      if (ecoActive) trashItems.forEach((tr) => drawTrash(tr, time));

      // Explorer
      drawExplorer(now, time);

      // Scuttling crabs
      for (let i = crabs.length - 1; i >= 0; i--) {
        const c = crabs[i];
        c.x += c.vx;
        c.life -= 0.018;
        if (c.life <= 0) { crabs.splice(i, 1); continue; }
        ctx.font = "20px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("🦀", c.x, c.y);
      }

      // Animated rising ocean waves
      const oceanG = ctx.createLinearGradient(0, 0, 0, waterY);
      oceanG.addColorStop(0, "#1d6fa3");
      oceanG.addColorStop(1, "#4ec0de");
      ctx.fillStyle = oceanG;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(W, 0);
      ctx.lineTo(W, waterY);
      for (let x = W; x >= 0; x -= 14) {
        ctx.lineTo(x, waterY + Math.sin(x * 0.045 + time * 4) * 4);
      }
      ctx.closePath();
      ctx.fill();

      // White foam crest
      ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 14) {
        const wy = waterY + Math.sin(x * 0.045 + time * 4) * 4;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();

      // Sand/spark particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.09;
        p.life -= p.decay;
        if (p.life <= 0) { particles.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // Floating popups
      for (let i = popups.length - 1; i >= 0; i--) {
        const pop = popups[i];
        pop.y -= 0.7;
        pop.life -= 0.018;
        if (pop.life <= 0) { popups.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = pop.life;
        ctx.font = "800 13px sans-serif";
        ctx.textAlign = "center";
        ctx.strokeStyle = "rgba(20, 32, 46, 0.8)";
        ctx.lineWidth = 3;
        ctx.strokeText(pop.textKey, pop.x, pop.y);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.textKey, pop.x, pop.y);
        ctx.restore();
      }

      ctx.restore();
      if (Math.floor((elapsedTideMs) / 400) !== Math.floor((elapsedTideMs - dt) / 400)) {
        refreshDomHud();
      }
    }

    canvas.addEventListener("pointerdown", (e) => {
      if (closed || window.SDK_MANAGER?.isPaused?.()) return;
      const rect = canvas.getBoundingClientRect();
      const cx = ((e.clientX - rect.left) / rect.width) * W;
      const cy = ((e.clientY - rect.top) / rect.height) * H;
      const waterY = 42 + (elapsedTideMs / DURATION_MS) * 195;

      // Prioritize trash if eco mission active
      if (ecoActive) {
        const trash = trashItems.find((item) => !item.picked && Math.hypot(item.x - cx, item.y - cy) < 28);
        if (trash) {
          player.tx = trash.x;
          player.ty = trash.y;
          player.targetTrashId = trash.id;
          player.targetAnchorId = null;
          return;
        }
      }

      const anchor = anchors.find((a) => !a.dug && a.y >= waterY + 2 && Math.hypot(a.x - cx, a.y - cy) < 28);
      if (anchor) {
        player.tx = anchor.x;
        player.ty = anchor.y;
        player.targetAnchorId = anchor.id;
        player.targetTrashId = null;
        return;
      }

      player.targetAnchorId = null;
      player.targetTrashId = null;
      player.tx = Math.max(20, Math.min(W - 20, cx));
      player.ty = Math.max(Math.max(82, waterY + 8), Math.min(H - 16, cy));
    });

    function onKeyDown(e) {
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "KeyW", "KeyA", "KeyS", "KeyD"].includes(e.code)) {
        keysDown.add(e.code);
      }
    }
    function onKeyUp(e) {
      keysDown.delete(e.code);
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    container.querySelector("#coast-evac").onclick = () => {
      if (closed || ecoActive || window.SDK_MANAGER?.isPaused?.()) return;
      finishCoast(false);
    };

    const unsubLang = window.I18N?.onLangChange?.(() => {
      canvas.setAttribute("aria-label", t("海岸沙滩寻宝画布"));
      refreshDomHud();
    });

    refreshDomHud();
    raf = requestAnimationFrame(tick);

    return { dispose: cleanup };
  }

  window.COAST_EXPLORATION = { mount };
})();
