/**
 * 2.5D Illustrated Sci-Fi Tinker Fusion Reactor Workbench for Workshop Mashup.
 * Zero WebGL overhead: illustrated workbench backdrop + central articulated fusion chamber & lid + 60fps Canvas plasma conduits & particles.
 */

const t = (...args) => (window.t ? window.t(...args) : args[0]);
const sfx = (name) => window.AUDIO_MANAGER?.play?.(name);

const PART_COLORS = {
  chili: "#ff6b35",
  rocket: "#38bdf8",
  spring: "#4ade80",
  magnet: "#a855f7",
  ice: "#67e8f9",
  disco: "#f472b6"
};

function mount({ container }) {
  window.ISLAND_MAP?.setPaused?.(true);

  container.innerHTML =
    '<div class="mashup-stage-wrap fusion25d-shell" data-phase="preview">' +
      '<img class="fusion25d-bg" src="assets/workshop-fusion-bg.jpg?v=cg-v46" draggable="false" alt="">' +
      '<canvas class="fusion25d-fx"></canvas>' +
      '<div class="fusion25d-reveal-badge" id="fusion-reveal-badge" hidden></div>' +
      '<div class="fusion25d-bench">' +
        '<div class="fusion25d-slot is-left">' +
          '<span class="fusion25d-slot-tag">' + t("日常基底") + "</span>" +
          '<div class="fusion25d-slot-orb" id="fusion-left-emoji">🌀</div>' +
          '<b class="fusion25d-slot-name" id="fusion-left-name"></b>' +
          '<em class="fusion25d-stock-pill" id="fusion-left-stock">×1</em>' +
        "</div>" +
        '<button type="button" class="fusion25d-reactor" id="fusion-reactor-btn" aria-label="' + t("奇葩混搭实验台") + '">' +
          '<span class="fusion25d-reactor-shadow"></span>' +
          '<div class="fusion25d-reactor-rig" id="fusion-reactor-rig">' +
            '<span class="fusion25d-core-glow" id="fusion-core-glow"></span>' +
            '<img class="fusion25d-chamber" src="assets/workshop/reactor_chamber.png?v=cg-v46" draggable="false" alt="">' +
            '<img class="fusion25d-lid" id="fusion-reactor-lid" src="assets/workshop/reactor_lid.png?v=cg-v46" draggable="false" alt="">' +
          "</div>" +
        "</button>" +
        '<div class="fusion25d-slot is-right">' +
          '<span class="fusion25d-slot-tag">' + t("异星核心") + "</span>" +
          '<div class="fusion25d-slot-orb" id="fusion-right-emoji">🌶️</div>' +
          '<b class="fusion25d-slot-name" id="fusion-right-name"></b>' +
          '<em class="fusion25d-stock-pill" id="fusion-right-stock">×1</em>' +
        "</div>" +
      "</div>" +
      '<div class="mashup-stage-hint" id="fusion-stage-hint">' + t("选择两侧材料投入反应釜 · 点击反应釜互动") + "</div>" +
    "</div>";

  const wrap = container.querySelector(".mashup-stage-wrap");
  const canvas = container.querySelector(".fusion25d-fx");
  const fCtx = canvas.getContext("2d");
  const leftSlot = container.querySelector(".fusion25d-slot.is-left");
  const rightSlot = container.querySelector(".fusion25d-slot.is-right");
  const leftEmoji = container.querySelector("#fusion-left-emoji");
  const leftName = container.querySelector("#fusion-left-name");
  const leftStock = container.querySelector("#fusion-left-stock");
  const rightEmoji = container.querySelector("#fusion-right-emoji");
  const rightName = container.querySelector("#fusion-right-name");
  const rightStock = container.querySelector("#fusion-right-stock");
  const reactorBtn = container.querySelector("#fusion-reactor-btn");
  const reactorRig = container.querySelector("#fusion-reactor-rig");
  const lidEl = container.querySelector("#fusion-reactor-lid");
  const glowEl = container.querySelector("#fusion-core-glow");
  const revealEl = container.querySelector("#fusion-reveal-badge");
  const hintEl = container.querySelector("#fusion-stage-hint");

  let stageW = 390;
  let stageH = 260;
  let currentBaseId = "fan";
  let currentPartId = "chili";
  let currentStock = { baseCount: 1, attrCount: 1 };
  let currentRes = null;
  let phase = "preview"; // preview | synth | live
  let synthStart = 0;
  let synthBurstDone = false;
  let pokePower = 0;
  let nextStreamMs = 0;
  let closed = false;
  let rafId = 0;

  const particles = [];
  const popups = [];
  const dust = Array.from({ length: 16 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 1 + Math.random() * 1.5,
    sp: 0.03 + Math.random() * 0.04,
    ph: Math.random() * Math.PI * 2
  }));

  function getAnchorCoords() {
    const cRect = wrap.getBoundingClientRect();
    const lRect = leftSlot.getBoundingClientRect();
    const rRect = rightSlot.getBoundingClientRect();
    const mRect = reactorBtn.getBoundingClientRect();
    const w = Math.max(1, cRect.width);
    const h = Math.max(1, cRect.height);
    return {
      lx: (lRect.left + lRect.width * 0.5 - cRect.left) / w * stageW,
      ly: (lRect.top + lRect.height * 0.45 - cRect.top) / h * stageH,
      rx: (rRect.left + rRect.width * 0.5 - cRect.left) / w * stageW,
      ry: (rRect.top + rRect.height * 0.45 - cRect.top) / h * stageH,
      cx: (mRect.left + mRect.width * 0.5 - cRect.left) / w * stageW,
      cy: (mRect.top + mRect.height * 0.54 - cRect.top) / h * stageH
    };
  }

  function spawnParticles(x, y, color, count = 12, smoke = false) {
    for (let i = 0; i < count; i++) {
      const ang = smoke ? (-Math.PI * 0.5 + (Math.random() - 0.5) * 0.7) : Math.random() * Math.PI * 2;
      const spd = smoke ? (0.4 + Math.random() * 0.7) : (1.1 + Math.random() * 3.1);
      particles.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 10,
        vx: Math.cos(ang) * spd,
        vy: smoke ? -(0.8 + Math.random() * 0.8) : Math.sin(ang) * spd - 0.9,
        r: smoke ? (5 + Math.random() * 5) : (2 + Math.random() * 2.5),
        color,
        smoke,
        life: 1.0
      });
    }
  }

  function addFloatingPopup(text, color = "#fef08a") {
    const a = getAnchorCoords();
    popups.push({
      x: a.cx + (Math.random() - 0.5) * 20,
      y: a.cy - 34,
      text,
      color,
      life: 1.0
    });
  }

  function renderSlots() {
    const M = window.MASHUP_DATA;
    const baseItem = M?.baseItems?.find((x) => x.id === currentBaseId) || M?.baseItems?.[0];
    const attrPart = M?.attrParts?.find((x) => x.id === currentPartId) || M?.attrParts?.[0];
    if (baseItem) {
      leftEmoji.textContent = baseItem.emoji;
      leftName.textContent = t(baseItem.name);
    }
    if (attrPart) {
      rightEmoji.textContent = attrPart.emoji;
      rightName.textContent = t(attrPart.name);
    }
    const bCnt = Math.max(0, Number(currentStock.baseCount) || 0);
    const aCnt = Math.max(0, Number(currentStock.attrCount) || 0);
    leftStock.textContent = "×" + bCnt;
    leftStock.classList.toggle("is-empty", bCnt <= 0);
    leftSlot.classList.toggle("is-empty", bCnt <= 0);
    rightStock.textContent = "×" + aCnt;
    rightStock.classList.toggle("is-empty", aCnt <= 0);
    rightSlot.classList.toggle("is-empty", aCnt <= 0);

    const glowHex = PART_COLORS[currentPartId] || "#38bdf8";
    glowEl.style.background = `radial-gradient(circle, ${glowHex}cc 0%, ${glowHex}33 52%, transparent 74%)`;

    if (phase === "live" && currentRes) {
      revealEl.hidden = false;
      const matchedMod = (window.GAME_CATALOG?.SHIP_MODULES || []).find(m => m.mashupId && (m.mashupId === currentRes.id || m.id === currentRes.moduleId));
      const iconHtml = matchedMod && window.SHIP_VISUALS?.renderModuleIcon
        ? window.SHIP_VISUALS.renderModuleIcon(matchedMod, "sm")
        : `<span>${currentRes.isEasterEgg ? currentRes.egg.emoji : currentRes.item.emoji + currentRes.part.emoji}</span>`;
      const label = currentRes.isEasterEgg
        ? t(currentRes.egg.name)
        : t("{adj}{item}", { adj: t(currentRes.part.adj), item: t(currentRes.item.name) });
      revealEl.innerHTML = `${iconHtml}<b>${label}</b>`;
    } else {
      revealEl.hidden = true;
    }

    const leftTag = leftSlot.querySelector(".fusion25d-slot-tag");
    const rightTag = rightSlot.querySelector(".fusion25d-slot-tag");
    if (leftTag) leftTag.textContent = t("日常基底");
    if (rightTag) rightTag.textContent = t("异星核心");
    if (hintEl) hintEl.textContent = t("选择两侧材料投入反应釜 · 点击反应釜互动");
  }

  function setPreview(itemId, partId, stockInfo = null) {
    currentBaseId = itemId || "fan";
    currentPartId = partId || "chili";
    if (stockInfo && typeof stockInfo === "object") {
      currentStock = {
        baseCount: stockInfo.baseCount ?? currentStock.baseCount,
        attrCount: stockInfo.attrCount ?? currentStock.attrCount
      };
    }
    phase = "preview";
    wrap.dataset.phase = phase;
    renderSlots();
  }

  function playMashup(res) {
    currentRes = res;
    currentBaseId = res?.item?.id || currentBaseId;
    currentPartId = res?.part?.id || currentPartId;
    phase = "synth";
    synthStart = performance.now();
    synthBurstDone = false;
    wrap.dataset.phase = phase;
    renderSlots();
    sfx("dismantle");
  }

  function updateStock(stockInfo) {
    if (!stockInfo) return;
    currentStock = {
      baseCount: stockInfo.baseCount ?? currentStock.baseCount,
      attrCount: stockInfo.attrCount ?? currentStock.attrCount
    };
    renderSlots();
  }

  reactorBtn.onclick = () => {
    pokePower = 1.0;
    sfx("click");
    const a = getAnchorCoords();
    const isAngry = currentRes?.isAngryAlarm || (currentBaseId === "alarm" && currentPartId === "chili");
    const col = PART_COLORS[currentPartId] || "#fde047";
    spawnParticles(a.cx, a.cy - 6, isAngry ? "#ff5c38" : col, 14, false);
    addFloatingPopup(isAngry ? "💢😡" : "⚡✨", isAngry ? "#fca5a5" : "#fef08a");
  };

  function resize() {
    if (!wrap) return;
    stageW = Math.max(260, wrap.clientWidth || 390);
    stageH = Math.max(180, wrap.clientHeight || 260);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(stageW * dpr);
    canvas.height = Math.round(stageH * dpr);
    fCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(wrap);
  resize();

  function drawConduit(x1, y1, x2, y2, color, sec, reverse) {
    const cx = (x1 + x2) * 0.5;
    const cy = Math.min(y1, y2) - 18;
    fCtx.save();
    fCtx.strokeStyle = color + "55";
    fCtx.lineWidth = 2.2;
    fCtx.setLineDash([5, 6]);
    fCtx.lineDashOffset = (reverse ? 1 : -1) * sec * 32;
    fCtx.beginPath();
    fCtx.moveTo(x1, y1);
    fCtx.quadraticCurveTo(cx, cy, x2, y2);
    fCtx.stroke();

    // Flowing glowing plasma bead along conduit
    const tPos = ((sec * 0.85) + (reverse ? 0.5 : 0)) % 1;
    const inv = 1 - tPos;
    const bx = inv * inv * x1 + 2 * inv * tPos * cx + tPos * tPos * x2;
    const by = inv * inv * y1 + 2 * inv * tPos * cy + tPos * tPos * y2;
    fCtx.fillStyle = color;
    fCtx.beginPath();
    fCtx.arc(bx, by, 3.2, 0, Math.PI * 2);
    fCtx.fill();
    fCtx.restore();
  }

  function animate(now) {
    if (closed) return;
    rafId = requestAnimationFrame(animate);
    const sec = now * 0.001;
    const a = getAnchorCoords();
    const accent = PART_COLORS[currentPartId] || "#38bdf8";

    fCtx.clearRect(0, 0, stageW, stageH);

    // Ambient workshop dust motes
    dust.forEach((d) => {
      const y = (d.y - sec * d.sp) % 1;
      const py = (y < 0 ? y + 1 : y) * stageH;
      const px = d.x * stageW + Math.sin(sec * 1.6 + d.ph) * 6;
      const alpha = 0.18 + 0.28 * (0.5 + 0.5 * Math.sin(sec * 2.1 + d.ph));
      fCtx.fillStyle = `rgba(186, 230, 253, ${alpha.toFixed(2)})`;
      fCtx.beginPath();
      fCtx.arc(px, py, d.r, 0, Math.PI * 2);
      fCtx.fill();
    });

    // Conduits connecting Left & Right slots into the reactor intakes
    drawConduit(a.lx + 24, a.ly, a.cx - 42, a.cy - 2, "#38bdf8", sec, false);
    drawConduit(a.rx - 24, a.ry, a.cx + 42, a.cy - 2, accent, sec, true);

    // Lid & Reactor choreography
    let shakeX = 0;
    let shakeY = 0;
    let lidOffset = -12 + Math.sin(sec * 2.4) * 2.5;
    let lidRot = 0;

    if (phase === "synth") {
      const el = (now - synthStart) / 1000;
      if (el < 0.42) {
        const k = el / 0.42;
        lidOffset = -12 * (1 - k);
        // Glowing orbs fly from left & right into reactor mouth
        const lox = a.lx + (a.cx - a.lx) * k;
        const loy = a.ly + (a.cy - 24 - a.ly) * k - Math.sin(k * Math.PI) * 28;
        const rox = a.rx + (a.cx - a.rx) * k;
        const roy = a.ry + (a.cy - 24 - a.ry) * k - Math.sin(k * Math.PI) * 28;
        fCtx.fillStyle = "#7dd3fc";
        fCtx.beginPath();
        fCtx.arc(lox, loy, 7, 0, Math.PI * 2);
        fCtx.fill();
        fCtx.fillStyle = accent;
        fCtx.beginPath();
        fCtx.arc(rox, roy, 7, 0, Math.PI * 2);
        fCtx.fill();
      } else if (el < 1.0) {
        lidOffset = Math.sin(sec * 48) * 1.5;
        shakeX = Math.sin(sec * 56) * 4.2;
        shakeY = Math.cos(sec * 44) * 2.6;
        if (now > nextStreamMs) {
          nextStreamMs = now + 75;
          spawnParticles(a.cx, a.cy - 18, "#e2e8f0", 2, true);
          spawnParticles(a.cx, a.cy - 14, accent, 3, false);
        }
      } else {
        if (!synthBurstDone) {
          synthBurstDone = true;
          phase = "live";
          wrap.dataset.phase = phase;
          renderSlots();
          spawnParticles(a.cx, a.cy - 24, "#fde047", 24, false);
          spawnParticles(a.cx, a.cy - 22, accent, 14, false);
          sfx("assemble");
        }
      }
    } else if (phase === "live") {
      lidOffset = -20 + Math.sin(sec * 3.1) * 3;
      lidRot = -0.14;
      const isAngry = currentRes?.isAngryAlarm || (currentBaseId === "alarm" && currentPartId === "chili");
      if (isAngry) {
        shakeX = Math.sin(sec * 32) * 2.0;
        if (now > nextStreamMs) {
          nextStreamMs = now + 150;
          spawnParticles(a.cx, a.cy - 30, "#64748b", 2, true);
          spawnParticles(a.cx, a.cy - 22, "#ff6838", 2, false);
        }
      } else if (now > nextStreamMs) {
        nextStreamMs = now + 200;
        spawnParticles(a.cx, a.cy - 22, accent, 2, false);
      }
    }

    if (pokePower > 0.01) {
      pokePower *= 0.84;
    } else {
      pokePower = 0;
    }
    const bounce = 1 + Math.sin(pokePower * Math.PI * 3) * 0.12 * pokePower;
    reactorRig.style.transform = `translate(${shakeX.toFixed(1)}px, ${shakeY.toFixed(1)}px) scale(${(1 / Math.sqrt(bounce)).toFixed(3)}, ${bounce.toFixed(3)})`;
    lidEl.style.transform = `translateY(${lidOffset.toFixed(1)}px) rotate(${lidRot.toFixed(3)}rad)`;

    // Update & render particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      if (!p.smoke) p.vy += 0.08;
      p.life -= p.smoke ? 0.022 : 0.032;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      fCtx.save();
      fCtx.globalAlpha = Math.max(0, p.life * (p.smoke ? 0.55 : 0.92));
      fCtx.fillStyle = p.color;
      fCtx.beginPath();
      fCtx.arc(p.x, p.y, p.r * (p.smoke ? 1 + (1 - p.life) * 0.8 : p.life), 0, Math.PI * 2);
      fCtx.fill();
      fCtx.restore();
    }

    // Floating poke popups
    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.y -= 0.7;
      pop.life -= 0.022;
      if (pop.life <= 0) {
        popups.splice(i, 1);
        continue;
      }
      fCtx.save();
      fCtx.globalAlpha = Math.max(0, pop.life);
      fCtx.font = "700 15px system-ui, sans-serif";
      fCtx.textAlign = "center";
      fCtx.fillStyle = pop.color;
      fCtx.fillText(pop.text, pop.x, pop.y);
      fCtx.restore();
    }
  }

  function dispose() {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(rafId);
    resizeObserver.disconnect();
  }

  setPreview("fan", "chili", currentStock);
  rafId = requestAnimationFrame(animate);

  return {
    setPreview,
    updateStock,
    playMashup,
    refreshLang() {
      renderSlots();
    },
    dispose
  };
}

window.MASHUP_STAGE = { mount };
