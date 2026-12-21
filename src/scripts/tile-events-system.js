/* Standalone board tile events: Rest Observatory, Seasons Forest, Coast/Ruins Exploration, Salvage, Quiz, Challenge, Encounter & Fault Wiring. */
(() => {
  function showRest(ctx) {
    const {
      $, t, sfx, J, resolveParams, getJourney, getHomePerks, getRestView, setRestView,
      grantTacticalCard, tickJourney, saveGame, setActiveEventRefresh
    } = ctx;
    const journey = getJourney();
    getRestView()?.dispose?.(); setRestView(null);
    $("event-card").hidden = false; $("event-card").dataset.kind = "悠闲格";
    $("event-content").innerHTML =
      '<div class="rest-observatory" id="rest-scene"><div class="rest-3d" aria-label="' + t("立体小猫和太阳系场景") + '"></div><div class="rest-loading">' + t("正在准备休息场景…") + '</div></div>' +
      '<div class="rest-tabs"><button class="item-choice is-active" id="watch-cat">' + t("看小猫打盹") + '</button><button class="item-choice" id="watch-space">' + t("探索太阳系") + '</button></div>' +
      '<div class="solar-controls" hidden><span>' + t("拖动旋转 · 双指缩放 · 点星球查看") + '</span><button id="solar-zoom-in" class="item-choice" aria-label="' + t("放大") + '">＋</button><button id="solar-zoom-out" class="item-choice" aria-label="' + t("缩小") + '">－</button></div>' +
      '<div class="solar-planets" hidden></div><div class="solar-info" aria-live="polite"></div>' +
      '<p class="solar-caption" hidden>' + t("公转速度按 NASA 行星周期同比例加速；轨道距离和大小为示意。数据来源：NASA 行星资料表") + '</p>' +
      '<p class="rest-countdown" id="rest-countdown"></p>';

    const host = $("rest-scene"), content = $("event-content");
    let view = "cat", scene = null, loadFailed = false, petStatusState = null;
    const refreshRestText = () => {
      $("event-type").textContent = t("悠闲格");
      $("event-title").textContent = t("被猫咪扣留的片刻");
      $("event-description").textContent = t("抚摸小猫可加速苏醒并获 +2 体力与 +1 策略卡；也可以切换到太阳系观测星球。");
      content.querySelector(".rest-3d")?.setAttribute("aria-label", t("小猫和太阳系场景"));
      const loadingEl = host.querySelector(".rest-loading");
      if (loadingEl && !loadingEl.hidden) loadingEl.textContent = t(loadFailed ? "场景暂时无法加载，请检查网络后刷新。" : "正在准备休息场景…");
      $("watch-cat").textContent = t("看小猫打盹");
      $("watch-space").textContent = t("探索太阳系");
      const ctrlSpan = content.querySelector(".solar-controls span");
      if (ctrlSpan) ctrlSpan.textContent = t("拖动旋转 · 双指缩放 · 点星球查看");
      $("solar-zoom-in")?.setAttribute("aria-label", t("放大"));
      $("solar-zoom-out")?.setAttribute("aria-label", t("缩小"));
      const cap = content.querySelector(".solar-caption");
      if (cap) cap.textContent = t("公转速度按 NASA 行星周期同比例加速；轨道距离和大小为示意。数据来源：NASA 行星资料表");
      const petBtn = $("rest-pet-cat");
      if (petBtn) {
        petBtn.disabled = !!journey.restPetted;
        petBtn.textContent = journey.restPetted ? "🐾 " + t("小猫很满足") : "🐾 " + t("抚摸小猫 (+2体力 +1策略卡 -60秒)");
      }
      const petFb = $("rest-pet-status");
      if (petFb && petStatusState) petFb.textContent = t(petStatusState.key, resolveParams(petStatusState.params));
      tickJourney();
    };
    setActiveEventRefresh(refreshRestText);

    if (!content.querySelector("#rest-pet-cat")) {
      const petRow = document.createElement("div");
      petRow.className = "rest-cat-actions";
      petRow.innerHTML = '<button class="item-choice" id="rest-pet-cat">🐾 ' + t("抚摸小猫 (+2体力 +1策略卡 -60秒)") + '</button>';
      const petMsg = document.createElement("p");
      petMsg.id = "rest-pet-status";
      petMsg.className = "progress-copy";
      petMsg.style.textAlign = "center";
      const countdownEl = $("rest-countdown");
      countdownEl?.parentElement?.insertBefore(petRow, countdownEl);
      countdownEl?.parentElement?.insertBefore(petMsg, countdownEl);
      $("rest-pet-cat").onclick = () => {
        if (journey.restPetted) return;
        journey.restPetted = true;
        sfx("assemble");
        journey.energy = J.addEnergy(journey.energy, 2);
        const cardMeta = grantTacticalCard();
        scene?.triggerPetEffect?.();
        const fastWake = getHomePerks().fastWake;
        journey.restUntil = fastWake ? 0 : Math.max(0, journey.restUntil - 60000);
        petStatusState = fastWake
          ? { key: "家里有小猫软窝！瞬间精力充沛（体力 +2，获 {card}），可立即出发！", params: { card: cardMeta.name } }
          : { key: "小猫打了个呼噜！体力 +2、获得 {card}，休息时间缩短 60 秒。", params: { card: cardMeta.name } };
        saveGame();
        refreshRestText();
      };
    }

    const changeView = (next) => {
      view = next; host.classList.toggle("space-only", next === "solar");
      $("watch-cat").classList.toggle("is-active", next === "cat");
      $("watch-space").classList.toggle("is-active", next === "solar");
      content.querySelector(".solar-controls").hidden = next !== "solar";
      content.querySelector(".solar-planets").hidden = next !== "solar";
      content.querySelector(".solar-caption").hidden = next !== "solar";
      scene?.show(next);
    };
    $("watch-cat").onclick = () => { sfx("click"); changeView("cat"); };
    $("watch-space").onclick = () => { sfx("click"); changeView("solar"); };
    import("./solar-system.js?v=cg-v48").then((module) => {
      if (!host.isConnected || $("event-card").hidden) return;
      scene = module.mount(host); setRestView(scene);
      host.querySelector(".rest-loading").hidden = true;
      scene.show(view);
    }).catch(() => {
      loadFailed = true;
      if (host.isConnected) host.querySelector(".rest-loading").textContent = t("休息场景暂时无法加载，请检查网络后刷新。");
    });
    $("finish-event").hidden = false;
    refreshRestText();
    saveGame();
  }

  function showForest(ctx, resume = false, selectedSeason = null) {
    const {
      $, t, getJourney, getMaterials, setForestView, getForestView, saveGame,
      renderInventory, board, finish, setActiveEventRefresh, setBoardMessage
    } = ctx;
    if (!window.FOREST_EXPLORATION && window.__SUBSCENES_READY__) {
      return window.__SUBSCENES_READY__.then(() => showForest(ctx, resume, selectedSeason));
    }
    const backLabel = () => (ctx.getReturnBaseTab?.() ? "返回基地" : "返回浮岛");
    const journey = getJourney();
    const materials = getMaterials();
    const card = $("event-card");
    card.hidden = false; card.dataset.kind = "森林关";
    card.classList.add("is-fullscreen-3d");
    card.classList.remove("is-workshop-3d");
    $("finish-event").hidden = true;
    let forestResult = null;
    const refreshForestHeader = () => {
      $("event-type").textContent = t("森林探索");
      $("event-title").textContent = t("四季森林");
      if (forestResult) {
        $("event-description").textContent = t(forestResult.reason);
        $("event-content").innerHTML =
          '<div class="result3d-backdrop">' +
            '<div class="result3d-sheet">' +
              '<div class="forest-season-badge">' + window.FOREST_EXPLORATION.seasons[forestResult.season].icon + ' ' + t(window.FOREST_EXPLORATION.seasons[forestResult.season].title) + '</div>' +
              '<h3>' + t(forestResult.success ? "探索结束" : "已撤离") + '</h3>' +
              '<p>' + t(forestResult.reason) + '</p>' +
              '<p>' + (forestResult.success ? t("带回 {item} ×{loot}。", { item: t(window.FOREST_EXPLORATION.seasons[forestResult.season].item), loot: forestResult.loot }) : t("冬季未完成目标，未带回材料。")) + '</p>' +
              (forestResult.exploreLv >= 2 ? '<p class="progress-copy">🧭 ' + t("森林探险 Lv.{lv} 加成：额外材料与 +{stars} ★！", { lv: forestResult.exploreLv, stars: forestResult.exploreLv - 1 }) + '</p>' : "") +
              (forestResult.shieldDrop ? '<p class="progress-copy">🌿 ' + t("额外获赠特技防护盾：{name} ×1（防石怪震碎/冰怪冻僵）", { name: t("韧藤缓冲盾") }) + '</p>' : "") +
              (forestResult.mashupDrop ? '<p class="progress-copy">🧪 ' + t("顺手搜集混搭材料：{emoji} {name} ×1", { emoji: forestResult.mashupDrop.item.emoji, name: t(forestResult.mashupDrop.item.name) }) + '</p>' : "") +
              (forestResult.extraDrop ? '<p class="progress-copy">🧪 ' + t("Lv.3 额外搜集：{emoji} {name} ×1", { emoji: forestResult.extraDrop.item.emoji, name: t(forestResult.extraDrop.item.name) }) + '</p>' : "") +
            '</div>' +
          '</div>';
        $("finish-event").textContent = t(backLabel());
      } else {
        $("event-description").textContent = t("小修来到森林。准备好装备，再进入季节探索。");
        getForestView()?.refreshLang?.();
      }
    };
    setActiveEventRefresh(refreshForestHeader);
    refreshForestHeader();

    if (!resume || !journey.forestRun) {
      const season = selectedSeason === null ? journey.forestSeason % 4 : selectedSeason;
      journey.forestVisits++;
      journey.forestRun = { season, phase: "prepare", gear: [], loot: 0, hits: 0, warmth: 100 };
      saveGame();
    }
    getForestView()?.dispose?.();
    const isFloor1Intro = (ctx.getActivePlanet?.()?.id || 1) === 1 && (ctx.getActiveFloorNum?.() || 0) === 1 && !journey.floor1AmbushDone;
    const fv = window.FOREST_EXPLORATION.mount({
      container: $("event-content"),
      run: journey.forestRun,
      save: saveGame,
      returnLabel: backLabel(),
      isFloor1Intro,
      onSeasonChange: (nextS) => {
        journey.forestSeason = nextS;
        saveGame();
      },
      onEscape: () => {
        journey.forestSeason = (journey.forestSeason + 1) % 4;
        journey.forestRun = null; saveGame();
        setForestView(null);
        if (ctx.returnToOrigin) {
          const fromBase = !!ctx.getReturnBaseTab?.();
          ctx.returnToOrigin();
          if (!fromBase) setBoardMessage("已离开森林");
        } else {
          card.hidden = true; card.dataset.kind = "";
          card.classList.remove("is-fullscreen-3d", "is-workshop-3d");
          setActiveEventRefresh(null);
          setBoardMessage("已离开森林");
        }
      },
      onResult: (result) => {
        journey.forestSeason = (journey.forestSeason + 1) % 4;
        journey.forestRun = null; setForestView(null);
        const expLv = Math.max(1, Math.min(3, journey.exploreLevels?.森林 || 1));
        let bonusStars = 0;
        if (result.success && result.loot) {
          const extraLoot = expLv >= 3 ? 2 : expLv >= 2 ? 1 : 0;
          const totalLoot = result.loot + extraLoot;
          if (result.season === 3) materials.木料 += totalLoot;
          else journey.garden[["saplings", "flowers", "fruits"][result.season]] += totalLoot;
          if (expLv >= 2) { bonusStars = expLv - 1; ctx.addStars?.(bonusStars); }
          result.loot = totalLoot;
          result.exploreLv = expLv;
          result.mashupDrop = window.MASHUP_DATA?.grantDrop?.(journey, "森林") || null;
          if (expLv >= 3) result.extraDrop = window.MASHUP_DATA?.grantDrop?.(journey, "森林") || null;
          journey.speciesShields = journey.speciesShields || { vineBuffer: 0, seaInsulator: 0, runePurifier: 0 };
          journey.speciesShields.vineBuffer = Math.min(5, (journey.speciesShields.vineBuffer || 0) + 1);
          result.shieldDrop = true;
        }
        saveGame(); renderInventory(); board();
        if (result.timeout) {
          if (ctx.returnToOrigin) {
            const fromBase = !!ctx.getReturnBaseTab?.();
            ctx.returnToOrigin();
            if (!fromBase) setBoardMessage(result.reason);
          } else {
            card.hidden = true; card.dataset.kind = "";
            card.classList.remove("is-fullscreen-3d", "is-workshop-3d");
            setActiveEventRefresh(null);
            setBoardMessage(result.reason);
          }
          return;
        }
        if (isFloor1Intro && result.success && result.loot) {
          window.PLAY_EXPERIENCE.launchFloor1Ambush({
            container: $("event-content"),
            ctx,
            onDone: () => {
              journey.floor1AmbushDone = true;
              saveGame(); renderInventory(); board(); finish(bonusStars); ctx.closeEventOverlay?.();
            }
          });
          return;
        }
        forestResult = result;
        refreshForestHeader();
        finish(bonusStars);
      }
    });
    setForestView(fv);
  }

  function exploreRegion(ctx, forcedZone = null) {
    if (!window.FEATURE_PROGRESS.require(ctx, "explore")) return;
    window.FEATURE_PROGRESS.enter("explore");
    const {
      $, t, sfx, sdk, D, J, resolveParams, getPos, zoneAt, getJourney, getMaterials, getBag,
      addStars, addGuideRegion, grantTacticalCard, renderInventory, renderGuide, tickJourney,
      saveGame, finish, setActiveEventRefresh, getRegionView, setRegionView
    } = ctx;
    if (!(window.FOREST_EXPLORATION && window.COAST_EXPLORATION && window.REGION_EXPLORATION) && window.__SUBSCENES_READY__) {
      return window.__SUBSCENES_READY__.then(() => exploreRegion(ctx, forcedZone));
    }
    const journey = getJourney();
    const materials = getMaterials();
    const bag = getBag();
    const zone = forcedZone || zoneAt(getPos());
    const map = {
      森林: { item: "木料", icon: "🌲", label: "四季森林探索", desc: "消耗 1 体力进入四季森林：春采树苗、夏防虫采花、秋收果实、冬限时机砍木。" },
      海岸: { item: "导线", icon: "🌊", label: "海岸潮汐寻宝", desc: "消耗 1 体力趁退潮翻找导线与漂流零件，务必在涨潮淹没前携带战利品撤离。" },
      遗迹: { item: "齿轮", icon: "🏛️", label: "遗迹机关探索", desc: "消耗 1 体力转动古代齿轮对齐方向，开启石门即可带走齿轮 ×2 与稀有零件。" }
    };
    const task = map[zone];
    const card = $("event-card");
    card.hidden = false; card.dataset.kind = "区域探索";
    card.classList.remove("is-fullscreen-3d", "is-workshop-3d");
    getRegionView()?.dispose?.(); setRegionView(null);

    const backLabel = () => (ctx.getReturnBaseTab?.() ? "返回基地" : "返回浮岛");
    let phase = "intro", statusState = null, resultState = null;

    const startCoastHunt = () => {
      const spent = J.spendEnergy(journey.energy); journey.energy = spent.state;
      if (!spent.ok) {
        sfx("error");
        statusState = { key: "体力不足，可在补给站恢复或兑换。" };
        if ($("region-status")) $("region-status").textContent = t(statusState.key);
        tickJourney();
        return;
      }
      journey.energy = J.recordDailyAction(journey.energy);
      sfx("click");
      saveGame(); tickJourney();
      phase = "active";
      $("finish-event").hidden = true;
      getRegionView()?.startHunt?.();
    };

    if (zone === "海岸") {
      card.classList.add("is-fullscreen-3d");
      $("finish-event").hidden = true;
      const rv = window.COAST_EXPLORATION.mount({
        container: $("event-content"),
        partsPool: D.items.flatMap((x) => x.parts),
        startPaused: true,
        onResult: (res) => {
          setRegionView(null);
          const hasRealLoot = (res.wires || 0) + (res.gears || 0) + (res.stars || 0) + (res.parts?.length || 0) > 0;
          const rewardEligible = !!res.success && hasRealLoot && !res.emptyRetreat;
          const expLv = Math.max(1, Math.min(3, journey.exploreLevels?.海岸 || 1));
          const exW = rewardEligible && expLv >= 2 ? (expLv >= 3 ? 2 : 1) : 0;
          const exS = rewardEligible && expLv >= 2 ? (expLv - 1) : 0;
          materials.导线 += (res.wires || 0) + exW;
          materials.齿轮 += res.gears || 0;
          const totalStars = (res.stars || 0) + exS;
          if (totalStars) addStars(totalStars);
          if (Array.isArray(res.parts)) {
            res.parts.forEach((p) => { if (!bag.some((b) => b.id === p.id)) bag.push(p); });
          }
          if (hasRealLoot) addGuideRegion("海岸");
          let bonusCard = null;
          let mashupDrop = null;
          let extraDrop = null;
          if (rewardEligible) {
            bonusCard = grantTacticalCard();
            mashupDrop = window.MASHUP_DATA?.grantDrop?.(journey, "海岸") || null;
            if (expLv >= 3) extraDrop = window.MASHUP_DATA?.grantDrop?.(journey, "海岸") || null;
            journey.speciesShields = journey.speciesShields || { vineBuffer: 0, seaInsulator: 0, runePurifier: 0 };
            journey.speciesShields.seaInsulator = Math.min(5, (journey.speciesShields.seaInsulator || 0) + 1);
          }
          renderInventory(); renderGuide();
          phase = "result";
          resultState = {
            titleKey: res.emptyRetreat ? "空手撤离海岸" : res.success ? "退潮寻宝满载而归！" : "被海浪拍回岸边",
            bodyKey: res.reasonKey,
            bodyParams: res.reasonParams,
            cardName: bonusCard?.name || null,
            mashupDrop,
            extraDrop,
            shieldDrop: rewardEligible,
            exploreLv: rewardEligible && expLv >= 2 ? expLv : 0,
            exMat: exW,
            exStars: exS
          };
          renderRegion();
          finish(totalStars, { cleared: rewardEligible });
        }
      });
      setRegionView(rv);
    }

    const renderRegion = () => {
      $("event-type").textContent = t("{zone} · 区域探索", { zone: t(zone) });
      $("event-title").textContent = task.icon + " " + t(task.label);
      $("event-description").textContent = t(task.desc);
      if (zone === "海岸") {
        if (phase === "intro") {
          $("finish-event").hidden = true;
          getRegionView()?.showIntroOverlay?.({
            statusText: statusState ? t(statusState.key, resolveParams(statusState.params)) : "",
            backLabel: backLabel(),
            onStart: startCoastHunt,
            onBack: () => {
              sfx("click");
              getRegionView()?.dispose?.(); setRegionView(null);
              if (ctx.returnToOrigin) { ctx.returnToOrigin(); return; }
              card.hidden = true; card.dataset.kind = "";
              card.classList.remove("is-fullscreen-3d", "is-workshop-3d");
              setActiveEventRefresh(null);
              sdk?.gameplayStop?.();
            }
          });
        } else if (phase === "active") {
          getRegionView()?.refreshLang?.();
        } else if (phase === "result" && resultState) {
          $("event-content").innerHTML =
            '<div class="result3d-backdrop">' +
              '<div class="result3d-sheet">' +
                '<div class="forest-season-badge">🌊 ' + t("海岸潮汐寻宝") + '</div>' +
                '<h3>' + t(resultState.titleKey) + '</h3>' +
                '<p>' + t(resultState.bodyKey, resolveParams(resultState.bodyParams)) + '</p>' +
                (resultState.cardName ? '<p class="progress-copy">🃏 ' + t("额外获赠策略卡：{card} ×1", { card: t(resultState.cardName) }) + '</p>' : "") +
                (resultState.exploreLv >= 2 ? '<p class="progress-copy">🧭 ' + t("海岸探险 Lv.{lv} 加成：+{mat} 导线、+{stars} ★！", { lv: resultState.exploreLv, mat: resultState.exMat, stars: resultState.exStars }) + '</p>' : "") +
                (resultState.shieldDrop ? '<p class="progress-copy">🫧 ' + t("额外获赠特技防护盾：{name} ×1（防磁吸缴械/火山引燃）", { name: t("深海绝缘盾") }) + '</p>' : "") +
                (resultState.mashupDrop ? '<p class="progress-copy">🧪 ' + t("顺手搜集混搭材料：{emoji} {name} ×1", { emoji: resultState.mashupDrop.item.emoji, name: t(resultState.mashupDrop.item.name) }) + '</p>' : "") +
                (resultState.extraDrop ? '<p class="progress-copy">🧪 ' + t("Lv.3 额外搜集：{emoji} {name} ×1", { emoji: resultState.extraDrop.item.emoji, name: t(resultState.extraDrop.item.name) }) + '</p>' : "") +
              '</div>' +
            '</div>';
          $("finish-event").hidden = false; $("finish-event").disabled = false; $("finish-event").textContent = t(backLabel());
        }
        return;
      }

      if (phase === "intro") {
        $("event-content").innerHTML = '<div class="goal-card"><b>' + t("准备探索 {zone}", { zone: t(zone) }) + '</b><p>' + t("每圈首次落点仍额外获得 1 个区域材料。") + '</p><button id="start-region" class="item-choice">' + t("开始探索 · ⚡1") + '</button><p id="region-status">' + (statusState ? t(statusState.key, resolveParams(statusState.params)) : "") + '</p></div>';
        $("finish-event").hidden = false; $("finish-event").disabled = false; $("finish-event").textContent = t(backLabel());
        $("start-region").onclick = () => {
          const spent = J.spendEnergy(journey.energy); journey.energy = spent.state;
          if (!spent.ok) { sfx("error"); statusState = { key: "体力不足，可在补给站恢复或兑换。" }; $("region-status").textContent = t(statusState.key); tickJourney(); return; }
          journey.energy = J.recordDailyAction(journey.energy);
          sfx("click");
          saveGame(); tickJourney();
          if (zone === "森林") {
            showForest(ctx);
            renderGuide();
            return;
          }
          phase = "active";
          card.classList.add("is-fullscreen-3d");
          $("finish-event").hidden = true;
          const rv = window.REGION_EXPLORATION.mountRuins({
            container: $("event-content"),
            energy: journey.energy.value,
            energyCap: J.CAP,
            energyCost: 1,
            returnLabel: backLabel(),
            onExit: () => {
              sfx("click");
              getRegionView()?.dispose?.(); setRegionView(null);
              if (ctx.returnToOrigin) { ctx.returnToOrigin(); return; }
              card.hidden = true; card.dataset.kind = "";
              card.classList.remove("is-fullscreen-3d", "is-workshop-3d");
              setActiveEventRefresh(null);
              sdk?.gameplayStop?.();
            },
            onResult: (res = {}) => {
              setRegionView(null);
              const found = res.relicsFound || 0;
              const altarClaimed = !!res.altarClaimed;
              if (found <= 0) {
                renderInventory(); renderGuide();
                phase = "result";
                resultState = {
                  titleKey: res.caughtOut ? "触发守卫警报，空手被迫撤离！" : "空手离开遗迹密室",
                  bodyKey: "未搜寻任何遗迹秘宝便撤离，本次没有带回战利品。",
                  bodyParams: {},
                  cardName: null, mashupDrop: null, extraDrop: null, exploreLv: 0, exG: 0, exS: 0
                };
                renderRegion();
                finish(0, { cleared: false });
                return;
              }
              const expLv = Math.max(1, Math.min(3, journey.exploreLevels?.遗迹 || 1));
              if (!altarClaimed) {
                const gotGears = res.extraGears || 0;
                const gotStars = res.bonusStars || 0;
                materials.齿轮 += gotGears;
                if (gotStars > 0) addStars(gotStars);
                addGuideRegion("遗迹");
                const mashupDrop = found >= 2 ? (window.MASHUP_DATA?.grantDrop?.(journey, "遗迹") || null) : null;
                renderInventory(); renderGuide();
                phase = "result";
                resultState = {
                  titleKey: res.caughtOut ? "触发守卫警报，被迫撤离！" : "提前撤离遗迹密室",
                  bodyKey: "带走沿途搜获的齿轮 ×{gears}、星币 +{stars}（未夺取中央圣坛核心秘宝）。",
                  bodyParams: { gears: gotGears, stars: gotStars },
                  cardName: null, mashupDrop, extraDrop: null, exploreLv: 0, exG: 0, exS: 0
                };
                renderRegion();
                finish(gotStars, { cleared: !res.caughtOut && found >= 2 });
                return;
              }
              const exG = expLv >= 3 ? 2 : expLv >= 2 ? 1 : 0;
              const exS = expLv >= 2 ? (expLv - 1) : 0;
              const totalGears = 2 + (res?.extraGears || 0) + exG;
              const extraStars = (res?.bonusStars || 0) + exS;
              materials.齿轮 += totalGears;
              if (extraStars > 0) addStars(extraStars);
              const all = D.items.flatMap((x) => x.parts), unowned = all.filter((p) => !bag.some((b) => b.id === p.id));
              let bonusKey = "已拥有全部基础零件，额外获得 +2 星！", bonusParams = {};
              if (unowned.length) {
                const picked = unowned[Math.floor(Math.random() * unowned.length)];
                bag.push(picked);
                bonusKey = "并从遗迹宝箱带出零件：{emoji} {partName}！";
                bonusParams = { emoji: picked.emoji, partName: picked.name };
              } else {
                addStars(2);
              }
              addGuideRegion("遗迹");
              const bonusCard = grantTacticalCard();
              const mashupDrop = window.MASHUP_DATA?.grantDrop?.(journey, "遗迹") || null;
              const extraDrop = expLv >= 3 ? (window.MASHUP_DATA?.grantDrop?.(journey, "遗迹") || null) : null;
              journey.speciesShields = journey.speciesShields || { vineBuffer: 0, seaInsulator: 0, runePurifier: 0 };
              journey.speciesShields.runePurifier = Math.min(5, (journey.speciesShields.runePurifier || 0) + 1);
              renderInventory(); renderGuide();
              phase = "result";
              resultState = {
                titleKey: "遗迹石门开启！密室满载而归！",
                bodyKey: "带走齿轮 ×{gears}{starText}！{bonus}",
                bodyParams: {
                  gears: totalGears,
                  starText: extraStars > 0 ? t("、星币 +{n}", { n: extraStars }) : "",
                  bonus: t(bonusKey, resolveParams(bonusParams))
                },
                cardName: bonusCard.name,
                mashupDrop,
                extraDrop,
                shieldDrop: true,
                exploreLv: expLv >= 2 ? expLv : 0,
                exG,
                exS
              };
              renderRegion();
              finish(extraStars);
            }
          });
          setRegionView(rv);
        };
      } else if (phase === "active" && zone === "遗迹") {
        getRegionView()?.refreshLang?.();
      } else if (phase === "result" && resultState) {
        $("event-content").innerHTML =
          '<div class="result3d-backdrop">' +
            '<div class="result3d-sheet">' +
              '<div class="forest-season-badge">🏛️ ' + t("遗迹机关探索") + '</div>' +
              '<h3>' + t(resultState.titleKey) + '</h3>' +
              '<p>' + t(resultState.bodyKey, resolveParams(resultState.bodyParams)) + '</p>' +
              (resultState.cardName ? '<p class="progress-copy">🃏 ' + t("额外获赠策略卡：{card} ×1", { card: t(resultState.cardName) }) + '</p>' : "") +
              (resultState.exploreLv >= 2 ? '<p class="progress-copy">🧭 ' + t("遗迹探险 Lv.{lv} 加成：+{mat} 齿轮、+{stars} ★！", { lv: resultState.exploreLv, mat: resultState.exG, stars: resultState.exS }) + '</p>' : "") +
              (resultState.shieldDrop ? '<p class="progress-copy">🔶 ' + t("额外获赠特技防护盾：{name} ×1（防虫母强酸腐蚀）", { name: t("符文净蚀盾") }) + '</p>' : "") +
              (resultState.mashupDrop ? '<p class="progress-copy">🧪 ' + t("顺手搜集混搭材料：{emoji} {name} ×1", { emoji: resultState.mashupDrop.item.emoji, name: t(resultState.mashupDrop.item.name) }) + '</p>' : "") +
              (resultState.extraDrop ? '<p class="progress-copy">🧪 ' + t("Lv.3 额外搜集：{emoji} {name} ×1", { emoji: resultState.extraDrop.item.emoji, name: t(resultState.extraDrop.item.name) }) + '</p>' : "") +
            '</div>' +
          '</div>';
        $("finish-event").hidden = false; $("finish-event").disabled = false; $("finish-event").textContent = t(backLabel());
      }
    };
    setActiveEventRefresh(renderRegion);
    renderRegion();
  }

  function showExploreHub(ctx) {
    if (!window.FEATURE_PROGRESS.require(ctx, "explore")) return;
    const { $, t, sfx, getUnlockStage, setActiveEventRefresh } = ctx;
    const c = $("event-content");
    const renderExploreHub = () => {
      const ruinsOpen = getUnlockStage() >= 3;
      $("event-type").textContent = t("探险格");
      $("event-title").textContent = "🧭 " + t("海湾与遗迹探险入口");
      $("event-description").textContent = t("探险格到了！可直接出发前往海岸线寻宝或遗迹机关探险，玩家房屋随时点岛中央进入。");
      c.innerHTML =
        '<div class="goal-card"><b>🌊 ' + t("海岸潮汐寻宝") + '</b><p>' + t("退潮挖宝、邂逅冒烟暴躁闹钟与 5 件海洋环保清扫任务。") + '</p><button id="explore-coast-direct" class="primary-button">🌊 ' + t("前往海岸线") + '</button></div>' +
        '<div class="goal-card"><b>🏛️ ' + t("遗迹机关探索") + '</b><p>' + t(ruinsOpen ? "转动 5 座古代齿轮开启石门，带走齿轮 ×2 与稀有零件。" : "击退第 2 波外星舰后解锁遗迹机关深层探险！") + '</p><button id="explore-ruins-direct" class="item-choice" ' + (ruinsOpen ? "" : "disabled") + '>🏛️ ' + t(ruinsOpen ? "前往遗迹机关" : "需击退第 2 波解锁") + '</button></div>';
      $("finish-event").hidden = false; $("finish-event").disabled = false; $("finish-event").textContent = t("返回浮岛");
      $("explore-coast-direct").onclick = () => { sfx("click"); exploreRegion(ctx, "海岸"); };
      $("explore-ruins-direct")?.addEventListener("click", () => { if (ruinsOpen) { sfx("click"); exploreRegion(ctx, "遗迹"); } });
    };
    setActiveEventRefresh(renderExploreHub);
    renderExploreHub();
  }

  function showSalvageEvent(ctx) {
    const {
      $, t, sfx, sdk, D, J, getJourney, getBag, addStars,
      grantTacticalCard, renderInventory, board, tickJourney, saveGame, finish, setActiveEventRefresh
    } = ctx;
    const journey = getJourney();
    const bag = getBag();
    const M = window.MASHUP_DATA;
    M?.ensureStock?.(journey);
    const c = $("event-content");
    const card = $("event-card");
    card.classList.remove("is-fullscreen-3d", "is-workshop-3d");
    $("finish-event").hidden = true;

    let rewardSummary = null;

    const renderCamp = () => {
      $("event-type").textContent = t("星际悠闲营地");
      $("event-title").textContent = "🏕️ " + t("星际悠闲营地 · 补给小憩");
      $("event-description").textContent = t("选一种放松方式：进观测室撸猫观星补充精力，或直接开启营地补给盲盒满载而归！");

      if (rewardSummary) {
        c.innerHTML =
          '<div class="camp-reward-box">' +
            '<div class="camp-reward-icon">' + rewardSummary.icon + '</div>' +
            '<b>' + t(rewardSummary.titleKey) + '</b>' +
            '<p>' + rewardSummary.lines.join("<br>") + '</p>' +
            '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:8px">' +
              '<button type="button" id="camp-go-wreckage" class="primary-button">🔬 ' + t("前往基地工坊拆解残骸") + '</button>' +
            '</div>' +
          '</div>';
        $("finish-event").hidden = false;
        $("finish-event").disabled = false;
        $("finish-event").textContent = t("返回浮岛");
        $("camp-go-wreckage")?.addEventListener("click", () => {
          sfx("click");
          ctx.open("工坊关", 0, { initialTab: "wreckage" });
        });
        return;
      }

      c.innerHTML =
        '<div class="camp-choice-grid">' +
          '<button type="button" id="camp-leisure-btn" class="camp-card is-cozy">' +
            '<span class="camp-card-emoji">🐈🌌</span>' +
            '<b>' + t("撸猫观星小憩") + '</b>' +
            '<small>' + t("进入小猫与太阳系观测室放松（无需等待冷却）") + '</small>' +
            '<span class="camp-card-perk">+2 ⚡ ' + t("体力") + ' · +1 🃏 ' + t("战术卡") + ' · +1 🧪 ' + t("混搭材料") + '</span>' +
          '</button>' +
          '<button type="button" id="camp-mystery-btn" class="camp-card is-loot">' +
            '<span class="camp-card-emoji">🎁🛸</span>' +
            '<b>' + t("开启营地补给盲盒") + '</b>' +
            '<small>' + t("直接领取探索补给与拖曳回来的外星残骸舱") + '</small>' +
            '<span class="camp-card-perk">+2 ★ · +1 🛸 ' + t("残骸舱") + ' · +2 🧪 ' + t("混搭材料") + '</span>' +
          '</button>' +
        '</div>';

      $("camp-leisure-btn")?.addEventListener("click", () => {
        sfx("victory");
        sdk?.happytime?.();
        journey.energy = J.addEnergy(journey.energy, 2);
        const drop = M?.grantDrop?.(journey, Math.random() < 0.5 ? "scavenge-base" : "scavenge-attr");
        addStars(1);
        renderInventory();
        board();
        tickJourney();
        finish(1, { cleared: true });
        journey.restUntil = 0;
        journey.restPetted = false;
        saveGame();
        showRest(ctx);
        if (drop) {
          ctx.setBoardMessage?.("🐈 营地小憩获 +2⚡、+1★ 与「{item}」×1！", { item: drop.item.name });
        }
      });

      $("camp-mystery-btn")?.addEventListener("click", () => {
        sfx("victory");
        sdk?.happytime?.();
        const bDrop = M?.grantDrop?.(journey, "scavenge-base");
        const aDrop = M?.grantDrop?.(journey, "scavenge-attr");
        M?.addWreckagePods?.(journey, 1);
        const cardMeta = grantTacticalCard();
        addStars(2);
        const classicAll = D.items.flatMap((x) => x.parts);
        const unowned = classicAll.find((p) => !bag.some((b) => b.id === p.id));
        if (unowned) bag.push(unowned);
        const lines = [
          "✦ +2 " + t("星币") + " · 🃏 " + t(cardMeta.name) + " ×1",
          "🛸 " + t("外星残骸舱 ×1（可到工坊拆解稀有配件）"),
          bDrop ? bDrop.item.emoji + " " + t(bDrop.item.name) + " ×1" : "",
          aDrop ? aDrop.item.emoji + " " + t(aDrop.item.name) + " ×1" : "",
          unowned ? unowned.emoji + " " + t(unowned.name) + " ×1" : ""
        ].filter(Boolean);
        rewardSummary = { icon: "🎁", titleKey: "营地补给盲盒已开启！", lines };
        renderInventory();
        board();
        saveGame();
        finish(2, { cleared: true });
        renderCamp();
      });
    };

    setActiveEventRefresh(renderCamp);
    renderCamp();
  }

  function showQuizEvent(ctx, hooks) {
    const { $, t, sfx, getJourney, getStars, addStars, getLap, getPos, getChallengeCount, grantTacticalCard, finish, setActiveEventRefresh } = ctx;
    const { applyEventHeader, setTitleState, setDescState } = hooks;
    const journey = getJourney();
    const lap = getLap(), pos = getPos(), challengeCount = getChallengeCount();
    setTitleState({ key: "知识小挑战" });
    const allBank = window.GAME_QUIZ_BANK || [];
    const zhOnlyTypes = new Set(window.GAME_QUIZ_ZH_ONLY_TYPES || ["古诗", "成语接龙"]);
    const isEnQuiz = () => window.I18N?.getLang?.() === "en";
    const getActiveBank = () => (isEnQuiz() ? allBank.filter((item) => !zhOnlyTypes.has(item.type)) : allBank);
    const buildOrder = (bank, totalCount) => {
      const categories = [...new Set(bank.map((item) => item.type))];
      const startCategory = (lap + pos + challengeCount) % categories.length;
      return Array.from({ length: totalCount }, (_, offset) => {
        const type = categories[(startCategory + offset) % categories.length];
        const pool = bank.filter((item) => item.type === type);
        return pool[(lap + challengeCount + offset) % pool.length];
      });
    };
    const total = Math.min(2 + Math.floor((lap - 1) / 2), 4);
    let qindex = 0, score = 0, finished = false, skipped = false, quizFeedbackKey = "选一个答案", quizCardName = null;
    const order = buildOrder(getActiveBank(), total);
    let descKey = isEnQuiz()
      ? "题目涵盖猜谜、科普、简单数学、世界历史和生活常识。历史题可查看资料来源；题目已随游戏打包，可花 3 星跳过。"
      : "题目涵盖古诗、成语、猜谜、科普、简单数学、世界历史和生活常识。历史题可查看资料来源；题目已随游戏打包，可花 3 星跳过。";
    setDescState({ key: descKey });
    const skip = document.createElement("button");
    skip.className = "item-choice challenge-skip";
    $("event-card").appendChild(skip);

    function showQuestion() {
      if (isEnQuiz()) {
        const enPool = getActiveBank();
        const enFallback = buildOrder(enPool, total);
        for (let i = qindex; i < order.length; i++) {
          if (zhOnlyTypes.has(order[i]?.type)) order[i] = enFallback[i];
        }
        if (descKey.includes("古诗")) {
          descKey = "题目涵盖猜谜、科普、简单数学、世界历史和生活常识。历史题可查看资料来源；题目已随游戏打包，可花 3 星跳过。";
          setDescState({ key: descKey });
        }
      } else if (!descKey.includes("古诗")) {
        descKey = "题目涵盖古诗、成语、猜谜、科普、简单数学、世界历史和生活常识。历史题可查看资料来源；题目已随游戏打包，可花 3 星跳过。";
        setDescState({ key: descKey });
      }
      applyEventHeader();
      skip.textContent = t("用 3 颗星兑换通过");
      skip.disabled = finished;
      if (qindex >= total) {
        finished = true; skip.disabled = true;
        const reward = score + 1;
        $("event-content").innerHTML = '<div class="goal-card"><b>' + t("信号破译完成！") + '</b><p>' + t("答对 {score}/{total} 题，获得 +{reward} 星、下战敌舰初始护盾 -40%", { score, total, reward }) + (quizCardName ? ' · 🃏 ' + t("策略卡「{card}」×1", { card: t(quizCardName) }) : "") + '</p></div>';
        finish(reward);
        return;
      }
      const item = order[qindex];
      const source = item.source ? '<span class="quiz-source-text">' + t("📎 资料来源：{source}", { source: t(item.source) }) + '</span>' : "";
      $("event-content").innerHTML =
        '<div class="goal-card"><small>' + t(item.type) + ' · ' + t("第 {index}/{total} 题", { index: qindex + 1, total }) + '</small><p><b>' + t(item.q) + '</b></p>' + source + '</div>' +
        item.opts.map((v, i) => '<button class="item-choice quiz-answer" data-answer="' + i + '" ' + (finished ? "disabled" : "") + '>' + t(v) + '</button>').join("") +
        '<p id="quiz-feedback">' + t(quizFeedbackKey) + '</p>' +
        (skipped ? '<p class="progress-copy">' + t("已花费 3 星跳过本关，不领取答题奖励。") + '</p>' : "");

      $("event-content").querySelectorAll("[data-answer]").forEach((btn) => btn.onclick = () => {
        if (finished) return;
        if (Number(btn.dataset.answer) === item.ans) {
          score++; qindex++; quizFeedbackKey = "选一个答案";
          if (qindex >= total) {
            sfx("victory"); addStars(score + 1);
            journey.buffs.bossShieldBreak = Math.max(journey.buffs.bossShieldBreak || 0, 0.4);
            quizCardName = grantTacticalCard(score >= total ? "overdrive" : "repair").name;
          } else {
            sfx("assemble");
          }
          showQuestion();
        } else {
          sfx("error");
          quizFeedbackKey = "再想想，可以重选；需要时可用星星跳过。";
          $("quiz-feedback").textContent = t(quizFeedbackKey);
        }
      });
    }
    skip.onclick = () => {
      if (finished) return;
      if (getStars() < 3) { sfx("error"); setDescState({ key: "星星不足：跳过需要 3 颗星。" }); applyEventHeader(); return; }
      sfx("click");
      addStars(-3); finished = true; skipped = true;
      showQuestion(); finish(0, { cleared: true, skipped: true }); skip.disabled = true;
    };
    setActiveEventRefresh(showQuestion);
    showQuestion();
  }

  function showChallengeEvent(ctx, hooks, opts = {}) {
    const {
      $, t, sfx, sdk, getJourney, getTools, getStars, addStars, getLap, incChallengeCount,
      setGuideUsedTool, renderInventory, renderGuide, grantTacticalCard, saveGame, finish, setActiveEventRefresh
    } = ctx;
    const { applyEventHeader, setTitleState, setDescState } = hooks;
    const journey = getJourney();
    const tools = getTools();
    const lap = getLap();
    const floorNum = ctx.getActiveFloorNum?.() || journey.currentFloor || 0;
    const planetId = journey.activePlanetId || 1;
    const gateModes = [1, 2, 3];
    const mode = opts.forceMode != null
      ? opts.forceMode
      : (opts.gatePuzzleOnly
        ? gateModes[(planetId * 7 + (floorNum || 1)) % gateModes.length]
        : (floorNum > 0 ? (planetId * 5 + floorNum) % 4 : (incChallengeCount() % 4)));
    const level = lap;
    const labels = ["找不同", "收纳整理", "零件消除", "点亮电路"];
    const titleKey = labels[mode];
    setTitleState({ key: "{title} · Lv.{level}", params: { title: titleKey, level } });
    setDescState({ key: "挑战随天层升级。已到达第 {lap} 天域；可以重玩旧等级，也可以花 3 星跳过且不领取通关奖励。", params: { lap } });
    const skip = document.createElement("button");
    skip.className = "item-choice challenge-skip";
    $("event-card").insertBefore(skip, $("event-content"));
    let completed = false, skippedChallenge = false, winReward = 0, renderModeUI = () => {};

    function refreshChallengeChrome() {
      setTitleState({ key: "{title} · Lv.{level}", params: { title: titleKey, level } });
      skip.textContent = t("用 3 颗星跳过（不领奖励）");
      skip.disabled = completed;
      applyEventHeader();
    }
    function lockChallenge() { $("event-content").querySelectorAll("button").forEach((button) => button.disabled = true); }
    function win(reward, extraOpts = null) {
      if (completed) return;
      sfx("victory");
      sdk?.happytime?.();
      completed = true; winReward = reward; addStars(reward);
      const cardMeta = grantTacticalCard(mode % 2 === 0 ? "overdrive" : "shield");
      if (extraOpts?.synergyBonus) grantTacticalCard();
      let buffNote = "";
      if (mode % 2 === 0) {
        journey.buffs.challengeShield = Math.min(16, (journey.buffs.challengeShield || 0) + 8);
        buffNote = t("下战开局护盾 +8");
      } else {
        journey.buffs.firstStrikeCrit = true;
        buffNote = t("下战首击必暴击 1.5 倍");
      }
      skip.disabled = true; lockChallenge();
      $("event-content").insertAdjacentHTML("beforeend", '<p class="progress-copy">' + t("战舰校准完成！+{reward} 星 · {buff} · 策略卡「{card}」×1", { reward, buff: buffNote, card: t(cardMeta.name) }) + (extraOpts?.synergyBonus ? ' · ✨ ' + t("联动额外 +1 策略卡") : "") + '</p>');
      finish(reward);
    }
    skip.onclick = () => {
      if (completed) return;
      if (getStars() < 3) { sfx("error"); setDescState({ key: "星星不足：挑战关跳过需要 3 颗星。" }); applyEventHeader(); return; }
      sfx("click");
      addStars(-3); completed = true; skippedChallenge = true; skip.disabled = true; lockChallenge();
      $("event-content").insertAdjacentHTML("afterbegin", '<p class="progress-copy">' + t("已花费 3 星跳过，本关不领取挑战奖励。") + '</p>');
      saveGame(); finish(0, { cleared: true, skipped: true });
    };
    function appendRetryBar() {
      $("event-card").querySelectorAll(".replay-levels").forEach((element) => element.remove());
      $("event-card").insertAdjacentHTML("beforeend", '<div class="replay-levels"><button class="item-choice" id="retry-challenge-btn">🔄 ' + t("重试本关") + '</button></div>');
      $("retry-challenge-btn")?.addEventListener("click", () => { completed = false; skippedChallenge = false; winReward = 0; startGame(); });
    }

    function startGame() {
      completed = false; skippedChallenge = false; winReward = 0; skip.disabled = false; $("finish-event").hidden = true;
      setDescState({ key: "挑战随圈数升级（第 {lap} 圈）；通关强化战前校准增益，也可花 3 星跳过。", params: { lap } });
      if (mode === 0) {
        let diffCtrl = null;
        renderModeUI = () => { refreshChallengeChrome(); if (diffCtrl) diffCtrl.refreshLang(); };
        refreshChallengeChrome();
        diffCtrl = window.CHALLENGE_GAMES?.mountSpotDiff({
          container: $("event-content"),
          level,
          getStars,
          getMagnifiers: () => tools.magnifier,
          onUseMagnifier: () => {
            if (tools.magnifier > 0) {
              tools.magnifier--; setGuideUsedTool(true); renderInventory(); renderGuide();
              return true;
            }
            if (getStars() >= 2) {
              addStars(-2); renderInventory(); saveGame();
              return true;
            }
            return false;
          },
          onWin: (rw) => win(rw),
          onFail: () => lockChallenge()
        });
        appendRetryBar();
      } else if (mode === 1) {
        let packCtrl = null;
        renderModeUI = () => { refreshChallengeChrome(); if (packCtrl) packCtrl.refreshLang(); };
        refreshChallengeChrome();
        packCtrl = window.CHALLENGE_GAMES?.mountPackingPuzzle({
          container: $("event-content"),
          level,
          onWin: (res) => win(res.reward, { synergyBonus: res.synergyBonus })
        });
        appendRetryBar();
      } else if (mode === 2) {
        let m3Ctrl = null;
        renderModeUI = () => { refreshChallengeChrome(); if (m3Ctrl) m3Ctrl.refreshLang(); };
        refreshChallengeChrome();
        m3Ctrl = window.CHALLENGE_GAMES?.mountMatchThree({
          container: $("event-content"),
          level,
          onWin: (rw) => win(rw)
        });
        appendRetryBar();
      } else {
        const count = 5, switches = Array.from({ length: count }, (_, i) => i).sort(() => Math.random() - 0.5).slice(0, Math.min(2 + Math.floor(level / 2), 4));
        const lights = Array(count).fill(false), toggle = (index) => { for (const i of [index - 1, index, index + 1]) if (i >= 0 && i < count) lights[i] = !lights[i]; };
        switches.forEach(toggle); const limit = switches.length + 2; let moves = 0;
        renderModeUI = () => {
          refreshChallengeChrome();
          const complete = lights.every((x) => !x);
          $("event-content").innerHTML =
            (skippedChallenge ? '<p class="progress-copy">' + t("已花费 3 星跳过，本关不领取挑战奖励。") + '</p>' : "") +
            '<div class="goal-card"><b>' + t("关闭全部警示灯") + '</b><p>' + t("按一个开关，会同时切换它和左右相邻的灯。请在 {limit} 步内关闭所有灯。", { limit }) + '</p><div class="circuit-row">' + lights.map((on, i) => '<button class="circuit-switch ' + (on ? "is-on" : "") + '" data-circuit="' + i + '" ' + (complete || moves >= limit || completed ? "disabled" : "") + ' aria-label="' + t("第{index}个开关，灯{state}", { index: i + 1, state: t(on ? "亮" : "灭") }) + '">' + (on ? "💡" : "⚫") + '</button>').join("") + '</div><p>' + (moves >= limit && !complete ? t("步数用完，可重试或跳过。") : t("已使用 {moves}/{limit} 步", { moves, limit })) + '</p></div>' +
            (winReward ? '<p class="progress-copy">' + t("挑战完成，获得 +{reward} 星！", { reward: winReward }) + '</p>' : "");
          $("event-content").querySelectorAll("[data-circuit]").forEach((button) => button.onclick = () => {
            if (completed || moves >= limit) return;
            sfx("click");
            toggle(Number(button.dataset.circuit)); moves++; renderModeUI();
            if (lights.every((x) => !x)) win(3 + Math.floor(level / 2));
          });
          appendRetryBar();
        };
      }
      setActiveEventRefresh(renderModeUI);
      renderModeUI();
    }
    startGame();
  }

  function showEncounterEvent(ctx, hooks) {
    const {
      $, t, sfx, sdk, C, D, resolveParams, getJourney, getMaterials, getBag, getStars, addStars,
      grantTacticalCard, setDiscoveryState, refreshDiscoveryText, renderInventory, board, finish, setActiveEventRefresh
    } = ctx;
    const { applyEventHeader, setTitleState, setDescState, zone } = hooks;
    const journey = getJourney();
    const materials = getMaterials();
    const bag = getBag();
    const shipPartsMeta = C.SHIP_PARTS_META;
    const c = $("event-content");
    const event = Math.floor(Math.random() * 5);

    if (event === 0) {
      const all = D.items.flatMap((x) => x.parts), p = all[Math.floor(Math.random() * all.length)];
      if (!bag.some((x) => x.id === p.id)) bag.push(p);
      sfx("assemble");
      setTitleState({ key: "旅行者的零件箱" });
      setDescState({ key: "旅行者送来组件：{emoji} {partName}，已加入背包。", params: { emoji: p.emoji, partName: p.name } });
      setActiveEventRefresh(applyEventHeader);
      applyEventHeader();
    } else if (event === 1) {
      sfx("victory");
      sdk?.happytime?.();
      addStars(2);
      setTitleState({ key: "幸运发现" });
      setDescState({ key: "你捡到两颗星星，奖励 +2 星。" });
      setActiveEventRefresh(applyEventHeader);
      applyEventHeader();
    } else if (event === 2) {
      sfx("click");
      const bonusCard = grantTacticalCard();
      setTitleState({ key: "配方线索" });
      setDescState({ key: "线索：把灯具组件和收音机核心组合，可造出放声音的灯。额外送你 1 张「{card}」！", params: { card: bonusCard.name } });
      setDiscoveryState({ key: "线索：灯具组件 + 收音机核心" });
      refreshDiscoveryText();
      setActiveEventRefresh(applyEventHeader);
      applyEventHeader();
    } else {
      const item = ({ 森林: "导线", 海岸: "导线", 遗迹: "齿轮" })[zone];
      setTitleState({ key: event === 3 ? "星际黑市交易站" : "漂流战备补给箱" });
      setDescState({ key: event === 3 ? "星际商人携带稀缺战备品路过，支持用星币救急！" : "补给箱里装满战备物资，可带走免费物资或花星币兑换战术卡与飞船核心。" });
      let resolved = false, statusState = null;
      const renderEncounter = () => {
        applyEventHeader();
        const stars = getStars();
        const starBtnText = event === 3 ? t("领取 1 星路费") : t("领取 2 星");
        const matBtnText = event === 3 ? t("2 星换 {item} ×2", { item: t(item) }) : t("领取 {item} ×2", { item: t(item) });
        const repairBtn = journey.islandIntegrity < 100
          ? '<button class="item-choice" id="encounter-repair" ' + (resolved || stars < 4 ? "disabled" : "") + '>🛠️ ' + t("4 星雇无人机修岛 +30%") + '</button>'
          : '<button class="item-choice" id="encounter-overdrive" ' + (resolved || stars < 3 ? "disabled" : "") + '>⚡ ' + t("3 星买过载卡 ×1") + '</button>';
        const partBtn = '<button class="item-choice" id="encounter-part" ' + (resolved || stars < 5 ? "disabled" : "") + '>🔫 ' + t("5 星购随机飞船配件 ×1") + '</button>';
        c.innerHTML = '<div class="goal-card"><b>' + t("只能选择一项") + '</b><div class="region-puzzle">' +
          '<button class="item-choice" id="encounter-stars" ' + (resolved ? "disabled" : "") + '>' + starBtnText + '</button>' +
          '<button class="item-choice" id="encounter-material" ' + (resolved ? "disabled" : "") + '>' + matBtnText + '</button>' +
          repairBtn + partBtn +
          '</div><p id="encounter-status">' + (statusState ? t(statusState.key, resolveParams(statusState.params)) : "") + '</p></div>';
        const resolve = () => { resolved = true; c.querySelectorAll("button").forEach((b) => b.disabled = true); renderInventory(); board(); finish(); };
        $("encounter-stars").onclick = () => {
          if (resolved) return;
          sfx("victory");
          addStars(event === 3 ? 1 : 2);
          statusState = { key: "星币已放入背包。" };
          $("encounter-status").textContent = t(statusState.key);
          resolve();
        };
        $("encounter-material").onclick = () => {
          if (resolved) return;
          if (event === 3 && getStars() < 2) {
            sfx("error");
            statusState = { key: "星币不足，可以选择领取星币。" };
            $("encounter-status").textContent = t(statusState.key);
            return;
          }
          sfx("assemble");
          if (event === 3) addStars(-2);
          materials[item] += 2;
          statusState = { key: "获得 {item} ×2。", params: { item } };
          $("encounter-status").textContent = t(statusState.key, resolveParams(statusState.params));
          resolve();
        };
        $("encounter-repair")?.addEventListener("click", () => {
          if (resolved || getStars() < 4) return;
          sfx("victory");
          addStars(-4);
          journey.islandIntegrity = Math.min(100, journey.islandIntegrity + 30);
          statusState = { key: "无人机抢修完成！浮岛完好度升至 {pct}%。", params: { pct: journey.islandIntegrity } };
          $("encounter-status").textContent = t(statusState.key, resolveParams(statusState.params));
          resolve();
        });
        $("encounter-overdrive")?.addEventListener("click", () => {
          if (resolved || getStars() < 3) return;
          sfx("assemble");
          addStars(-3);
          grantTacticalCard("overdrive");
          statusState = { key: "购买成功！获得战术卡「过载卡」×1。" };
          $("encounter-status").textContent = t(statusState.key);
          resolve();
        });
        $("encounter-part")?.addEventListener("click", () => {
          if (resolved || getStars() < 5) return;
          sfx("victory");
          addStars(-5);
          const pKeys = Object.keys(journey.shipParts);
          const pk = pKeys[Math.floor(Math.random() * pKeys.length)];
          journey.shipParts[pk]++;
          statusState = { key: "黑市采购成功！获得 {partName} ×1。", params: { partName: shipPartsMeta[pk].name } };
          $("encounter-status").textContent = t(statusState.key, resolveParams(statusState.params));
          resolve();
        });
      };
      setActiveEventRefresh(renderEncounter);
      renderEncounter();
    }
    if (event < 3) finish(event === 1 ? 2 : 0);
  }

  function showFaultEvent(ctx, hooks) {
    const {
      $, sfx, D, getJourney, getTools, getBag, getLap, addStars, setGuideUsedTool,
      setNextRollPenalty, advanceThreatAfterTurn, renderTacticalCards, renderInventory,
      renderGuide, board, finish, setPendingIslandEffect, setActiveEventRefresh, setFaultView
    } = ctx;
    const { applyEventHeader, setTitleState, setDescState } = hooks;
    const journey = getJourney();
    const tools = getTools();
    const bag = getBag();
    const c = $("event-content");

    setTitleState({ key: "浮岛电网危机" });
    setDescState({ key: "用不交叉的同色导线连通所有电路，即可修复浮岛 +10% 并领星币奖励！" });
    const pushBackAlien = () => {
      journey.islandIntegrity = Math.min(100, journey.islandIntegrity + 10);
      setPendingIslandEffect("shield-push");
      board();
    };
    const wireFixSuccess = () => {
      sfx("victory");
      addStars(1);
      pushBackAlien();
      finish(1);
    };
    applyEventHeader();
    const fv = window.CHALLENGE_GAMES?.mountFaultWiring({
      container: c,
      level: journey.threat?.wave || getLap(),
      repairKitCount: tools.repairKit,
      getStars,
      hasShield: !!journey.buffs.glitchGuard,
      hasFlame: !!journey.buffs.flameShield,
      onFixed: () => wireFixSuccess(),
      onUseShield: () => {
        if (!journey.buffs.glitchGuard) return null;
        journey.buffs.glitchGuard = false;
        renderTacticalCards();
        wireFixSuccess();
        return { key: "护盾卡抵消了短路故障！浮岛 +10% 并将外星舰逼退 1 步。" };
      },
      onUseFlame: () => {
        if (!journey.buffs.flameShield) return null;
        journey.buffs.flameShield = false;
        wireFixSuccess();
        return { key: "喷火扇烧穿短路点！浮岛 +10% 并将外星舰逼退 1 步。" };
      },
      onUseRepairKit: () => {
        if (tools.repairKit > 0) {
          tools.repairKit--; setGuideUsedTool(true); renderInventory(); renderGuide();
          wireFixSuccess();
          return { key: "维修包快速修复完成！浮岛 +10% 并将外星舰逼退 1 步。" };
        }
        if (getStars() >= 2) {
          addStars(-2); renderInventory();
          wireFixSuccess();
          return { key: "已消耗 2★ 星币应急抢修！浮岛 +10% 并将外星舰逼退 1 步。" };
        }
        return null;
      },
      onBypass: () => {
        sfx("error");
        const all = D.items.flatMap((item) => item.parts), part = all[Math.floor(Math.random() * all.length)];
        if (!bag.some((item) => item.id === part.id)) bag.push(part);
        setNextRollPenalty(1);
        advanceThreatAfterTurn();
        board();
        finish();
        return { key: "已绕过故障获 {partName}；但电网波动使外星舰提前逼近 1 步！", params: { partName: part.name } };
      }
    });
    setFaultView(fv);
    setActiveEventRefresh(() => {
      applyEventHeader();
      fv?.refreshLang?.();
    });
  }

  function showHomeDiceArcade(ctx) {
    if (!window.FEATURE_PROGRESS.require(ctx, "arcade")) return;
    window.FEATURE_PROGRESS.enter("arcade");
    const {
      $, t, sfx, sdk, resolveParams, getJourney, getStars, addStars,
      renderInventory, renderTacticalCards, board, saveGame,
      setActiveFloorNum, setActiveEventRefresh, open
    } = ctx;
    const journey = getJourney();
    setActiveFloorNum?.(0);
    const card = $("event-card");
    card.hidden = false;
    card.dataset.kind = "幸运骰子";
    card.classList.remove("is-fullscreen-3d", "is-workshop-3d");
    card.querySelectorAll(".challenge-skip,.replay-levels").forEach((el) => el.remove());

    let rolling = false;
    let lastOutcome = null;

    const buildHooks = () => {
      let titleState = { key: "幸运骰子角" };
      let descState = { key: "" };
      const applyEventHeader = () => {
        $("event-type").textContent = t("家园 · 幸运骰子彩蛋");
        $("event-title").textContent = t(titleState.key, resolveParams(titleState.params));
        $("event-description").textContent = descState.key ? t(descState.key, resolveParams(descState.params)) : "";
      };
      return {
        applyEventHeader,
        setTitleState: (next) => { titleState = next; },
        setDescState: (next) => { descState = next; },
        zone: "家园"
      };
    };

    const launchMiniEvent = (face) => {
      card.querySelectorAll(".challenge-skip,.replay-levels").forEach((el) => el.remove());
      const hooks = buildHooks();
      if (face === 2) {
        showQuizEvent(ctx, hooks);
      } else if (face === 3) {
        showChallengeEvent(ctx, hooks, { forceMode: 0 });
      } else if (face === 4) {
        showEncounterEvent(ctx, hooks);
      } else if (face === 5) {
        journey.restUntil = 0;
        journey.restPetted = false;
        showRest(ctx);
      }
    };

    const renderArcade = () => {
      $("event-type").textContent = t("家园 · 幸运骰子彩蛋");
      $("event-title").textContent = t("幸运骰子角");
      $("event-description").textContent = t("1 点小惩罚、2～5 点随机彩蛋关卡（问答/找不同/星际黑市/太阳系小憩）、6 点暴击大奖！");
      const freeRolls = Math.max(0, journey.freeDiceRolls || 0);
      const canRoll = !rolling && (freeRolls > 0 || getStars() >= 2);
      const face = journey.lastDie || 1;
      const rotations = { 1: "rotateX(0deg) rotateY(0deg)", 2: "rotateX(0deg) rotateY(-90deg)", 3: "rotateX(0deg) rotateY(-180deg)", 4: "rotateX(0deg) rotateY(90deg)", 5: "rotateX(-90deg) rotateY(0deg)", 6: "rotateX(90deg) rotateY(0deg)" };

      $("event-content").innerHTML =
        '<div class="dice-arcade-panel">' +
          '<div class="dice-arcade-stage-wrap">' +
            '<div class="dice-stage" aria-label="' + t("骰子点数：{face}", { face }) + '" role="img">' +
              '<div id="dice-cube" class="dice-cube' + (rolling ? ' is-rolling' : '') + '" data-face="' + face + '" style="--die-rotation:' + (rotations[face] || rotations[1]) + '">' +
                '<div class="dice-face face-1" data-pips="1">●</div><div class="dice-face face-2" data-pips="2">●<br>●</div>' +
                '<div class="dice-face face-3" data-pips="3">●<br>●<br>●</div><div class="dice-face face-4" data-pips="4">● ●<br>● ●</div>' +
                '<div class="dice-face face-5" data-pips="5">● ●<br>●<br>● ●</div><div class="dice-face face-6" data-pips="6">● ●<br>● ●<br>● ●</div>' +
              '</div>' +
            '</div>' +
            '<div class="dice-arcade-odds">' +
              '<span>1️⃣ ' + t("回退惩罚") + '</span><span>2️⃣ ' + t("趣味问答") + '</span><span>3️⃣ ' + t("精密找不同") + '</span>' +
              '<span>4️⃣ ' + t("星际奇遇") + '</span><span>5️⃣ ' + t("猫咪太阳系") + '</span><span>6️⃣ ' + t("暴击大礼包") + '</span>' +
            '</div>' +
          '</div>' +
          '<p class="progress-copy" style="text-align:center;margin:4px 0 8px">' + t("规则：每推进 3 层或击败首领 +1 次免费（上限 5 次）；用完后花 2★ 星币继续摇（不扣体力）· 当前星币：✦{stars}", { stars: getStars() }) + '</p>' +
          (lastOutcome ? '<div class="goal-card dice-arcade-outcome"><b>' + t(lastOutcome.titleKey, resolveParams(lastOutcome.params)) + '</b><p>' + t(lastOutcome.descKey, resolveParams(lastOutcome.params)) + '</p>' + (lastOutcome.launchFace ? '<button type="button" id="dice-enter-easter" class="primary-button" style="margin-top:8px">✨ ' + t("立即进入彩蛋场景") + '</button>' : '') + '</div>' : '') +
          '<div class="dice-arcade-actions">' +
            '<button type="button" id="dice-arcade-roll" class="primary-button" ' + (canRoll ? '' : 'disabled') + '>🎲 ' + t(freeRolls > 0 ? "免费摇幸运骰（剩 {rolls} 次）" : "花 2★ 摇幸运骰", { rolls: freeRolls }) + '</button>' +
          '</div>' +
        '</div>';

      $("finish-event").hidden = false;
      $("finish-event").disabled = false;
      $("finish-event").textContent = t(ctx.getReturnBaseTab?.() ? "返回基地" : "返回浮岛");

      $("dice-enter-easter")?.addEventListener("click", () => {
        if (!lastOutcome?.launchFace) return;
        sfx("click");
        launchMiniEvent(lastOutcome.launchFace);
      });
      $("dice-arcade-roll")?.addEventListener("click", () => {
        if (rolling) return;
        const curFree = Math.max(0, journey.freeDiceRolls || 0);
        if (curFree > 0) {
          journey.freeDiceRolls = curFree - 1;
        } else if (getStars() >= 2) {
          addStars(-2);
        } else {
          sfx("error");
          return;
        }
        rolling = true;
        lastOutcome = null;
        sfx("dice");
        renderArcade();
        setTimeout(() => {
          const rolled = 1 + Math.floor(Math.random() * 6);
          journey.lastDie = rolled;
          rolling = false;
          if (rolled === 1) {
            if (journey.buffs.glitchGuard) {
              journey.buffs.glitchGuard = false;
              addStars(3);
              renderTacticalCards();
              sfx("shield");
              lastOutcome = {
                titleKey: "🎲 掷出 1 点 · 护盾反击！",
                descKey: "护盾卡自动抵消了回退惩罚，并反赚 +3 ★！",
                params: {}
              };
            } else {
              const lost = Math.min(2, getStars());
              if (lost > 0) addStars(-lost);
              journey.currentFloor = Math.max(1, (journey.currentFloor || 1) - 1);
              journey.teleportTickets = (journey.teleportTickets || 0) + 1;
              sfx("error");
              lastOutcome = {
                titleKey: "🎲 掷出 1 点 · 淘气回退",
                descKey: "遭遇小小重力乱流，扣 {lost} ★ 并落回第 {floor} 层，附赠 +1 🌀 任意传送翼安慰奖！",
                params: { lost, floor: journey.currentFloor }
              };
            }
          } else if (rolled === 6) {
            addStars(6);
            journey.teleportTickets = (journey.teleportTickets || 0) + 1;
            const partKeys = ["plasmaCore", "titaniumPlate", "warpCoil", "alloyBeam"];
            const pickedKey = partKeys[Math.floor(Math.random() * partKeys.length)];
            journey.shipParts[pickedKey] = (journey.shipParts[pickedKey] || 0) + 1;
            const pickedName = ctx.C?.SHIP_PARTS_META?.[pickedKey]?.name || "飞船配件";
            sfx("victory");
            sdk?.happytime?.();
            lastOutcome = {
              titleKey: "🎲 掷出 6 点 · 超级大暴击！",
              descKey: "喜获 +6 ★、+1 🌀 任意传送翼与随机飞船配件「{part}」×1！",
              params: { part: pickedName }
            };
          } else {
            const labelsByFace = {
              2: { t: "🎲 掷出 2 点 · 太空知识屋", d: "抽中趣味冷知识问答，答对即可领取星币与减盾增益！" },
              3: { t: "🎲 掷出 3 点 · 精密找不同", d: "抽中双图找不同观察关卡，找出异常赢取高额星币！" },
              4: { t: "🎲 掷出 4 点 · 星际黑市", d: "偶遇漫游星际黑市商船与神秘奇遇！" },
              5: { t: "🎲 掷出 5 点 · 云端太阳系小憩", d: "进入小猫与行星仪观测室，免等待立即撸猫与探索星空！" }
            };
            sfx("assemble");
            lastOutcome = {
              titleKey: labelsByFace[rolled].t,
              descKey: labelsByFace[rolled].d,
              params: {},
              launchFace: rolled
            };
          }
          renderInventory();
          board();
          saveGame();
          renderArcade();
        }, 560);
      });
    };

    setActiveEventRefresh(renderArcade);
    renderArcade();
  }

  window.TILE_EVENTS = Object.freeze({
    showRest,
    showForest,
    exploreRegion,
    showExploreHub,
    showSalvageEvent,
    showQuizEvent,
    showChallengeEvent,
    showEncounterEvent,
    showFaultEvent,
    showHomeDiceArcade
  });
})();
