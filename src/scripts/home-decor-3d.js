/* Fullscreen Interactive 2.5D Courtyard Designer: place, drag, flip, craft & store furniture sprites. */
const t = (...args) => (window.t ? window.t(...args) : args[0]);
const sfx = (name) => window.AUDIO_MANAGER?.play?.(name);

const GRID_STEP = 0.9;
const GRID_COLS = [-3.6, -2.7, -1.8, -0.9, 0, 0.9, 1.8, 2.7, 3.6];
const GRID_ROWS = [-2.7, -1.8, -0.9, 0, 0.9, 1.8, 2.7];

function isHouseFootprint(x, z) {
  return Math.abs(x) <= 1.15 && Math.abs(z) <= 1.05;
}

function isInsideLawn(x, z) {
  return (x / 3.4) ** 2 + (z / 2.35) ** 2 <= 1.0;
}

function snapCoord(v, min, max) {
  const snapped = Math.round(v / GRID_STEP) * GRID_STEP;
  return Math.max(min, Math.min(max, Number(snapped.toFixed(2))));
}

function cellKey(x, z) {
  return `${Math.round(x * 10)}_${Math.round(z * 10)}`;
}

// Project grid (x in [-2.7..2.7], z in [-1.8..1.8] inside oval meadow) onto decor-courtyard-bg.jpg
function projectGridToPct(x, z, decorWide) {
  const tZ = (z + 1.8) / 3.6;
  const depthScale = 0.90 + tZ * 0.22;
  const px = 0.5 + (x / 3.6) * 0.34 * (0.94 + tZ * 0.14) * (decorWide ? 0.5 : 1);
  const py = 0.515 + (z / 2.7) * 0.145;
  return [Math.max(0.12, Math.min(0.88, px)), Math.max(0.32, Math.min(0.72, py)), depthScale];
}

function unprojectClientToGrid(clientX, clientY, stageRect, decorWide) {
  const xn = 0.5 + ((clientX - stageRect.left) / Math.max(1, stageRect.width) - 0.5) / (decorWide ? 0.5 : 1);
  const yn = (clientY - stageRect.top) / Math.max(1, stageRect.height);
  const zRaw = ((yn - 0.515) / 0.145) * 2.7;
  const sz = snapCoord(zRaw, -1.8, 1.8);
  const tZ = (sz + 1.8) / 3.6;
  const xRaw = ((xn - 0.5) / (0.34 * (0.94 + tZ * 0.14))) * 3.6;
  const sx = snapCoord(xRaw, -2.7, 2.7);
  return { x: sx, z: sz };
}

