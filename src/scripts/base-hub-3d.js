/* Fullscreen Interactive 2.5D Star Base Harbor: seamless illustrated diorama + clickable facilities & orbiting planet gems. */
import { t } from "./i18n.js?v=cg-v57";

const sfx = (name) => window.AUDIO_MANAGER?.play?.(name);

const FACILITY_LAYOUT = [
  { id: "command", x: 0.500, y: 0.488, file: "assets/base/core_spire.png", w: 92, h: 92, label: "星核总控台", usesLevel: true },
  { id: "plaza", x: 0.500, y: 0.365, file: "assets/base/decor_plaza.png", w: 74, h: 68, label: "装扮广场" },
  { id: "forge", x: 0.205, y: 0.452, file: "assets/props/workshop.png", w: 72, h: 68, label: "武器制造工坊" },
  { id: "hangar", x: 0.795, y: 0.452, file: "assets/props/landing_pad.png", w: 80, h: 68, label: "飞船停机坪" },
  { id: "greenhouse", x: 0.282, y: 0.578, file: "assets/base/greenhouse_dome.png", w: 76, h: 72, label: "生态温室舱" },
  { id: "arcade", x: 0.718, y: 0.578, file: "assets/base/dice_pavilion.png", w: 72, h: 72, label: "幸运骰子角" }
];

