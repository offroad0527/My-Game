/**
 * Step-by-step interactive Spotlight FTUE (First-Time User Experience).
 * Highlights real clickable controls with a dark 4-curtain cutout mask,
 * glowing pulse frame, contextual bubble, and safe Skip escape hatch.
 */
(() => {
  const t = (...args) => (window.t ? window.t(...args) : args[0]);
  const sfx = (name) => window.AUDIO_MANAGER?.play?.(name);

  let getJourney = null;
  let saveGame = null;
  let isPreview = () => false;

  let rootEl = null;
  let rafId = 0;
  let activeCfg = null;
  let hangarSubStep = 0;
  let forestLootPrompted = false;

  function canRun() {
    const j = getJourney?.();
    return Boolean(j && !j.tutDone && !isPreview());
  }

  function removeOverlay() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (rootEl) {
      rootEl.remove();
      rootEl = null;
    }
    activeCfg = null;
  }

  function resolveRect(cfg) {
    if (typeof cfg.getRect === "function") return cfg.getRect();
    const el = typeof cfg.target === "string" ? document.querySelector(cfg.target) : cfg.target;
    if (!el || !el.isConnected) return null;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return null;
    return r;
  }

  function positionSpotlight() {
    if (!rootEl || !activeCfg) return;
    rafId = requestAnimationFrame(positionSpotlight);
    const raw = resolveRect(activeCfg);
    if (!raw) {
      if (activeCfg.onVanish) activeCfg.onVanish();
      else removeOverlay();
      return;
    }
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 720;
    const pad = activeCfg.pad ?? 7;
    const l = Math.max(0, Math.round(raw.left - pad));
    const top = Math.max(0, Math.round(raw.top - pad));
    const r = Math.min(vw, Math.round(raw.right + pad));
    const b = Math.min(vh, Math.round(raw.bottom + pad));
    const w = Math.max(24, r - l);
    const h = Math.max(24, b - top);

    const [cTop, cBot, cLeft, cRight] = rootEl.querySelectorAll(".tut-curtain");
    cTop.style.cssText = `left:0;top:0;width:100vw;height:${top}px`;
    cBot.style.cssText = `left:0;top:${b}px;width:100vw;height:${Math.max(0, vh - b)}px`;
    cLeft.style.cssText = `left:0;top:${top}px;width:${l}px;height:${h}px`;
    cRight.style.cssText = `left:${r}px;top:${top}px;width:${Math.max(0, vw - r)}px;height:${h}px`;

    const ring = rootEl.querySelector(".tut-ring");
    ring.style.cssText = `left:${l}px;top:${top}px;width:${w}px;height:${h}px`;

    const card = rootEl.querySelector(".tut-card");
    const cw = Math.min(318, vw - 24);
    const ch = card.offsetHeight || 138;
    const spaceBelow = vh - b;
    const spaceAbove = top;
    const placeBelow = spaceBelow >= ch + 18 || spaceBelow >= spaceAbove;
    let cy = placeBelow ? Math.min(vh - ch - 12, b + 12) : Math.max(12, top - ch - 12);
    if (placeBelow && cy < b + 6 && spaceAbove > spaceBelow) cy = Math.max(12, top - ch - 12);
    const cx = Math.max(12, Math.min(vw - cw - 12, Math.round(l + w * 0.5 - cw * 0.5)));
    card.style.left = `${cx}px`;
    card.style.top = `${Math.round(cy)}px`;
    card.style.width = `${cw}px`;
  }

  function showSpotlight(cfg) {
    if (!canRun()) return;
    if (activeCfg?.id === cfg.id && rootEl?.isConnected) return;
    removeOverlay();
    if (!resolveRect(cfg)) return;

    activeCfg = cfg;
    const wrap = document.createElement("div");
    wrap.className = "tut-root";
    wrap.id = "tut-root";
    const isNext = cfg.mode === "next";
    const stepTag = cfg.stepLabel ? `<span class="tut-badge">${cfg.stepLabel}</span>` : "<span></span>";
    const secHtml = cfg.secondaryLabel
      ? `<button type="button" class="tut-sec-btn" id="tut-sec-btn">${t(cfg.secondaryLabel)}</button>`
      : "";
    const actHtml = isNext
      ? `<button type="button" class="primary-button tut-next-btn" id="tut-next-btn">${t(cfg.nextLabel || "下一步 →")}</button>`
      : `<span class="tut-tap-cue">👆 ${t("点击高亮目标继续")}</span>`;

    wrap.innerHTML =
      '<div class="tut-curtain"></div><div class="tut-curtain"></div>' +
      '<div class="tut-curtain"></div><div class="tut-curtain"></div>' +
      '<div class="tut-ring"></div>' +
      '<div class="tut-card" role="dialog" aria-live="polite">' +
        '<div class="tut-head">' + stepTag + '<button type="button" class="tut-skip-btn" id="tut-skip-btn">' + t("跳过引导") + '</button></div>' +
        '<h4>' + cfg.title + '</h4>' +
        '<p>' + cfg.body + '</p>' +
        '<div class="tut-foot">' + secHtml + actHtml + '</div>' +
      '</div>';

    document.body.appendChild(wrap);
    rootEl = wrap;

    wrap.querySelector("#tut-skip-btn").onclick = (e) => {
      e.stopPropagation();
      sfx("click");
      const resumeCb = activeCfg?.onResume;
      skipAll();
      resumeCb?.();
    };
    wrap.querySelector("#tut-next-btn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      sfx("click");
      const cb = activeCfg?.onNext;
      removeOverlay();
      cb?.();
    });
    wrap.querySelector("#tut-sec-btn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      sfx("click");
      const cb = activeCfg?.onSecondary;
      removeOverlay();
      cb?.();
    });

    positionSpotlight();
  }

  let guideCueTimer = 0;
  function pointToGuide() {
    document.getElementById("tut-guide-cue")?.remove();
    clearTimeout(guideCueTimer);
    const el = document.querySelector(".hud-guide summary") || document.querySelector(".hud-guide");
    if (!el || !el.isConnected) return;
    el.classList.add("tut-guide-highlight");
    const r = el.getBoundingClientRect();
    const cue = document.createElement("div");
    cue.id = "tut-guide-cue";
    cue.className = "tut-guide-cue";
    cue.textContent = "🧭 " + t("玩法说明在这里！随时点击查看攻略、战斗手册或重放新手引导");
    cue.style.left = `${Math.max(10, Math.min((window.innerWidth || 390) - 246, Math.round(r.left)))}px`;
    cue.style.top = `${Math.max(10, Math.min((window.innerHeight || 720) - 80, Math.round(r.bottom + 8)))}px`;
    document.body.appendChild(cue);
    const clear = () => { el.classList.remove("tut-guide-highlight"); cue.remove(); clearTimeout(guideCueTimer); window.removeEventListener("pointerdown", clear); };
    setTimeout(() => window.addEventListener("pointerdown", clear, { once: true }), 120);
    guideCueTimer = setTimeout(clear, 4200);
  }

  function skipAll() {
    const j = getJourney?.();
    if (j) {
      j.tutDone = true;
      j.tutStep = 7;
      saveGame?.();
    }
    removeOverlay();
    pointToGuide();
  }

  function advanceTo(step) {
    const j = getJourney?.();
    if (!j || j.tutDone) return;
    if ((j.tutStep || 0) < step) {
      j.tutStep = step;
      saveGame?.();
    }
    if (step >= 7) {
      j.tutDone = true;
      saveGame?.();
      setTimeout(pointToGuide, 260);
    }
  }

  function replayTutorial() {
    const j = getJourney?.();
    if (!j) return;
    j.tutDone = false;
    j.tutStep = 0;
    resetRuntimeFlags();
    saveGame?.();
    onIslandState({ highestFloor: j.highestFloor || 1, eventOpen: false });
  }

  function bind(opts = {}) {
    getJourney = opts.getJourney || null;
    saveGame = opts.saveGame || null;
    isPreview = opts.isPreview || (() => false);
  }

  function onIslandState({ highestFloor = 1, eventOpen = false } = {}) {
    if (!canRun() || eventOpen) return;
    if (document.getElementById("welcome-gift-modal")) return;
    const j = getJourney();
    const step = j.tutStep || 0;

    if (step === 0 && highestFloor === 1) {
      showSpotlight({
        id: "island_f1",
        target: "#roll-button",
        mode: "click",
        stepLabel: "1 / 7",
        title: "🚀 " + t("登岛首航 · 探索森林"),
        body: t("点击右下角高亮按钮，前往第 1 关「四季森林」采集首批物资！")
      });
    } else if (step <= 2 && highestFloor === 2) {
      showSpotlight({
        id: "island_f2",
        target: "#roll-button",
        mode: "click",
        stepLabel: "3 / 7",
        title: "⚔️ " + t("首战整备 · 迎战巡逻"),
        body: t("首关物资到手！点击高亮按钮进入第 2 关，在停机坪整备战机！")
      });
    } else if (highestFloor >= 3 && step < 7) {
      showSpotlight({
        id: "island_base",
        target: "#tower-home-btn",
        mode: "click",
        stepLabel: "7 / 7",
        title: "🏛️ " + t("星际基地已解锁！"),
        body: t("首战大捷！打开基地制造与混搭装备；击败第 5 关首领后，野外探险与温室才会开放。")
      });
    }
  }

  function onForestPrep() {
    if (!canRun()) return;
    const j = getJourney();
    if ((j.tutStep || 0) > 1) return;
    setTimeout(() => {
      if (!canRun() || !document.querySelector("#forest-start")) return;
      showSpotlight({
        id: "forest_prep",
        target: "#forest-start",
        mode: "click",
        stepLabel: "2 / 7",
        title: "🌲 " + t("揭晓季节并入林"),
        body: t("点击按钮进入四季森林！首次入林轻装收集物资即可。")
      });
    }, 60);
  }

  function onForestActive() {
    if (!canRun()) return;
    const j = getJourney();
    if ((j.tutStep || 0) > 1) return;
    setTimeout(() => {
      if (!canRun() || forestLootPrompted) return;
      const target = document.querySelector("[data-f-node]") || document.querySelector("[data-f-tree]");
      if (!target) return;
      showSpotlight({
        id: "forest_gather",
        target,
        mode: "click",
        stepLabel: "2 / 7",
        title: "🌱 " + t("点击采集林地物资"),
        body: t("点击发光嫩芽、果树或林地即可跑过去采集或收获物资！"),
        secondaryLabel: "跳过此步",
        onSecondary: () => { removeOverlay(); }
      });
    }, 120);
  }

  function onForestLooted(fastReady = false) {
    if (!canRun() || (forestLootPrompted && !fastReady)) return;
    const j = getJourney();
    if ((j.tutStep || 0) > 1) return;
    forestLootPrompted = true;
    setTimeout(() => {
      const leave = document.querySelector("#forest-leave");
      if (!canRun() || !leave) return;
      showSpotlight({
        id: fastReady ? "forest_leave_fast" : "forest_leave",
        target: leave,
        mode: "click",
        stepLabel: "2 / 7",
        title: fastReady ? "⚡ " + t("物资够了！立即撤离") : "🏝️ " + t("随时带回收获返回"),
        body: t(fastReady ? "首批物资已齐！点击这里撤离，体验林地边缘 10 秒爽射迎击！" : "采集成功！点击这里立即带走物资回岛（也可点继续采满 5 格）。"),
        secondaryLabel: fastReady ? "" : "继续采集",
        onSecondary: () => { removeOverlay(); }
      });
    }, 150);
  }

  function onHangarDraw({ activeDrawer = null, hasStartBtn = false, onCloseDrawer = null, onRefresh = null } = {}) {
    if (!canRun()) return;
    const j = getJourney();
    if ((j.tutStep || 0) > 3) return;
    if (activeDrawer === "武器" && hangarSubStep < 2) hangarSubStep = 2;

    setTimeout(() => {
      if (!canRun()) return;
      if (hangarSubStep === 0 && !activeDrawer) {
        showSpotlight({
          id: "hangar_boss",
          target: ".hangar25d-boss-pill",
          mode: "next",
          stepLabel: "4 / 7",
          title: "🎯 " + t("开战前先看弱点"),
          body: t("顶部会显示敌方属性与弱点！换上克制武器可造成 +50% 伤害。"),
          onNext: () => { hangarSubStep = 1; onRefresh?.(); }
        });
      } else if (hangarSubStep === 1 && !activeDrawer) {
        showSpotlight({
          id: "hangar_weapon",
          target: ".hangar25d-label.slot-weapon",
          mode: "click",
          stepLabel: "4 / 7",
          title: "🔫 " + t("点击检视或改装武器"),
          body: t("点击「武器」槽位打开武装面板，可将新装备直接拖到战机上！"),
          secondaryLabel: "跳过此步",
          onSecondary: () => { hangarSubStep = 3; onRefresh?.(); }
        });
      } else if (hangarSubStep === 2 && activeDrawer) {
        showSpotlight({
          id: "hangar_popover",
          target: ".hangar25d-popover",
          mode: "next",
          stepLabel: "4 / 7",
          title: "🛠️ " + t("升级与拖拽换装"),
          body: t("在此可一键强化槽位、切换或抓起装备拖上战机；查看后点「下一步」。"),
          onNext: () => {
            hangarSubStep = 3;
            onCloseDrawer?.();
          }
        });
      } else if (hangarSubStep === 3 && !activeDrawer && hasStartBtn) {
        showSpotlight({
          id: "hangar_launch",
          target: "#start-battle",
          mode: "click",
          stepLabel: "5 / 7",
          title: "🚀 " + t("整备完成 · 出击迎战"),
          body: t("点击高亮「出击迎战」按钮，进入首场太空实弹空战！"),
          onResume: () => { hangarSubStep = 4; }
        });
      }
    }, 70);
  }

  function shouldRunBattle() {
    if (!canRun()) return false;
    const j = getJourney();
    return (j.tutStep || 0) <= 4;
  }

  function onBattleStart({ canvasEl, getPlayerPos, isTouchUi = false, onComplete = null } = {}) {
    if (!shouldRunBattle()) {
      onComplete?.();
      return;
    }
    const showStep2 = () => {
      showSpotlight({
        id: "battle_ult",
        target: "#shooter-ult",
        mode: "next",
        stepLabel: "6 / 7",
        nextLabel: "⚔️ 开始战斗！",
        title: "💥 " + t("积攒能量释放大招"),
        body: t(isTouchUi
          ? "击毁敌机攒满 100% 能量后，点击右下角「全弹超载」即可全屏清弹！"
          : "击毁敌机攒满 100% 能量后，按空格键 [Space] 或点此按钮清屏爆杀！"),
        onNext: () => {
          advanceTo(5);
          onComplete?.();
        },
        onResume: () => { onComplete?.(); }
      });
    };

    showSpotlight({
      id: "battle_ship",
      mode: "next",
      stepLabel: "6 / 7",
      title: "✈️ " + t("操控战机丝滑走位"),
      body: t(isTouchUi
        ? "单指拖动屏幕任意位置走位躲避弹幕，战机会全程自动射击！"
        : "鼠标移入战场（或按 WASD / 方向键）控制走位，战机会自动射击！"),
      getRect: () => {
        if (!canvasEl?.isConnected) return null;
        const cr = canvasEl.getBoundingClientRect();
        const pos = getPlayerPos?.() || { x: cr.width * 0.5, y: cr.height - 185 };
        return {
          left: cr.left + pos.x - 46,
          top: cr.top + pos.y - 46,
          right: cr.left + pos.x + 46,
          bottom: cr.top + pos.y + 46,
          width: 92,
          height: 92
        };
      },
      onNext: showStep2,
      onResume: () => { onComplete?.(); }
    });
  }

  function isActive() {
    return Boolean(rootEl && rootEl.isConnected);
  }

  function resetRuntimeFlags() {
    hangarSubStep = 0;
    forestLootPrompted = false;
  }

  window.TUTORIAL_SPOTLIGHT = Object.freeze({
    bind,
    isActive,
    dismiss: removeOverlay,
    skipAll,
    advanceTo,
    replayTutorial,
    pointToGuide,
    resetRuntimeFlags,
    onIslandState,
    onForestPrep,
    onForestActive,
    onForestLooted,
    onHangarDraw,
    shouldRunBattle,
    onBattleStart
  });
})();