function mount({
  container,
  journey,
  getStars,
  addStars,
  spendResCost,
  getResCount,
  formatCost,
  formatMissingItems,
  onUpdate,
  onClose
}) {
  const C = window.GAME_CATALOG;
  const yardDecors = C?.YARD_DECORS || [];
  if (!journey.decorStock || typeof journey.decorStock !== "object") journey.decorStock = {};
  if (!Array.isArray(journey.yardPlacements)) journey.yardPlacements = [];

  window.ISLAND_MAP?.setPaused?.(true);
  let closed = false;
  let tab = "warehouse";
  let selectedUid = journey.yardPlacements[0]?.uid || null;
  let draggingUid = null;
  let dragPrev = null;
  let dragValid = true;
  let adGiftClaimed = false;
  let feedbackMsg = "";
  let rafId = 0;

  const wrap = document.createElement("div");
  wrap.className = "decor3d-wrap";
  wrap.innerHTML =
    '<div class="decor25d-host" id="d25-host">' +
      '<div class="decor25d-stage" id="d25-stage">' +
        '<img class="decor25d-art" src="assets/decor-courtyard-bg.jpg?v=cg-v48" draggable="false" alt="">' +
        '<canvas class="decor25d-fx" id="d25-fx"></canvas>' +
        '<div class="decor25d-drop-ring" id="d25-ring" hidden></div>' +
        '<div class="decor25d-nodes" id="d25-nodes"></div>' +
        '<div class="decor25d-popups" id="d25-popups"></div>' +
      '</div>' +
    '</div>' +
    '<div class="decor3d-top">' +
      '<div class="decor3d-stats">' +
        '<b id="d3-title">🏡 ' + t("家园庭院装扮") + '</b>' +
        '<span id="d3-prosperity"></span>' +
      '</div>' +
      '<button type="button" id="d3-save-exit" class="primary-button">✅ ' + t("保存返回") + '</button>' +
    '</div>' +
    '<div class="decor3d-hint" id="d3-hint"></div>' +
    '<div class="decor3d-selected-bar" id="d3-selected-bar" hidden></div>' +
    '<div class="decor3d-bottom">' +
      '<div class="decor3d-tabs">' +
        '<button type="button" class="decor3d-tab is-active" data-d3-tab="warehouse">📦 ' + t("我的仓库") + '</button>' +
        '<button type="button" class="decor3d-tab" data-d3-tab="craft">🛠️ ' + t("打造家具") + '</button>' +
        '<button type="button" class="decor3d-tab" id="d3-ad-gift">🎬 ' + t("广告礼盒") + '</button>' +
      '</div>' +
      '<div class="decor3d-shelf" id="d3-shelf"></div>' +
    '</div>';
  container.innerHTML = "";
  container.appendChild(wrap);

  const host = wrap.querySelector("#d25-host");
  const stage = wrap.querySelector("#d25-stage");
  const canvas = wrap.querySelector("#d25-fx");
  const fCtx = canvas.getContext("2d");
  const ringEl = wrap.querySelector("#d25-ring");
  const nodesEl = wrap.querySelector("#d25-nodes");
  const popupsEl = wrap.querySelector("#d25-popups");

  let stageW = 390;
  let stageH = 694;
  let decorWide = false;
  const petals = Array.from({ length: 18 }, (_, i) => ({
    x: (i * 0.19) % 1, y: (i * 0.23) % 1, s: 2.5 + (i % 3), vx: -0.012, vy: 0.025 + (i % 4) * 0.006, ph: i * 0.8
  }));

  function layoutStage() {
    const w = Math.max(260, host.clientWidth || 390);
    const h = Math.max(240, host.clientHeight || 844);
    const ratio = 9 / 16;
    decorWide = (w / h) >= 0.78;
    if (!decorWide) {
      if (w / h < 0.72) {
        stageW = Math.ceil(w + 2);
        stageH = Math.round(stageW / ratio);
      } else {
        stageH = Math.round(h * 0.98);
        stageW = Math.round(stageH * ratio);
      }
    } else if (w / h > 16 / 9) {
      stageW = Math.ceil(w + 2);
      stageH = Math.round(stageW / (16 / 9));
    } else {
      stageH = Math.ceil(h + 2);
      stageW = Math.round(stageH * (16 / 9));
    }
    const artEl = stage.querySelector(".decor25d-art");
    const artUrl = (decorWide ? "assets/decor-courtyard-bg-wide.jpg" : "assets/decor-courtyard-bg.jpg") + "?v=cg-v55";
    if (artEl && !artEl.src.endsWith(artUrl)) {
      artEl.src = artUrl;
      if (typeof renderCourtyard === "function" && nodesEl) renderCourtyard();
    }
    stage.style.width = `${stageW}px`;
    stage.style.height = `${stageH}px`;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(stageW * dpr));
    canvas.height = Math.max(1, Math.round(stageH * dpr));
    fCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function occupiedSet(excludeUid = null) {
    const s = new Set();
    journey.yardPlacements.forEach((p) => {
      if (p.uid !== excludeUid) s.add(cellKey(p.x, p.z));
    });
    return s;
  }

  function canDropAt(x, z, excludeUid = null) {
    if (!isInsideLawn(x, z)) return false;
    if (isHouseFootprint(x, z)) return false;
    return !occupiedSet(excludeUid).has(cellKey(x, z));
  }

  function findOpenCell(nearX = 0, nearZ = 0.9) {
    const candidates = [];
    for (const z of GRID_ROWS) {
      for (const x of GRID_COLS) {
        if (canDropAt(x, z)) candidates.push({ x, z, d: Math.hypot(x - nearX, z - nearZ) });
      }
    }
    if (!candidates.length) return null;
    candidates.sort((a, b) => a.d - b.d);
    return { x: candidates[0].x, z: candidates[0].z };
  }

  let migratedOutOfBounds = false;
  journey.yardPlacements.forEach((p) => {
    if (!isInsideLawn(p.x, p.z) || isHouseFootprint(p.x, p.z)) {
      const open = findOpenCell(p.x, p.z);
      if (open) {
        p.x = open.x;
        p.z = open.z;
        migratedOutOfBounds = true;
      }
    }
  });
  if (migratedOutOfBounds) onUpdate?.();

  function calcProsperity() {
    return journey.yardPlacements.reduce((sum, p) => {
      const meta = yardDecors.find((d) => d.id === p.id);
      return sum + (meta?.prosperity || 0);
    }, 0);
  }

  function emitPopup(x, z, text) {
    const [px, py] = projectGridToPct(x, z, decorWide);
    const el = document.createElement("div");
    el.className = "map25d-popup";
    el.textContent = text;
    el.style.left = `${(px * 100).toFixed(2)}%`;
    el.style.top = `${((py - 0.05) * 100).toFixed(2)}%`;
    el.style.color = "#fef08a";
    popupsEl.appendChild(el);
    setTimeout(() => el.remove(), 1200);
  }

  function renderCourtyard() {
    const [hx, hy] = projectGridToPct(0, 0, decorWide);
    const homeImg = (journey.homeLevel || 0) >= 4 ? "assets/base/core_spire.png" : "assets/props/home_cottage.png";
    const homeHtml =
      `<div class="decor25d-cottage" style="left:${(hx * 100).toFixed(1)}%;top:${((hy - 0.02) * 100).toFixed(1)}%;z-index:${Math.round(hy * 100)}">` +
        `<span class="decor25d-shadow is-large"></span>` +
        `<img class="decor25d-home-img" src="${homeImg}?v=cg-v48" draggable="false" alt="">` +
        `<img class="decor25d-tinker-img" src="assets/props/explorer.png?v=cg-v48" draggable="false" alt="">` +
      `</div>`;

    const itemsHtml = journey.yardPlacements.map((p) => {
      const [px, py, sc] = projectGridToPct(p.x, p.z, decorWide);
      const isSel = p.uid === selectedUid;
      const flipX = Math.round(((p.rot || 0) / (Math.PI * 0.5)) % 2) !== 0 ? -1 : 1;
      const meta = yardDecors.find((d) => d.id === p.id);
      return (
        `<button type="button" class="decor25d-piece${isSel ? " is-selected" : ""}" data-uid="${p.uid}" ` +
          `style="left:${(px * 100).toFixed(2)}%;top:${(py * 100).toFixed(2)}%;z-index:${Math.round(py * 100) + 1};--d-scale:${sc.toFixed(2)}">` +
          `<span class="decor25d-shadow"></span>` +
          `<img class="decor25d-item-img" src="assets/decor/${p.id}.png?v=cg-v48" style="transform:scaleX(${flipX})" draggable="false" alt="${t(meta?.name || p.id)}">` +
        `</button>`
      );
    }).join("");

    nodesEl.innerHTML = homeHtml + itemsHtml;
    nodesEl.querySelectorAll(".decor25d-piece").forEach((btn) => {
      btn.addEventListener("pointerdown", (e) => {
        if (closed) return;
        e.stopPropagation();
        const uid = btn.dataset.uid;
        const item = journey.yardPlacements.find((x) => x.uid === uid);
        if (!item) return;
        selectedUid = uid;
        draggingUid = uid;
        dragPrev = { x: item.x, z: item.z };
        dragValid = true;
        btn.setPointerCapture?.(e.pointerId);
        sfx("click");
        updateDropRing(item.x, item.z, true);
        updateHud();
        highlightPiece();
      });
    });
  }

  function highlightPiece() {
    nodesEl.querySelectorAll(".decor25d-piece").forEach((el) => {
      el.classList.toggle("is-selected", el.dataset.uid === selectedUid);
    });
  }

  function updateDropRing(x, z, valid) {
    const [px, py] = projectGridToPct(x, z, decorWide);
    ringEl.hidden = false;
    ringEl.style.left = `${(px * 100).toFixed(2)}%`;
    ringEl.style.top = `${(py * 100).toFixed(2)}%`;
    ringEl.classList.toggle("is-blocked", !valid);
  }

  function updateHud() {
    if (closed) return;
    const p = calcProsperity();
    const hpBonus = Math.floor(p / 20) * 5;
    const armBonus = Math.floor(p / 20);
    const prosEl = wrap.querySelector("#d3-prosperity");
    if (prosEl) prosEl.textContent = t("繁荣度 {p} (+{hp}岛血 +{arm}甲) · ✦{stars}", { p, hp: hpBonus, arm: armBonus, stars: getStars() });

    const sel = journey.yardPlacements.find((x) => x.uid === selectedUid);
    const selMeta = sel ? yardDecors.find((d) => d.id === sel.id) : null;
    const selBar = wrap.querySelector("#d3-selected-bar");
    if (selBar) {
      if (sel && selMeta) {
        selBar.hidden = false;
        selBar.innerHTML =
          '<span>' + selMeta.icon + ' <b>' + t(selMeta.name) + '</b> (+' + selMeta.prosperity + ')</span>' +
          '<button type="button" id="d3-rot-btn" class="item-choice">🔄 ' + t("转向") + '</button>' +
          '<button type="button" id="d3-store-btn" class="item-choice">📦 ' + t("收回仓库") + '</button>' +
          '<button type="button" id="d3-deselect-btn" class="item-choice">✕</button>';
        selBar.querySelector("#d3-rot-btn").onclick = () => {
          sfx("click");
          sel.rot = (sel.rot || 0) + Math.PI / 2;
          renderCourtyard();
          onUpdate?.();
        };
        selBar.querySelector("#d3-store-btn").onclick = () => {
          sfx("assemble");
          journey.yardPlacements = journey.yardPlacements.filter((x) => x.uid !== sel.uid);
          journey.decorStock[sel.id] = (journey.decorStock[sel.id] || 0) + 1;
          selectedUid = null;
          ringEl.hidden = true;
          renderCourtyard();
          onUpdate?.();
          updateHud();
        };
        selBar.querySelector("#d3-deselect-btn").onclick = () => {
          selectedUid = null;
          ringEl.hidden = true;
          highlightPiece();
          updateHud();
        };
      } else {
        selBar.hidden = true;
      }
    }

    const hintEl = wrap.querySelector("#d3-hint");
    if (hintEl) hintEl.textContent = feedbackMsg || t("按住家具拖动调整摆放位置 · 繁荣度可永久强化浮岛属性");

    const adBtn = wrap.querySelector("#d3-ad-gift");
    if (adBtn) adBtn.disabled = adGiftClaimed;
    wrap.querySelectorAll("[data-d3-tab]").forEach((btn) => btn.classList.toggle("is-active", btn.dataset.d3Tab === tab));

    const shelf = wrap.querySelector("#d3-shelf");
    if (!shelf) return;
    if (tab === "warehouse") {
      const inStock = yardDecors.filter((d) => (journey.decorStock[d.id] || 0) > 0);
      shelf.innerHTML = inStock.length
        ? inStock.map((d) => {
            const cnt = journey.decorStock[d.id] || 0;
            return '<button type="button" class="decor3d-card" data-place-decor="' + d.id + '">' +
              '<img class="decor25d-card-img" src="assets/decor/' + d.id + '.png?v=cg-v48" alt="">' +
              '<b>' + t(d.name) + '</b><small>×' + cnt + ' · +' + d.prosperity + '</small>' +
            '</button>';
          }).join("")
        : '<div class="decor3d-empty">' + t("仓库暂无闲置家具 · 可收回场上家具或切换「打造家具」制作") + '</div>';
      shelf.querySelectorAll("[data-place-decor]").forEach((btn) => {
        btn.onclick = () => {
          const id = btn.dataset.placeDecor;
          if ((journey.decorStock[id] || 0) <= 0) return;
          const cell = findOpenCell();
          if (!cell) {
            sfx("error");
            feedbackMsg = t("庭院空位已满，先收回几件再摆吧！");
            updateHud();
            return;
          }
          sfx("assemble");
          journey.decorStock[id]--;
          const uid = "yd-" + Date.now() + "-" + Math.floor(Math.random() * 999);
          journey.yardPlacements.push({ uid, id, x: cell.x, z: cell.z, rot: 0 });
          selectedUid = uid;
          const meta = yardDecors.find((x) => x.id === id);
          feedbackMsg = t("已摆放「{name}」！可按住它直接拖动位置。", { name: t(meta?.name || id) });
          renderCourtyard();
          emitPopup(cell.x, cell.z, "+" + (meta?.prosperity || 10) + "✨");
          onUpdate?.();
          updateHud();
        };
      });
    } else {
      shelf.innerHTML = yardDecors.map((d) => {
        const stockCnt = journey.decorStock[d.id] || 0;
        const placedCnt = journey.yardPlacements.filter((p) => p.id === d.id).length;
        const costText = d.costMat
          ? formatCost(d.costMat) + " + " + t("星币 ×{count}", { count: d.costStars })
          : t("星币 ×{count}", { count: d.costStars });
        const canCraft = getStars() >= d.costStars && (!d.costMat || Object.entries(d.costMat).every(([k, n]) => getResCount(k) >= n));
        return '<button type="button" class="decor3d-card is-craft ' + (canCraft ? "" : "is-locked") + '" data-craft-decor="' + d.id + '">' +
          '<img class="decor25d-card-img" src="assets/decor/' + d.id + '.png?v=cg-v48" alt="">' +
          '<b>' + t(d.name) + ' (+' + d.prosperity + ')</b><small>' + costText + '</small>' +
          (stockCnt + placedCnt > 0 ? '<span class="d3-owned">' + t("拥有 {n}", { n: stockCnt + placedCnt }) + '</span>' : "") +
        '</button>';
      }).join("");
      shelf.querySelectorAll("[data-craft-decor]").forEach((btn) => {
        btn.onclick = () => {
          const d = yardDecors.find((x) => x.id === btn.dataset.craftDecor);
          if (!d) return;
          const missing = d.costMat ? Object.entries(d.costMat).filter(([k, n]) => getResCount(k) < n) : [];
          if (missing.length || getStars() < d.costStars) {
            sfx("error");
            feedbackMsg = t("还缺：{items}", { items: formatMissingItems(missing, d.costStars - getStars()) });
            updateHud();
            return;
          }
          sfx("victory");
          if (d.costMat) spendResCost(d.costMat);
          addStars(-d.costStars);
          if (!Array.isArray(journey.ownedDecors)) journey.ownedDecors = [];
          if (!journey.ownedDecors.includes(d.id)) journey.ownedDecors.push(d.id);
          journey.decorStock[d.id] = (journey.decorStock[d.id] || 0) + 1;
          tab = "warehouse";
          feedbackMsg = t("打造完成！「{name}」已放进我的仓库，点击即可摆进庭院。", { name: t(d.name) });
          onUpdate?.();
          updateHud();
        };
      });
    }
  }

  function onPointerMove(e) {
    if (closed || !draggingUid) return;
    const rect = stage.getBoundingClientRect();
    const { x, z } = unprojectClientToGrid(e.clientX, e.clientY, rect, decorWide);
    const item = journey.yardPlacements.find((p) => p.uid === draggingUid);
    if (!item) return;
    item.x = x;
    item.z = z;
    dragValid = canDropAt(x, z, draggingUid);
    updateDropRing(x, z, dragValid);
    const btn = nodesEl.querySelector(`.decor25d-piece[data-uid="${draggingUid}"]`);
    if (btn) {
      const [px, py, sc] = projectGridToPct(x, z, decorWide);
      btn.style.left = `${(px * 100).toFixed(2)}%`;
      btn.style.top = `${(py * 100).toFixed(2)}%`;
      btn.style.zIndex = String(Math.round(py * 100) + 1);
      btn.style.setProperty("--d-scale", sc.toFixed(2));
    }
  }

  function onPointerUp() {
    if (!draggingUid) return;
    const item = journey.yardPlacements.find((p) => p.uid === draggingUid);
    if (item) {
      if (!dragValid && dragPrev) {
        sfx("error");
        item.x = dragPrev.x;
        item.z = dragPrev.z;
        feedbackMsg = t("该位置已被占用或太靠近房屋，已自动退回原位。");
      } else {
        sfx("assemble");
        feedbackMsg = "";
        onUpdate?.();
      }
    }
    draggingUid = null;
    dragPrev = null;
    ringEl.hidden = true;
    renderCourtyard();
    updateHud();
  }

  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);

  wrap.querySelectorAll("[data-d3-tab]").forEach((btn) => {
    btn.onclick = () => {
      sfx("click");
      tab = btn.dataset.d3Tab;
      feedbackMsg = "";
      updateHud();
    };
  });
  wrap.querySelector("#d3-ad-gift").onclick = async () => {
    if (adGiftClaimed) return;
    const res = await window.SDK_MANAGER?.requestRewardedAd?.();
    if (!res?.rewarded) return;
    adGiftClaimed = true;
    const pick = yardDecors[Math.floor(Math.random() * yardDecors.length)];
    if (pick) {
      if (!Array.isArray(journey.ownedDecors)) journey.ownedDecors = [];
      if (!journey.ownedDecors.includes(pick.id)) journey.ownedDecors.push(pick.id);
      journey.decorStock[pick.id] = (journey.decorStock[pick.id] || 0) + 1;
      tab = "warehouse";
      feedbackMsg = t("🎁 广告礼盒开出「{name}」×1，已放进我的仓库！", { name: t(pick.name) });
    }
    sfx("victory");
    window.SDK_MANAGER?.happytime?.();
    onUpdate?.();
    updateHud();
  };
  wrap.querySelector("#d3-save-exit").onclick = () => {
    sfx("click");
    dispose();
    onClose?.();
  };

  const ro = new ResizeObserver(layoutStage);
  ro.observe(host);
  layoutStage();
  renderCourtyard();
  updateHud();

  function animate(nowMs) {
    if (closed) return;
    rafId = requestAnimationFrame(animate);
    const sec = nowMs * 0.001;
    stage.style.transform = `translate3d(0, ${(Math.sin(sec * 1.15) * 3).toFixed(1)}px, 0)`;
    fCtx.clearRect(0, 0, stageW, stageH);
    if (draggingUid) {
      const occ = occupiedSet(draggingUid);
      fCtx.save();
      for (const z of GRID_ROWS) {
        for (const x of GRID_COLS) {
          if (!isInsideLawn(x, z) || isHouseFootprint(x, z) || occ.has(cellKey(x, z))) continue;
          const [gx, gy] = projectGridToPct(x, z, decorWide);
          fCtx.fillStyle = "rgba(134, 239, 172, 0.45)";
          fCtx.strokeStyle = "rgba(74, 222, 128, 0.85)";
          fCtx.lineWidth = 1.4;
          fCtx.beginPath();
          fCtx.ellipse(gx * stageW, gy * stageH, 9, 4.5, 0, 0, Math.PI * 2);
          fCtx.fill();
          fCtx.stroke();
        }
      }
      fCtx.restore();
    }
    petals.forEach((p) => {
      const py = ((p.y + sec * p.vy) % 0.85) * stageH;
      const px = (p.x + Math.sin(sec * 1.3 + p.ph) * 0.04) * stageW;
      fCtx.save();
      fCtx.translate(px, py);
      fCtx.rotate(sec * 1.4 + p.ph);
      fCtx.fillStyle = "rgba(255,182,216,0.75)";
      fCtx.beginPath();
      fCtx.ellipse(0, 0, p.s, p.s * 0.56, 0, 0, Math.PI * 2);
      fCtx.fill();
      fCtx.restore();
    });
  }
  rafId = requestAnimationFrame(animate);

  function dispose() {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(rafId);
    ro.disconnect();
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
    window.removeEventListener("pointercancel", onPointerUp);
    window.ISLAND_MAP?.setPaused?.(false);
    container.innerHTML = "";
  }

  return { dispose, refreshLang: () => { renderCourtyard(); updateHud(); } };
}

window.HOME_DECOR_3D = Object.freeze({ mount });