export function mount({ container, ctx, initialTab = null, onClose }) {
  const { t: tr, sfx: sound, getJourney, getIslandCurHp, getIslandMaxHp, C } = ctx;
  const tFn = tr || t;

  container.innerHTML =
    '<div class="base3d-wrap">' +
      '<div class="base25d-host" id="base25d-host">' +
        '<div class="base25d-stage" id="base25d-stage">' +
          '<img class="base25d-art" src="assets/base-starport-bg.jpg?v=cg-v48" draggable="false" alt="">' +
          '<canvas class="base25d-fx" id="base25d-fx"></canvas>' +
          '<div class="base25d-nodes" id="base25d-nodes"></div>' +
        '</div>' +
      '</div>' +
      '<div class="base3d-top">' +
        '<div class="base3d-title"><b id="base3d-title-txt"></b><small id="base3d-sub-txt"></small></div>' +
        '<button type="button" id="base3d-exit-btn" class="primary-button">🚀 ' + tFn("返回拓荒星") + '</button>' +
      '</div>' +
      '<div class="base3d-drawer" id="base3d-drawer" hidden></div>' +
      '<div class="base3d-dock" id="base3d-dock"></div>' +
    '</div>';

  const host = container.querySelector("#base25d-host");
  const stage = container.querySelector("#base25d-stage");
  const canvas = container.querySelector("#base25d-fx");
  const fCtx = canvas.getContext("2d");
  const nodesEl = container.querySelector("#base25d-nodes");
  const drawerEl = container.querySelector("#base3d-drawer");
  const dockEl = container.querySelector("#base3d-dock");
  const titleTxt = container.querySelector("#base3d-title-txt");
  const subTxt = container.querySelector("#base3d-sub-txt");
  const exitBtn = container.querySelector("#base3d-exit-btn");

  const ART_RATIO = 9 / 16;
  const WIDE_RATIO = 16 / 9;
  const WIDE_SPAN = 0.31;
  const artEl = container.querySelector(".base25d-art");
  let isWide = false;
  const mapX = (nx) => (isWide ? 0.5 + (nx - 0.5) * WIDE_SPAN : nx);
  let stageW = 390;
  let stageH = 694;
  let activeTab = initialTab;
  let rafId = 0;
  let disposed = false;

  const dust = Array.from({ length: 28 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 1 + Math.random() * 1.8,
    sp: 0.012 + Math.random() * 0.025,
    ph: Math.random() * Math.PI * 2
  }));

  function layoutStage() {
    const w = Math.max(260, host.clientWidth || 390);
    const h = Math.max(240, host.clientHeight || 844);
    const prevWide = isWide;
    isWide = (w / h) >= 0.78;
    if (!isWide) {
      if (w / h < 0.72) {
        stageW = Math.ceil(w + 2);
        stageH = Math.round(stageW / ART_RATIO);
      } else {
        stageH = Math.round(h * 0.98);
        stageW = Math.round(stageH * ART_RATIO);
      }
    } else if (w / h > WIDE_RATIO) {
      stageW = Math.ceil(w + 2);
      stageH = Math.round(stageW / WIDE_RATIO);
    } else {
      stageH = Math.ceil(h + 2);
      stageW = Math.round(stageH * WIDE_RATIO);
    }
    const artUrl = (isWide ? "assets/base-starport-bg-wide.jpg" : "assets/base-starport-bg.jpg") + "?v=cg-v55";
    if (artEl && !artEl.src.endsWith(artUrl)) artEl.src = artUrl;
    stage.style.width = `${stageW}px`;
    stage.style.height = `${stageH}px`;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(stageW * dpr));
    canvas.height = Math.max(1, Math.round(stageH * dpr));
    fCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (prevWide !== isWide) renderNodes();
  }

  const LOCK_TIPS = {
    greenhouse: "击退第5关首领解锁",
    explore: "击退第5关首领解锁",
    arcade: "第8关解锁",
    plaza: "第10关解锁",
    codex: "第10关解锁"
  };

  function getLocks() {
    return window.HUD_PANELS?.getFeatureLocks?.(getJourney(), ctx.getPreviewMode?.()) ||
      { base: true, cards: true, greenhouse: true, explore: true, arcade: true, plaza: true, codex: true };
  }

  function renderNodes() {
    const j = getJourney();
    const coreLv = j.homeLevel || 0;
    const conqueredIds = Object.keys(j.conqueredPlanets || {}).map(Number).filter((x) => x > 0);
    const locks = getLocks();

    const facHtml = FACILITY_LAYOUT.map((fac) => {
      const locked = fac.id in locks && !locks[fac.id];
      const lv = fac.usesLevel ? coreLv : (j.baseBuildings?.[fac.id] || 0);
      const isAct = !locked && activeTab === fac.id;
      const pods = j.wreckagePods || 0;
      const lvTag = locked ? "🔒" : (fac.usesLevel ? `Lv.${lv}/5` : (fac.id === "forge" && pods > 0) ? `🛸×${pods}` : (lv > 0 ? `Lv.${lv}` : ""));
      return (
        `<button type="button" class="base25d-fac-btn${isAct ? " is-active" : ""}${locked ? " is-fac-locked" : ""}" data-fac="${fac.id}" ` +
          `style="left:${(mapX(fac.x) * 100).toFixed(2)}%;top:${(fac.y * 100).toFixed(2)}%;z-index:${Math.round(fac.y * 100)}">` +
          `<span class="base25d-fac-shadow"></span>` +
          `<img class="base25d-fac-img" src="${fac.file}?v=cg-v48" style="--fac-w:${fac.w}px;--fac-h:${fac.h}px" draggable="false" alt="">` +
          `<span class="base25d-fac-tag">${tFn(fac.label)}${lvTag ? `<em>${lvTag}</em>` : ""}</span>` +
        `</button>`
      );
    }).join("");

    const orbsHtml = conqueredIds.map((pid, idx) => {
      const pSpec = C?.getPlanetSpec?.(pid) || { color: "#7dd3fc", icon: "🪐" };
      const ang = -Math.PI * 0.8 + (idx / Math.max(1, conqueredIds.length - 1 || 1)) * (Math.PI * 0.6);
      const ox = mapX(0.5 + Math.cos(ang) * 0.14);
      const oy = 0.39 + Math.sin(ang) * 0.04;
      return `<button type="button" class="base25d-orbit-gem" data-fac="codex" title="${tFn("星球图鉴")}" ` +
        `style="left:${(ox * 100).toFixed(1)}%;top:${(oy * 100).toFixed(1)}%;background:${pSpec.color}cc;z-index:55">${pSpec.icon || "🪐"}</button>`;
    }).join("");

    nodesEl.innerHTML = facHtml + orbsHtml;
    nodesEl.querySelectorAll("[data-fac]").forEach((btn) => {
      btn.onclick = () => openFacility(btn.dataset.fac);
    });
  }

  function updateChrome() {
    const j = getJourney();
    const curHp = getIslandCurHp();
    const maxHp = getIslandMaxHp();
    const conqueredCount = Object.keys(j.conqueredPlanets || {}).length;
    titleTxt.textContent = "🏛️ " + tFn("星际基地 · Lv.{level}/{maxLv}", { level: j.homeLevel || 0, maxLv: (C?.HOMES?.length || 6) - 1 });
    subTxt.textContent = tFn("🌌 已解放 {conquered} 颗星 · 基地完好 {cur}/{max}", { conquered: conqueredCount, cur: curHp, max: maxHp });
    exitBtn.textContent = "🚀 " + tFn("返回拓荒星");

    const pods = j.wreckagePods || 0;
    const locks = getLocks();
    const pills = [
      { id: "command", icon: "🏛️", label: "总控升级" },
      { id: "codex", icon: "🌌", label: "星球图鉴" },
      { id: "explore", icon: "🧭", label: "野外探险" },
      { id: "forge", icon: "🛠️", label: "制造工坊", badge: pods > 0 ? " 🛸" + pods : "" },
      { id: "hangar", icon: "🚀", label: "停机坪" },
      { id: "greenhouse", icon: "🌱", label: "温室舱" },
      { id: "arcade", icon: "🎲", label: "幸运骰" },
      { id: "plaza", icon: "✨", label: "装扮广场" }
    ];
    dockEl.innerHTML = pills.map((p) => {
      const locked = p.id in locks && !locks[p.id];
      return '<button type="button" class="base3d-pill ' + (activeTab === p.id ? "is-active" : "") + (locked ? " is-fac-locked" : "") + '" data-base-tab="' + p.id + '">' + (locked ? "🔒" : p.icon) + ' ' + tFn(p.label) + (locked ? "" : (p.badge || "")) + '</button>';
    }).join("");
    dockEl.querySelectorAll("[data-base-tab]").forEach((btn) => {
      btn.onclick = () => openFacility(btn.dataset.baseTab);
    });

    if (activeTab === "command" || activeTab === "codex" || activeTab === "greenhouse" || activeTab === "explore") {
      drawerEl.hidden = false;
      window.HOME_SYSTEM?.renderBaseDrawer?.(drawerEl, activeTab, ctx, () => {
        renderNodes();
        updateChrome();
      }, () => {
        activeTab = null;
        drawerEl.classList.remove("is-farm-drawer");
        renderNodes();
        updateChrome();
      }, (actionFn) => {
        onClose?.({ nextAction: actionFn });
      });
    } else {
      drawerEl.hidden = true;
      drawerEl.classList.remove("is-farm-drawer");
      drawerEl.innerHTML = "";
    }
  }

  function openFacility(facId) {
    const locks = getLocks();
    if (facId in locks && !locks[facId]) {
      (sound || sfx)("error");
      subTxt.textContent = "🔒 " + tFn(LOCK_TIPS[facId] || "尚未解锁");
      return;
    }
    (sound || sfx)("click");
    if (facId === "forge") {
      ctx.setReturnBaseTab?.("hub");
      onClose?.({ nextAction: () => ctx.openWorkshopForModule?.(null) });
      return;
    }
    if (facId === "hangar") {
      ctx.setReturnBaseTab?.("hub");
      onClose?.({ nextAction: () => ctx.open?.("飞船工坊", 0) });
      return;
    }
    if (facId === "arcade") {
      ctx.setReturnBaseTab?.("hub");
      onClose?.({ nextAction: () => ctx.openHomeDiceArcade?.() });
      return;
    }
    if (facId === "plaza") {
      ctx.setReturnBaseTab?.("hub");
      onClose?.({ nextAction: () => ctx.openHomeDecor3D?.(true) });
      return;
    }
    activeTab = activeTab === facId ? null : facId;
    renderNodes();
    updateChrome();
  }

  function drawFrame(nowMs) {
    if (disposed) return;
    rafId = requestAnimationFrame(drawFrame);
    const sec = nowMs * 0.001;
    stage.style.transform = `translate3d(0, ${(Math.sin(sec * 1.2) * 3.2).toFixed(1)}px, 0)`;

    fCtx.clearRect(0, 0, stageW, stageH);
    dust.forEach((d) => {
      const y = (d.y - sec * d.sp) % 1;
      const py = (y < 0 ? y + 1 : y) * stageH;
      const px = d.x * stageW + Math.sin(sec * 1.6 + d.ph) * 6;
      const a = 0.25 + 0.4 * (0.5 + 0.5 * Math.sin(sec * 2.2 + d.ph));
      fCtx.fillStyle = `rgba(186, 230, 253, ${a.toFixed(2)})`;
      fCtx.beginPath();
      fCtx.arc(px, py, d.r, 0, Math.PI * 2);
      fCtx.fill();
    });
  }

  exitBtn.onclick = () => {
    (sound || sfx)("click");
    ctx.setReturnBaseTab?.(null);
    onClose?.({ nextAction: null });
  };

  const ro = new ResizeObserver(layoutStage);
  ro.observe(host);
  layoutStage();
  renderNodes();
  updateChrome();
  window.FEATURE_PROGRESS.enter(initialTab || "base");
  rafId = requestAnimationFrame(drawFrame);

  return {
    refresh() {
      renderNodes();
      updateChrome();
    },
    refreshLang() {
      renderNodes();
      updateChrome();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      container.innerHTML = "";
    }
  };
}

window.BASE_HUB_3D = Object.freeze({ mount });
