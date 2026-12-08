/* Modular Workshop (Mashup Lab & Tools) and Shipyard / Alien Boss Battle Hub. */
(() => {
  function showWorkshop(ctx, applyEventHeader, descState, setDescState, opts = {}) {
    const {
      $, t, sfx, sdk, C, D, J, resolveParams,
      getJourney, getMaterials, getTools, getBag, getDiscoveries, getShipUnlocked, getShipLoadout,
      getStars, addStars, getResCount, spendResCost, formatMissingCost, setGuideCraftedTool, refreshDiscoveryText, setDiscoveryState,
      getUnlockStage, formatCost, grantTacticalCard, renderInventory, renderCodex, renderGuide,
      tickJourney, saveGame, finish, setActiveEventRefresh, runLeap, setMashupStage, getMashupStage,
      setBoardMessage, getIdleBoardHint, setPendingIslandEffect
    } = ctx;

    const journey = getJourney();
    const materials = getMaterials();
    const tools = getTools();
    const bag = getBag();
    const discoveries = getDiscoveries();
    const shipUnlocked = getShipUnlocked();
    const shipLoadout = getShipLoadout();
    const shipModules = C.SHIP_MODULES;
    const recipes = C.RECIPE_CATALOG;

    setDescState({ key: "从旅途背包选择配方，检查材料是否齐全；奇葩混搭可永久解锁飞船武器或外挂！" });
    const toolRecipes = [
      { id: "magnifier", name: "放大镜", emoji: "🔍", cost: { 导线: 1, 齿轮: 1 }, description: "找不同关中揭示一处差异" },
      { id: "repairKit", name: "维修包", emoji: "🧰", cost: { 木料: 1, 齿轮: 1 }, description: "故障格中快速修复并获得 +1 星" }
    ];
    let toolStatusState = { key: "材料足够时即可制作；也可以保留材料。" };
    let scrapState = { used: false, disabled: false, key: "翻找废料：找一个尚未收集的零件", params: null };
    const craftedNow = new Set();
    const M = window.MASHUP_DATA;
    M?.ensureStock?.(journey);
    const getPairStock = (iId = mashupItemId, pId = mashupPartId) => ({
      baseCount: M?.getStock?.(journey, "base", iId) ?? 0,
      attrCount: M?.getStock?.(journey, "attr", pId) ?? 0
    });
    let mashupItemId = (M?.baseItems?.find((it) => (M.getStock(journey, "base", it.id) > 0)) || M?.baseItems?.[0])?.id || "fan";
    let mashupPartId = (M?.attrParts?.find((pt) => (M.getStock(journey, "attr", pt.id) > 0)) || M?.attrParts?.[0])?.id || "chili";
    let mashupResult = null;
    let extraCraftMsg = null;
    let inWreckageSalvage = false;

    function applyMashupReward(res) {
      if (res.isEasterEgg) {
        const egg = res.egg;
        const firstTime = !journey.mashupBadges.includes(egg.id);
        const mod = shipModules.find(m => m.mashupId === egg.id);
        let unlockedEquip = null;
        if (firstTime) {
          journey.mashupBadges.push(egg.id);
          discoveries.add(egg.id);
          if (mod) {
            shipUnlocked.add(mod.id);
            if (mod.slot === "外挂" && !shipLoadout.外挂) shipLoadout.外挂 = mod.id;
            unlockedEquip = mod;
          }
          if (egg.buff === "flameShield") journey.buffs.flameShield = true;
          else if (egg.buff === "leap") journey.buffs.pendingLeap = egg.leapSteps || 4;
          else if (egg.buff === "jumpBoost") { journey.buffs.rollBonus += 2; journey.buffs.glitchGuard = true; }
          else if (egg.buff === "stars") { addStars(4); journey.energy = J.addEnergy(journey.energy, 3); }
          else if (egg.buff === "loot") { materials.导线 += 2; materials.齿轮 += 1; }
          else if (egg.buff === "frostArmor") journey.buffs.frostArmor = true;
          else if (egg.buff === "energy") { journey.energy = J.addEnergy(journey.energy, 6); addStars(2); }
          else if (egg.buff === "hotMic") { addStars(3); journey.energy = J.addEnergy(journey.energy, 2); }
          else if (egg.buff === "fridgeArmor") { addStars(2); journey.buffs.frostArmor = true; }
        } else {
          if (mod) shipUnlocked.add(mod.id);
          journey.buffs.overchargeAtk = Math.max(journey.buffs.overchargeAtk || 0, 4);
          grantTacticalCard();
        }
        refreshDiscoveryText();
        renderInventory();
        tickJourney();
        sfx("victory");
        sdk?.happytime?.();
        return { grantedFallback: false, firstTime, unlockedEquip };
      }
      const grantedFallback = true;
      journey.buffs.rollBonus += 1;
      grantTacticalCard();
      saveGame();
      sfx("assemble");
      return { grantedFallback, firstTime: false, unlockedEquip: null };
    }

    function mashupLabMarkup() {
      if (!M) return "";
      M.ensureStock(journey);
      const curPair = getPairStock();
      const canFuse = curPair.baseCount >= 1 && curPair.attrCount >= 1;
      let revealHtml = "";
      if (mashupResult) {
        if (mashupResult.isEasterEgg) {
          const egg = mashupResult.egg;
          const equipTip = mashupResult.unlockedEquip
            ? '<p class="progress-copy">🚀 ' + t("已收录至飞船工坊【{slot}】：{name}，快去装配出战！", { slot: t(mashupResult.unlockedEquip.slot), name: t(mashupResult.unlockedEquip.name) }) + '</p>'
            : "";
          const repeatTip = !mashupResult.firstTime
            ? '<p class="progress-copy">🔥 ' + t("已拥有该发明！本次重复加工转化为武器过载充能（下战火力 +4）并获策略卡 ×1。") + '</p>'
            : "";
          revealHtml =
            '<div id="mashup-result" class="mashup-reveal is-egg ' + mashupResult.fx + '">' +
              '<b>🎉 ' + t(mashupResult.firstTime ? "隐藏彩蛋首次解锁！" : "奇葩神器二次过载！") + ' · ' + egg.emoji + ' ' + t(egg.name) + '</b>' +
              '<div><span class="mashup-badge">🏅 ' + t("限定勋章：{badge}", { badge: t(egg.badge) }) + '</span></div>' +
              '<p>' + t(egg.desc) + '</p>' +
              equipTip +
              repeatTip +
              (mashupResult.firstTime && egg.buff === "leap" ? '<button id="launch-leap-btn" class="primary-button">🚀 ' + t("立即发射飞跃 {steps} 格", { steps: egg.leapSteps || 4 }) + '</button>' : "") +
            '</div>';
        } else {
          const comboName = t("{adj}{item}", { adj: t(mashupResult.part.adj), item: t(mashupResult.item.name) });
          const rewardNote = t("奇葩脑洞正反馈：获得策略卡 ×1，下次掷骰点数 +1！");
          revealHtml =
            '<div id="mashup-result" class="mashup-reveal is-fallback ' + mashupResult.fx + '">' +
              '<b>✨ ' + t("奇葩发明诞生！") + ' · ' + mashupResult.item.emoji + mashupResult.part.emoji + ' ' + comboName + '</b>' +
              '<p>' + t("把「{action}」与「{attr}」硬凑在一起竟然意外能用！", { action: t(mashupResult.item.action), attr: t(mashupResult.part.attr) }) + '</p>' +
              '<small>' + rewardNote + '</small>' +
            '</div>';
        }
      }
      return '<section class="mashup-lab">' +
        '<h3>🧪 ' + t("奇葩混搭实验台") + '</h3>' +
        '<p>' + t("投入 1 件日常基底 × 1 个异星核心启动反应釜：命中隐藏公式永久解锁飞船武器/外挂！材料全靠探险、拾荒与拆解残骸收集。") + '</p>' +
        '<div class="expedition-bar">' +
          '<div class="expedition-bar-head"><b>🧭 ' + t("缺少材料？立即直达野外探险采集 (消耗 ⚡1)") + '</b></div>' +
          '<div class="expedition-strip">' +
            '<button type="button" class="expedition-chip" data-go-explore="森林"><b>🌲 ' + t("四季森林") + '</b><small>' + t("掉：🌀 电风扇 · 💡 台灯 · 🌶️ 辣椒 · 🦘 弹簧") + '</small></button>' +
            '<button type="button" class="expedition-chip" data-go-explore="海岸"><b>🌊 ' + t("海岸潮汐") + '</b><small>' + t("掉：🍞 面包机 · 📻 收音机 · 🧲 强磁 · 🧊 液氮") + '</small></button>' +
            '<button type="button" class="expedition-chip" data-go-explore="遗迹"><b>🏛️ ' + t("遗迹机关") + '</b><small>' + t("掉：⏰ 闹钟 · 💡 台灯 · 🚀 火箭 · 🪩 霓虹") + '</small></button>' +
          '</div>' +
        '</div>' +
        (extraCraftMsg ? '<p class="tool-status" style="margin:4px 0">' + t(extraCraftMsg.key || extraCraftMsg, resolveParams(extraCraftMsg.params)) + '</p>' : "") +
        '<div class="mashup-group"><small>' + t("① 日常基底（动作机制 · 需库存 ≥ 1）") + '</small><div class="mashup-pills">' +
          M.baseItems.map(it => {
            const cnt = M.getStock(journey, "base", it.id);
            return '<button class="mashup-pill ' + (mashupItemId === it.id ? "is-selected " : "") + (cnt <= 0 ? "is-empty" : "") + '" data-mashup-item="' + it.id + '"><span>' + it.emoji + ' ' + t(it.name) + ' <em class="mashup-stock-tag' + (cnt <= 0 ? " is-empty" : "") + '">×' + cnt + '</em></span><small>' + t(it.action) + ' · ' + t(it.source || "探索掉落") + '</small></button>';
          }).join("") +
        '</div></div>' +
        '<div class="mashup-group"><small>' + t("② 异星核心（奇葩效果 · 需库存 ≥ 1）") + '</small><div class="mashup-pills">' +
          M.attrParts.map(pt => {
            const cnt = M.getStock(journey, "attr", pt.id);
            return '<button class="mashup-pill ' + (mashupPartId === pt.id ? "is-selected " : "") + (cnt <= 0 ? "is-empty" : "") + '" data-mashup-part="' + pt.id + '"><span>' + pt.emoji + ' ' + t(pt.name) + ' <em class="mashup-stock-tag' + (cnt <= 0 ? " is-empty" : "") + '">×' + cnt + '</em></span><small>' + t(pt.attr) + ' · ' + t(pt.source || "探索掉落") + '</small></button>';
          }).join("") +
        '</div></div>' +
        '<button id="mashup-trigger" class="primary-button" ' + (!canFuse ? "disabled" : "") + '>⚡ ' + t(canFuse ? "投入反应釜融合 (-1 基底 -1 核心)" : "所选材料库存不足（点击上方野外探险或拾荒/拆解获取）") + '</button>' +
        revealHtml +
      '</section>';
    }

    function wreckageLabMarkup() {
      M?.ensureStock?.(journey);
      const pods = journey.wreckagePods || 0;
      const shipPartsMeta = C.SHIP_PARTS_META || {};
      const partKeys = ["plasmaCore", "titaniumPlate", "warpCoil", "alloyBeam"];
      const partsRow = partKeys.map((pk) => {
        const meta = shipPartsMeta[pk] || { emoji: "⚙️", name: pk };
        const cnt = journey.shipParts?.[pk] || 0;
        return '<span class="wreckage-part-pill">' + meta.emoji + ' ' + t(meta.name) + ' <b>×' + cnt + '</b></span>';
      }).join("");
      return '<section class="wreckage-lab">' +
        '<div class="goal-card"><b>🛸 ' + t("外星战舰残骸研究舱") + '</b>' +
        '<p>' + t("击退外星母舰或在拾荒点搜寻可拖回残骸舱。拆解内部 4 条工程联锁线，必获船舰稀有配件与异星混搭核心！") + '</p>' +
        '<div class="wreckage-pod-banner"><span>🛸 ' + t("待拆解残骸库存") + '</span><strong id="wreckage-pod-count">' + t("剩余 {n} 艘", { n: pods }) + '</strong></div>' +
        '<button id="workshop-start-salvage" class="primary-button" ' + (pods <= 0 ? "disabled" : "") + '>🔬 ' + t(pods > 0 ? "拖入船坞开始拆解研究 (-1 艘)" : "暂无残骸舱（击退星舰或拾荒获取）") + '</button>' +
        '</div>' +
        '<div class="goal-card"><b>⚙️ ' + t("稀有船舰配件库存") + '</b><div class="wreckage-parts-grid">' + partsRow + '</div></div>' +
      '</section>';
    }

    function toolBench() {
      return '<div class="goal-card"><b>🧰 ' + t("制作实用工具") + '</b><p>' + t("选好要制作的工具；制作时扣除材料，工具留在背包，遇到对应关卡再决定是否使用。") + '</p><small>' + t("冬季森林关获取木料；海岸和遗迹可采集导线与齿轮。") + '</small></div>' +
        toolRecipes.map(item => '<div class="tool-recipe"><div><b>' + item.emoji + ' ' + t(item.name) + '　' + t("库存 ×{count}", { count: tools[item.id] }) + '</b><small>' + t(item.description) + ' · ' + t("配方：{cost}", { cost: formatCost(item.cost) }) + '</small></div><button class="item-choice" data-tool-craft="' + item.id + '">' + t("制作") + '</button></div>').join("") +
        '<p id="tool-craft-status" class="tool-status">' + t(toolStatusState.key, resolveParams(toolStatusState.params)) + '</p>';
    }

    const card = $("event-card");
    const c = $("event-content");
    card.classList.add("is-fullscreen-3d", "is-workshop-3d");
    $("finish-event").hidden = true;
    let activeTab = opts.initialTab || (opts.focusModuleId ? "forge" : "mashup");
    let forgeFocusId = opts.focusModuleId || null;
    let forgingId = null;
    let forgeFeedback = null;
    let salvageResult = null;

    function forgeBenchMarkup() {
      const targetMods = shipModules.filter((m) => m.cost || m.mashupId);
      const sorted = forgeFocusId
        ? [...targetMods.filter((m) => m.id === forgeFocusId), ...targetMods.filter((m) => m.id !== forgeFocusId)]
        : targetMods;
      const cardsHtml = sorted.map((m) => {
        const unlocked = shipUnlocked.has(m.id);
        const isFocus = m.id === forgeFocusId;
        const isForging = m.id === forgingId;
        const enough = m.cost && Object.entries(m.cost).every(([n, v]) => getResCount(n) >= v);
        const stat = m.hp ? t("耐久 {hp} · 护甲 {armor}", { hp: m.hp, armor: m.armor })
          : m.speed ? t("机动 {speed}", { speed: m.speed })
          : m.gadgetDesc ? t(m.gadgetDesc)
          : t("火力 {damage} · {kind}", { damage: m.damage, kind: t(C.ELEMENT_META?.[m.type]?.name || "脉冲") });
        const costLine = m.cost ? formatCost(m.cost) : "";
        const missingRow = !unlocked && m.cost ? (window.HOME_SYSTEM?.renderMissingSourceChips(m.cost, 0, ctx) || "") : "";
        let btnHtml = "";
        if (unlocked) {
          btnHtml = '<button type="button" class="item-choice" data-forge-hangar="' + m.id + '">🚀 ' + t("已锻造 · 去装配") + '</button>';
        } else if (m.cost) {
          btnHtml = '<button type="button" class="primary-button" data-forge-craft="' + m.id + '" ' + (!enough || forgingId ? "disabled" : "") + '>' + (isForging ? "⚙️ " + t("锻造熔接中…") : "🔨 " + t("启动锻造工序")) + '</button>';
        }
        const mashupBtn = !unlocked && m.mashupId
          ? '<button type="button" class="item-choice" data-forge-mashup="' + m.mashupId + '">🧪 ' + t("去混搭台试炼") + '</button>'
          : "";
        return '<div class="recipe-card ' + (isFocus ? "forge-highlight-card" : "") + '">' +
          '<b>' + m.emoji + ' ' + t(m.name) + ' <small>(' + t(m.slot) + ')</small></b>' +
          '<small>' + stat + (costLine ? ' · ' + costLine : '') + (m.mashupHint ? ' · ' + t(m.mashupHint) : '') + '</small>' +
          missingRow +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">' + btnHtml + mashupBtn + '</div>' +
        '</div>';
      }).join("");
      return '<div class="goal-card"><b>🔨 ' + t("飞船军工锻造台") + '</b><p>' + t("集齐探索与拆解材料后，在此完成锻造工序解锁模块并自动装配，随后返回停机坪迎战强敌！") + '</p>' +
        (forgeFeedback ? '<p class="tool-status">' + t(forgeFeedback.key, resolveParams(forgeFeedback.params)) + '</p>' : '') +
      '</div>' + cardsHtml;
    }

    c.innerHTML =
      '<div class="workshop3d-layout">' +
        '<div class="workshop3d-stage">' +
          '<div class="workshop3d-topbar">' +
            '<div class="workshop3d-tabs">' +
              '<button id="workshop-tab-mashup" class="workshop3d-tab">🧪 ' + t("混搭") + '</button>' +
              '<button id="workshop-tab-wreckage" class="workshop3d-tab">🛸 ' + t("残骸") + '</button>' +
              '<button id="workshop-tab-forge" class="workshop3d-tab">🔨 ' + t("锻造") + '</button>' +
              '<button id="workshop-tab-tools" class="workshop3d-tab">🧰 ' + t("工具") + '</button>' +
            '</div>' +
            '<div style="display:flex;gap:5px;flex-shrink:0">' +
              '<button id="workshop-hangar-btn" class="hud3d-ghost-btn">🚀 ' + t("停机坪") + '</button>' +
              '<button id="workshop-close-btn" class="hud3d-ghost-btn">✕ ' + t("返回") + '</button>' +
            '</div>' +
          '</div>' +
          '<div id="mashup-stage-host" class="mashup-stage-host" style="width:100%;height:100%;margin:0"></div>' +
        '</div>' +
        '<div class="workshop3d-drawer"><div id="workshop-body"></div></div>' +
      '</div>';

    getMashupStage()?.dispose?.();
    const stage = window.MASHUP_STAGE ? window.MASHUP_STAGE.mount({ container: $("mashup-stage-host") }) : null;
    setMashupStage(stage);
    stage?.setPreview(mashupItemId, mashupPartId, getPairStock());

    const closeWorkshop = () => {
      ctx.getSalvageView?.()?.dispose?.(); ctx.setSalvageView?.(null);
      getMashupStage()?.dispose?.(); setMashupStage(null);
      ctx.closeEventOverlay();
      const idleHint = getIdleBoardHint();
      setBoardMessage(idleHint.key, idleHint.params);
    };
    $("workshop-close-btn").onclick = closeWorkshop;
    $("workshop-hangar-btn").onclick = () => {
      sfx("click");
      ctx.getSalvageView?.()?.dispose?.(); ctx.setSalvageView?.(null);
      getMashupStage()?.dispose?.(); setMashupStage(null);
      ctx.open("飞船工坊", 0);
    };
    $("workshop-tab-forge").onclick = () => { sfx("click"); activeTab = "forge"; renderWorkshop(); };
    $("workshop-tab-mashup").onclick = () => { sfx("click"); activeTab = "mashup"; renderWorkshop(); };
    $("workshop-tab-wreckage").onclick = () => { sfx("click"); activeTab = "wreckage"; renderWorkshop(); };
    $("workshop-tab-tools").onclick = () => { sfx("click"); activeTab = "tools"; renderWorkshop(); };

    function launchWreckageSalvage() {
      M?.ensureStock?.(journey);
      if ((journey.wreckagePods || 0) <= 0 || !window.SHIP_SALVAGE_3D) {
        sfx("error");
        return;
      }
      inWreckageSalvage = true;
      salvageResult = null;
      getMashupStage()?.dispose?.(); setMashupStage(null);
      card.classList.remove("is-workshop-3d");
      card.classList.add("is-fullscreen-3d");
      $("finish-event").hidden = true;
      const shipPartsMeta = C.SHIP_PARTS_META || {};
      const sv = window.SHIP_SALVAGE_3D.mount({
        container: c,
        shipIndex: (journey.threat?.wins || 0) + (journey.wreckagePods || 0) + 1,
        planetId: ctx.getActivePlanet?.()?.id || 1,
        onResult: (res) => {
          ctx.setSalvageView?.(null);
          inWreckageSalvage = false;
          const exploded = !!res.exploded;
          const parts = exploded ? [] : (res.parts || []);
          const gained = {};
          let coreDrop = null;
          if (exploded) {
            M.addWreckagePods(journey, -1);
          } else if (parts.length > 0) {
            M.addWreckagePods(journey, -1);
            parts.forEach((pk) => {
              if (pk in journey.shipParts) {
                journey.shipParts[pk]++;
                gained[pk] = (gained[pk] || 0) + 1;
              }
            });
            coreDrop = M.grantDrop(journey, "wreckage");
            const classicAll = D.items.flatMap((x) => x.parts);
            const classicUnowned = classicAll.filter((p) => !bag.some((b) => b.id === p.id));
            if (classicUnowned.length) bag.push(classicUnowned[0]);
            if (parts.length >= 2 || res.secretBonus) grantTacticalCard();
            if (parts.length >= 4) { addStars(1); sdk?.happytime?.(); }
          }
          if (!exploded && res.bonusStars) addStars(res.bonusStars);
          renderInventory(); saveGame();
          const names = Object.entries(gained).map(([pk, cnt]) => (shipPartsMeta[pk]?.emoji || "") + t(shipPartsMeta[pk]?.name || pk) + " ×" + cnt).join(t("、"));
          const dropLine = coreDrop ? t(" · 提炼异星核心：{emoji} {name} ×1", { emoji: coreDrop.item.emoji, name: t(coreDrop.item.name) }) : "";
          salvageResult = {
            exploded,
            extracted: parts.length > 0,
            summaryText: exploded
              ? t("💥 失误或超时触发反应釜殉爆！这艘外星战舰残骸已彻底报废，未能回收任何配件（剩余残骸 {n} 艘）。", { n: journey.wreckagePods || 0 })
              : parts.length > 0
                ? t("回收船舰配件：{list}", { list: names }) + dropLine
                : t("已安全撤离残骸，未损耗残骸舱库存（仍剩 {n} 艘）。", { n: journey.wreckagePods || 0 })
          };
          c.innerHTML =
            '<div class="result3d-backdrop">' +
              '<div class="result3d-sheet ' + (exploded ? "is-exploded" : "") + '">' +
                '<div class="forest-season-badge">' + (exploded ? "💥 " + t("残骸拆解失败") : "🛸 " + t("基地残骸拆解研究")) + '</div>' +
                '<h3>' + t(exploded ? "外星战舰残骸已炸毁报废！" : salvageResult.extracted ? "残骸拆解满载而归！" : "已暂停拆解") + '</h3>' +
                '<p>' + salvageResult.summaryText + '</p>' +
                '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:8px">' +
                  '<button id="salvage-back-workshop" class="primary-button">🔧 ' + t("返回制造工坊") + '</button>' +
                  '<button id="salvage-back-map" class="item-choice">✕ ' + t("返回星图") + '</button>' +
                '</div>' +
              '</div>' +
            '</div>';
          $("salvage-back-workshop").onclick = () => {
            sfx("click");
            showWorkshop(ctx, applyEventHeader, descState, setDescState, { initialTab: "wreckage" });
          };
          $("salvage-back-map").onclick = () => {
            sfx("click");
            closeWorkshop();
          };
        }
      });
      ctx.setSalvageView?.(sv);
    }

    function renderWorkshop() {
      if (inWreckageSalvage) {
        if (salvageResult) return;
        ctx.getSalvageView?.()?.refreshLang?.();
        return;
      }
      applyEventHeader();
      getMashupStage()?.refreshLang?.();
      getMashupStage()?.updateStock?.(getPairStock());
      $("finish-event").hidden = true;
      const podsCount = journey.wreckagePods || 0;
      const tabForge = $("workshop-tab-forge");
      const tabMashup = $("workshop-tab-mashup");
      const tabWreckage = $("workshop-tab-wreckage");
      const tabTools = $("workshop-tab-tools");
      const closeBtn = $("workshop-close-btn");
      const hangarBtn = $("workshop-hangar-btn");
      if (tabMashup) { tabMashup.textContent = "🧪 " + t("混搭"); tabMashup.classList.toggle("is-active", activeTab === "mashup"); }
      if (tabWreckage) { tabWreckage.textContent = "🛸 " + t("残骸") + (podsCount > 0 ? "(" + podsCount + ")" : ""); tabWreckage.classList.toggle("is-active", activeTab === "wreckage"); }
      if (tabForge) { tabForge.textContent = "🔨 " + t("锻造"); tabForge.classList.toggle("is-active", activeTab === "forge"); }
      if (tabTools) { tabTools.textContent = "🧰 " + t("工具"); tabTools.classList.toggle("is-active", activeTab === "tools"); }
      if (hangarBtn) hangarBtn.textContent = "🚀 " + t("停机坪");
      if (closeBtn) closeBtn.textContent = "✕ " + t("返回");

      const body = $("workshop-body");
      if (!body) return;
      if (activeTab === "forge") {
        body.innerHTML = forgeBenchMarkup();
        window.HOME_SYSTEM?.bindLocateButtons(body, ctx);
        body.querySelectorAll("[data-forge-hangar]").forEach((btn) => {
          btn.onclick = () => {
            sfx("click");
            getMashupStage()?.dispose?.(); setMashupStage(null);
            ctx.open("飞船工坊", 0);
          };
        });
        body.querySelectorAll("[data-forge-mashup]").forEach((btn) => {
          btn.onclick = () => {
            sfx("click");
            activeTab = "mashup";
            const egg = M?.easterEggs?.find((e) => e.id === btn.dataset.forgeMashup);
            if (egg) {
              mashupItemId = egg.itemId || mashupItemId;
              mashupPartId = egg.partId || mashupPartId;
              getMashupStage()?.setPreview(mashupItemId, mashupPartId);
            }
            renderWorkshop();
          };
        });
        body.querySelectorAll("[data-forge-craft]").forEach((btn) => {
          btn.onclick = () => {
            if (forgingId) return;
            const mod = shipModules.find((x) => x.id === btn.dataset.forgeCraft);
            if (!mod || shipUnlocked.has(mod.id) || !mod.cost) return;
            const enough = Object.entries(mod.cost).every(([n, v]) => getResCount(n) >= v);
            if (!enough) {
              sfx("error");
              forgeFeedback = { key: "材料不足：{missing}", params: { missing: formatMissingCost(mod.cost) } };
              renderWorkshop();
              return;
            }
            forgingId = mod.id;
            sfx("assemble");
            getMashupStage()?.playMashup?.({ isEasterEgg: true, fx: "spark" });
            renderWorkshop();
            setTimeout(() => {
              forgingId = null;
              spendResCost(mod.cost);
              shipUnlocked.add(mod.id);
              shipLoadout[mod.slot] = mod.id;
              setPendingIslandEffect?.("upgrade-glow");
              forgeFeedback = { key: "✨ 「{name}」锻造完成并已装配！可前往停机坪出击。", params: { name: mod.name } };
              sfx("victory"); sdk?.happytime?.();
              renderInventory(); saveGame(); renderWorkshop();
            }, 480);
          };
        });
      } else if (activeTab === "mashup") {
        body.innerHTML = mashupLabMarkup();
      } else if (activeTab === "wreckage") {
        body.innerHTML = wreckageLabMarkup();
      } else {
        body.innerHTML =
          '<button id="scrap-search" class="item-choice" ' + (scrapState.disabled ? "disabled" : "") + '>' + t(scrapState.key, resolveParams(scrapState.params)) + '</button>' +
          toolBench() +
          '<div class="goal-card"><b>' + t("零件背包") + '</b><p>' + (bag.map(p => p.emoji + " " + t(p.name)).join("　") || t("暂时没有零件，先去探索或残骸拾荒收集。")) + '</p><small>' + t("配方材料消耗规则：发现作品会记录配方；材料暂不消耗，可继续尝试其他组合。") + '</small></div>' +
          recipes.map(r => {
            const missing = r.parts.filter(id => !bag.some(p => p.id === id));
            const names = r.parts.map(id => { const p = D.items.flatMap(x => x.parts).find(q => q.id === id); return p ? p.emoji + t(p.name) : id; }).join(" + ");
            const done = discoveries.has(r.id);
            const statusText = craftedNow.has(r.id)
              ? t("制作成功！作品已加入图鉴，奖励 +3 星。")
              : done ? t("已收入图鉴")
              : missing.length ? t("还缺：") + missing.map(id => { const p = D.items.flatMap(x => x.parts).find(q => q.id === id); return p ? t("{partName}（到{source}拆解）", { partName: t(p.name), source: t(p.id.startsWith("radio") ? "拾荒格" : "拾荒格") }) : id; }).join(t("、"))
              : t("材料齐全，可以制作");
            return '<div class="recipe-card" data-recipe-card="' + r.id + '"><b>' + r.emoji + ' ' + t(r.name) + (done ? " · " + t("已发现") : "") + '</b><p>' + t(r.desc) + '</p><small>' + t("配方：{names}", { names }) + '</small><p class="recipe-status">' + statusText + '</p><button class="item-choice" data-craft="' + r.id + '" ' + (missing.length || done ? "disabled" : "") + '>' + t(done ? "已发现" : "制作配方") + '</button></div>';
          }).join("");
      }

      body.querySelectorAll("[data-mashup-item]").forEach(btn => btn.onclick = () => {
        sfx("click"); mashupItemId = btn.dataset.mashupItem; mashupResult = null; extraCraftMsg = null;
        getMashupStage()?.setPreview(mashupItemId, mashupPartId, getPairStock()); renderWorkshop();
      });
      body.querySelectorAll("[data-mashup-part]").forEach(btn => btn.onclick = () => {
        sfx("click"); mashupPartId = btn.dataset.mashupPart; mashupResult = null; extraCraftMsg = null;
        getMashupStage()?.setPreview(mashupItemId, mashupPartId, getPairStock()); renderWorkshop();
      });
      $("mashup-trigger")?.addEventListener("click", () => {
        const spent = M?.consumePair?.(journey, mashupItemId, mashupPartId);
        if (!spent?.ok) {
          sfx("error");
          extraCraftMsg = "所选日常基底或异星核心库存不足，请前往野外探险或残骸研究获取！";
          renderWorkshop();
          return;
        }
        const res = M?.resolveMashup(mashupItemId, mashupPartId);
        if (!res) return;
        extraCraftMsg = null;
        const reward = applyMashupReward(res);
        mashupResult = { ...res, ...reward };
        getMashupStage()?.updateStock?.(getPairStock());
        getMashupStage()?.playMashup(res);
        saveGame();
        renderWorkshop();
      });
      body.querySelectorAll("[data-go-explore]").forEach((btn) => {
        btn.onclick = () => {
          const zone = btn.dataset.goExplore;
          sfx("click");
          getMashupStage()?.dispose?.(); setMashupStage(null);
          card.classList.remove("is-fullscreen-3d", "is-workshop-3d");
          $("event-content").innerHTML = "";
          ctx.setActiveFloorNum?.(0);
          window.TILE_EVENTS?.exploreRegion?.(ctx, zone);
        };
      });
      $("workshop-start-salvage")?.addEventListener("click", () => {
        sfx("click");
        launchWreckageSalvage();
      });
      $("launch-leap-btn")?.addEventListener("click", () => {
        const steps = journey.buffs.pendingLeap || 4;
        journey.buffs.pendingLeap = 0;
        getMashupStage()?.dispose?.(); setMashupStage(null);
        card.hidden = true; card.dataset.kind = "";
        card.classList.remove("is-fullscreen-3d", "is-workshop-3d");
        setActiveEventRefresh(null);
        sdk?.gameplayStop?.();
        saveGame();
        runLeap(steps);
      });

      const scrapBtn = $("scrap-search");
      if (scrapBtn) {
        scrapBtn.onclick = () => {
          const all = D.items.flatMap(x => x.parts), missing = all.filter(p => !bag.some(q => q.id === p.id));
          if (!missing.length) { sfx("click"); scrapState = { used: true, disabled: true, key: "基础零件已收集齐，可继续尝试配方" }; renderWorkshop(); return; }
          sfx("assemble");
          const p = missing[Math.floor(Math.random() * missing.length)];
          bag.push(p);
          scrapState = { used: true, disabled: true, key: "找到：{emoji} {partName}！重新查看配方", params: { emoji: p.emoji, partName: p.name } };
          renderWorkshop();
        };
      }
      body.querySelectorAll("[data-craft]").forEach(btn => btn.onclick = () => {
        const recipe = recipes.find(r => r.id === btn.dataset.craft);
        if (discoveries.has(recipe.id)) return;
        sfx("victory"); sdk?.happytime?.();
        discoveries.add(recipe.id); craftedNow.add(recipe.id);
        addStars(3); setDiscoveryState(null); refreshDiscoveryText(); renderCodex();
        const rCard = body.querySelector('[data-recipe-card="' + recipe.id + '"]');
        if (rCard) {
          rCard.querySelector(".recipe-status").textContent = t("制作成功！作品已加入图鉴，奖励 +3 星。");
          rCard.querySelector("button").disabled = true;
          rCard.querySelector("button").textContent = t("已发现");
        }
      });
      body.querySelectorAll("[data-tool-craft]").forEach(btn => btn.onclick = () => {
        const item = toolRecipes.find(x => x.id === btn.dataset.toolCraft);
        const missing = Object.entries(item.cost).filter(([n, v]) => materials[n] < v);
        if (missing.length) {
          sfx("error");
          toolStatusState = { key: "材料不足：{missing}；请继续探索森林、海岸或遗迹。", params: { missing: formatMissingCost(item.cost) } };
          $("tool-craft-status").textContent = t(toolStatusState.key, toolStatusState.params);
          return;
        }
        sfx("assemble");
        Object.entries(item.cost).forEach(([n, v]) => materials[n] -= v);
        tools[item.id]++; setGuideCraftedTool(true);
        toolStatusState = { key: "{toolName} 制作完成，已经放入库存。", params: { toolName: item.name } };
        renderInventory(); renderWorkshop(); renderGuide();
      });
    }
    setActiveEventRefresh(renderWorkshop);
    renderWorkshop(); finish();
  }

  function showShipyard(ctx, applyEventHeader, setTitleState, setDescState, setFinishLabelKey, openKind = "飞船工坊") {
    const {
      $, t, sfx, sdk, C, getJourney, getMaterials, getShipUnlocked, getShipLoadout,
      getStars, addStars, getResName, getResCount, spendResCost, formatCost, formatMissingCost,
      getHomePerks, getCurrentBoss, getAlienPartBonus, grantAlienVictoryPart,
      getPlayerCombatPower, getBossCombatPower,
      getUnlockStage, getCurrentChapter, getActiveTileCount, getWaveMaxSteps,
      getBattleCount, incBattleCount, grantTacticalCard, renderInventory, renderGuide, board,
      saveGame, finish, setActiveEventRefresh, setPendingIslandEffect, setBoardMessage, showIslandCrash
    } = ctx;

    const journey = getJourney();
    const materials = getMaterials();
    const shipUnlocked = getShipUnlocked();
    const shipLoadout = getShipLoadout();
    const shipModules = C.SHIP_MODULES;
    const tacticalCards = C.TACTICAL_CARDS;
    const c = $("event-content");

    setTitleState({ key: openKind === "敌机巡逻" || openKind === "精英护航" ? openKind : "飞船工坊" });
    setDescState({ key: "用四个模块位配置飞船（含工坊奇葩混搭武器与外挂），提升战力后迎战外星舰队！" });
    setFinishLabelKey("返回棋盘");
    let inBattle = false;

    function buildEncounterConfig(mode, planetId, floorNum) {
      const fSpec = ctx.getFloorSpec?.(floorNum, planetId) || { zone: "森林", tier: 1 };
      const elemCycle = ["gravity", "magnetic", "thermal", "cryo", "bio"];
      const weakMap = { bio: "magnetic", gravity: "bio", cryo: "gravity", thermal: "cryo", magnetic: "thermal" };
      const type = elemCycle[(planetId + floorNum) % elemCycle.length];
      const weak = weakMap[type] || "bio";
      const zoneMat = ({ 森林: "木料", 海岸: "导线", 遗迹: "齿轮" })[fSpec.zone] || "木料";
      const isElite = mode === "elite";
      const scale = 1 + (planetId - 1) * 0.22 + (floorNum - 1) * 0.03;
      return {
        name: isElite
          ? ["铁幕护航巡洋舰", "磁暴狙击编队", "烈焰陨石前锋", "极寒拦截舰队"][(planetId + floorNum) % 4]
          : ["外星先遣无人机", "轨道巡逻侦察队", "流萤突袭小队", "星环哨兵编队"][(planetId + floorNum) % 4],
        combatMode: mode,
        difficulty: isElite ? "hard" : "normal",
        difficultyLabel: isElite ? "精英编队" : "巡逻小队",
        difficultyIcon: isElite ? "🟠" : "🟢",
        planetId,
        bossFloor: floorNum,
        wave: Math.max(1, Math.ceil(floorNum / 4)),
        type,
        weak,
        zone: fSpec.zone,
        hp: Math.round((isElite ? 32 : 20) * scale),
        shield: Math.round((isElite ? 12 : 4) * scale),
        attack: Math.round((isElite ? 9 : 6) * (1 + (planetId - 1) * 0.14)),
        scale: isElite ? 1.02 : 0.92,
        rewardStars: isElite ? 4 + Math.floor(planetId / 2) : 2 + Math.floor(planetId / 2),
        rewardMat: zoneMat,
        rewardMatCount: isElite ? 2 : 1,
        dropsWreckage: isElite
      };
    }

    function fightEncounter(mode) {
      inBattle = true;
      sdk?.gameplayStart?.();
      $("event-card")?.classList.add("is-fullscreen-3d");
      $("finish-event").hidden = true;
      const activePid = ctx.getActivePlanet?.()?.id || 1;
      const floorNum = ctx.getActiveFloorNum?.() || 1;
      const enc = buildEncounterConfig(mode, activePid, floorNum);
      const homePerks = getHomePerks();
      let encWon = false;
      window.BATTLE_SCENE.mount({
        container: c, modules: shipModules, loadout: shipLoadout, unlocked: [...shipUnlocked],
        battleNumber: getBattleCount() + 1, buffs: journey.buffs, enemyConfig: enc, homePerks,
        onExit: () => {
          $("event-card")?.classList.remove("is-fullscreen-3d");
          if (encWon) {
            finish(enc.rewardStars, { cleared: true, floorNum });
            ctx.closeEventOverlay?.();
          } else {
            ctx.closeEventOverlay?.();
          }
          board();
          saveGame();
        },
        onResult: (result) => {
          incBattleCount(); renderGuide();
          if (result.won) {
            encWon = true;
            sdk?.happytime?.();
            addStars(enc.rewardStars);
            materials[enc.rewardMat] += enc.rewardMatCount;
            const drop = window.MASHUP_DATA?.grantDrop?.(journey, enc.zone || "森林");
            let podLine = "";
            if (enc.dropsWreckage) {
              window.MASHUP_DATA?.addWreckagePods?.(journey, 1);
              podLine = " · 🛸 " + t("拖回外星残骸 ×1");
            }
            const dropText = drop ? (" · 🧪 " + drop.item.emoji + t(drop.item.name) + " ×1") : "";
            setPendingIslandEffect("upgrade-glow");
            result.rewardHeadline = "🏆 " + t("第 {floor} 关空战清剿胜利！", { floor: floorNum });
            result.rewardDetail = t("获得 +{stars} 星、{mat} ×{cnt}", { stars: enc.rewardStars, mat: t(enc.rewardMat), cnt: enc.rewardMatCount }) + dropText + podLine;
            setBoardMessage("🎉 击退第 {floor} 关敌机！获得 +{stars} 星{extra}。", { floor: floorNum, stars: enc.rewardStars, extra: enc.dropsWreckage ? " 与外星残骸舱" : "" });
          } else {
            result.rewardHeadline = "🛠️ " + t("暂避锋芒 · 整备再战");
            result.rewardDetail = t("巡逻撤退不扣基地完好度；可前往工坊混搭更强武器或利用克制属性再挑战！");
            setBoardMessage("已从第 {floor} 关巡逻编队安全撤离，整备后可随时再战。", { floor: floorNum });
          }
          renderInventory(); saveGame();
        }
      });
    }

    function drawShip() {
      inBattle = false;
      applyEventHeader();
      const slotNames = ["船体", "引擎", "武器", "外挂"];
      const slotIcons = { 船体: "🛡️ ", 引擎: "🚀 ", 武器: "🔫 ", 外挂: "🧪 " };
      const boss = getCurrentBoss();
      const th = journey.threat;
      const perks = getHomePerks();
      const myPwr = getPlayerCombatPower();
      const bossPwr = getBossCombatPower(boss);
      const elemMeta = C.ELEMENT_META || {
        bio: { id: "bio", icon: "🌱", name: "生物能", counters: "gravity" },
        gravity: { id: "gravity", icon: "🪨", name: "引力", counters: "cryo" },
        cryo: { id: "cryo", icon: "❄️", name: "冷凝", counters: "thermal" },
        thermal: { id: "thermal", icon: "🔥", name: "热能", counters: "magnetic" },
        magnetic: { id: "magnetic", icon: "🧲", name: "磁能", counters: "bio" },
        pulse: { id: "pulse", icon: "⚪", name: "脉冲", counters: null }
      };
      const elemOrder = ["bio", "gravity", "cryo", "thermal", "magnetic", "pulse"];
      const renderModuleCard = (m, isCounterPick) => {
        const unlocked = shipUnlocked.has(m.id), active = shipLoadout[m.slot] === m.id;
        const stat = m.hp ? t("耐久 {hp} · 护甲 {armor}", { hp: m.hp, armor: m.armor })
          : m.speed ? t("机动 {speed}", { speed: m.speed })
          : m.gadgetDesc ? t(m.gadgetDesc)
          : t("火力 {damage} · {kind}", { damage: m.damage, kind: t(elemMeta[m.type]?.name || "脉冲") });
        const costText = m.cost ? formatCost(m.cost) : t("基础模块");
        const hintLine = m.mashupHint ? t(m.mashupHint) : (m.hint ? t(m.hint) : "");
        const actionBtn = unlocked
          ? '<button class="item-choice" data-equip="' + m.id + '" ' + (active ? "disabled" : "") + '>' + t(active ? "已装配" : "装配") + '</button>'
          : '<button class="item-choice" data-goto-forge="' + m.id + '">🛠️ ' + t("前往工坊打造") + '</button>';
        const missingRow = !unlocked && m.cost ? window.HOME_SYSTEM?.renderMissingSourceChips(m.cost, 0, ctx) || "" : "";
        return '<div class="ship-module ' + (active ? "is-equipped " : "") + (isCounterPick ? "is-counter-pick" : "") + '"><div><b>' + m.emoji + ' ' + t(m.name) + (isCounterPick ? ' <span class="counter-badge">⭐ ' + t("克制") + '</span>' : '') + '</b><small>' + stat + ' · ' + costText + (hintLine ? ' · ' + hintLine : '') + '</small>' + missingRow + '</div>' + actionBtn + '</div>';
      };

      const cards = slotNames.map(slot => {
        const slotModules = shipModules.filter(m => m.slot === slot);
        if (slot !== "武器") {
          return '<section class="ship-slot"><h3>' + slotIcons[slot] + t(slot) + '</h3>' + slotModules.map(m => renderModuleCard(m, false)).join("") + '</section>';
        }
        const counterStrip = '<div class="element-counter-strip">' + t("五行相克：🌱生物能 → 🪨引力 → ❄️冷凝 → 🔥热能 → 🧲磁能 → 🌱生物能（克制 +50% 伤 & 双倍破盾 · 被克 -35%）") + '</div>';
        const groupsHtml = elemOrder.map(elKey => {
          const items = slotModules.filter(m => (m.type || "pulse") === elKey);
          if (!items.length) return "";
          const em = elemMeta[elKey];
          const isCounter = elKey === boss.weak || em?.counters === boss.type;
          const groupTitle = em.icon + ' ' + t(em.name) + (em.counters ? ' → ' + t("克{target}", { target: t(elemMeta[em.counters]?.name || "") }) : ' · ' + t("均衡通用"));
          return '<div class="weapon-elem-group ' + (isCounter ? "is-counter-pick" : "") + '">' +
            '<div class="weapon-elem-head"><span>' + groupTitle + '</span>' + (isCounter ? '<span class="counter-tag">⭐ ' + t("本波克制推荐") + '</span>' : '') + '</div>' +
            items.map(m => renderModuleCard(m, isCounter)).join("") +
          '</div>';
        }).join("");
        return '<section class="ship-slot"><h3>' + slotIcons[slot] + t(slot) + '</h3>' + counterStrip + groupsHtml + '</section>';
      }).join("");

      const rewardPreview = boss.rewardPart
        ? t("+{stars} 星 · {mat} ×{matCount} · {part} · {card}", { stars: boss.rewardStars, mat: t(boss.rewardMat), matCount: boss.rewardMatCount, part: t(getResName(boss.rewardPart)), card: t(tacticalCards.find(x => x.id === boss.rewardCard)?.name || "精准1步") })
        : t("+{stars} 星 · {mat} ×{matCount} · {card}", { stars: boss.rewardStars, mat: t(boss.rewardMat), matCount: boss.rewardMatCount, card: t(tacticalCards.find(x => x.id === boss.rewardCard)?.name || "遥控骰") });
      const perkNote = (perks.bonusHp || perks.bonusDamage || perks.bonusShield || perks.bonusEnergy)
        ? t("家园战前加成：耐久 +{hp} · 火力 +{dmg} · 护盾 +{shield} · 初始能量 +{en}", { hp: perks.bonusHp, dmg: perks.bonusDamage, shield: perks.bonusShield, en: perks.bonusEnergy })
        : t("提示：升级岛中央家园并添置家具，可解锁永久战斗加成！");

      const activeBuffChips = [
        journey.buffs.glitchGuard ? '<span class="perk-chip">🛡️ ' + t("护盾卡：开局+10护盾") + '</span>' : "",
        journey.buffs.bossShieldBreak ? '<span class="perk-chip">📡 ' + t("敌盾 -{pct}%", { pct: Math.round(journey.buffs.bossShieldBreak * 100) }) + '</span>' : "",
        journey.buffs.challengeShield ? '<span class="perk-chip">⏱️ ' + t("校准盾 +{n}", { n: journey.buffs.challengeShield }) + '</span>' : "",
        journey.buffs.firstStrikeCrit ? '<span class="perk-chip">⚡ ' + t("首击1.5倍暴击") + '</span>' : "",
        journey.buffs.overchargeAtk ? '<span class="perk-chip">🔥 ' + t("过载火力 +{n}", { n: journey.buffs.overchargeAtk }) + '</span>' : "",
        journey.buffs.fruitPower ? '<span class="perk-chip">🍎 ' + t("果实 +4攻+6盾") + '</span>' : ""
      ].filter(Boolean).join("");

      const alienPartsList = boss.alienParts || [];
      const alienBonus = getAlienPartBonus?.() || { atk: 0, siege: 0, shield: 0, hp: 0 };
      const alienPartsHtml = alienPartsList.length
        ? '<div class="missing-source-row" style="margin-top:6px"><span>🛸 <b>' + t("外星舰已装配缴获配件（{n}件）", { n: alienPartsList.length }) + '</b>：' +
          alienPartsList.map(pk => (C.SHIP_PARTS_META?.[pk]?.emoji || "") + t(getResName(pk))).join(t("、")) +
          '（' + t("耐久+{hp} 护盾+{shield} 火力+{atk} 攻岛+{siege} · 击退可全额夺回！", { hp: alienBonus.hp, shield: alienBonus.shield, atk: alienBonus.atk, siege: alienBonus.siege }) + '）</span></div>'
        : "";

      const activePlanet = ctx.getActivePlanet?.() || { id: 1, name: "漂流樱云母星", floors: 15 };
      const pState = ctx.getPlanetState?.(activePlanet.id) || { highestFloor: journey.highestFloor || 1 };
      const activeF = ctx.getActiveFloorNum?.() || 0;
      const activeFSpec = activeF > 0 ? ctx.getFloorSpec?.(activeF, activePlanet.id) : null;
      const bossFloor = boss.bossFloor || ctx.getNextBossFloorForPlanet?.(activePlanet.id) || 5;
      const canFightNow = !!th.alertActive || (activeF > 0 && !!activeFSpec?.isBoss && activeF <= (pState.highestFloor || 1));
      const diffPill = '<span class="boss-tier-pill is-' + (boss.difficulty || "normal") + '">' + (boss.difficultyIcon || "🟢") + ' ' + t(boss.difficultyLabel || "普通星舰") + '</span>';

      c.innerHTML =
        '<div class="goal-card"><b>🛸 ' + t("第 {floor} 关守门目标：{boss}", { floor: bossFloor, boss: t(boss.name) }) + ' ' + diffPill + (th.alertActive ? " · " + t("🚨 已抵近！") : " · " + t("还剩 {steps} 步抵达", { steps: th.stepsLeft })) + ' · ' + t("我方战力 {myPwr} vs 敌舰 {bossPwr}", { myPwr, bossPwr }) + '</b><p>' + t("特性：{element} · 推荐弱点：{weak}", { element: t({ bio: "生物能", thermal: "热能", gravity: "引力", magnetic: "磁能", cryo: "冷凝" }[boss.type]), weak: t({ bio: "生物能", thermal: "热能", gravity: "引力", magnetic: "磁能", cryo: "冷凝" }[boss.weak]) }) + '</p><small>' + t("击退战利品（可用于基地建设与武器锻造）：{reward}", { reward: rewardPreview }) + '</small><br><small>' + perkNote + '</small>' + alienPartsHtml + (activeBuffChips ? '<div class="ship-buff-row">' + activeBuffChips + '</div>' : "") + '</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px">' +
          '<button id="ship-eat-fruit" class="item-choice" ' + (!journey.garden.fruits || journey.buffs.fruitPower ? "disabled" : "") + '>🍎 ' + t(journey.buffs.fruitPower ? "战前果实增益已激活 (+4攻 +6盾)" : "吃果备战 (下战攻+4 盾+6 · 余 {n})", { n: journey.garden.fruits }) + '</button>' +
          '<button id="ship-star-overcharge" class="item-choice" ' + (getStars() < 4 || journey.buffs.overchargeAtk ? "disabled" : "") + '>⚡ ' + t(journey.buffs.overchargeAtk ? "过载火力已就绪" : "4 星购买武器过载 (+4攻)") + '</button>' +
          (journey.islandIntegrity < 100 ? '<button id="ship-star-repair" class="item-choice" ' + (getStars() < 4 ? "disabled" : "") + '>🔧 ' + t("4 星紧急修岛 (+25% · 现 {pct}%)", { pct: journey.islandIntegrity }) + '</button>' : "") +
        '</div>' +
        '<div class="ship-layout">' + cards + '</div>' +
        '<div class="goal-card"><b>' + t("当前配置") + '</b><p>' + slotNames.map(slot => { const m = shipModules.find(x => x.id === shipLoadout[slot]); return m ? m.emoji + " " + t(slot) + "：" + t(m.name) : "🧪 " + t(slot) + "：" + t("未装配（去工坊打造解锁）"); }).join("<br>") + '</p></div>' +
        '<div id="battle-result"></div>' +
        (canFightNow
          ? '<button id="start-battle" class="primary-button">⚔️ ' + t("出击迎战「{boss}」", { boss: t(boss.name) }) + '</button>'
          : '<button id="start-battle" class="primary-button" disabled>🔒 ' + t("推进至第 {floor} 关解锁{tier}战（当前先去工坊打造备战）", { floor: bossFloor, tier: t(boss.difficultyLabel || "普通星舰") }) + '</button>');

      window.HOME_SYSTEM?.bindLocateButtons(c, ctx);
      c.querySelectorAll("[data-equip]").forEach(btn => btn.onclick = () => { sfx("click"); const m = shipModules.find(x => x.id === btn.dataset.equip); shipLoadout[m.slot] = m.id; saveGame(); drawShip(); });
      c.querySelectorAll("[data-goto-forge]").forEach(btn => btn.onclick = () => {
        sfx("click");
        ctx.openWorkshopForModule?.(btn.dataset.gotoForge);
      });
      $("ship-eat-fruit")?.addEventListener("click", () => {
        if (!journey.garden.fruits || journey.buffs.fruitPower) return;
        sfx("victory");
        journey.garden.fruits--;
        journey.buffs.fruitPower = true;
        board(); saveGame(); drawShip();
      });
      $("ship-star-overcharge")?.addEventListener("click", () => {
        if (getStars() < 4 || journey.buffs.overchargeAtk) return;
        sfx("assemble");
        addStars(-4);
        journey.buffs.overchargeAtk = 4;
        board(); saveGame(); drawShip();
      });
      $("ship-star-repair")?.addEventListener("click", () => {
        if (getStars() < 4 || journey.islandIntegrity >= 100) return;
        sfx("victory");
        addStars(-4);
        journey.islandIntegrity = Math.min(100, journey.islandIntegrity + 25);
        board(); saveGame(); drawShip();
      });
      $("start-battle").onclick = () => { if (!canFightNow) return; sfx("click"); fight(); };
    }

    function fight() {
      inBattle = true;
      sdk?.gameplayStart?.();
      $("event-card")?.classList.add("is-fullscreen-3d");
      $("finish-event").hidden = true;
      const waveBoss = { ...getCurrentBoss(), planetId: ctx.getActivePlanet?.()?.id || 1, combatMode: "boss" };
      const homePerks = getHomePerks();
      let lastBattleWon = false;
      let conqueredPlanetOutcome = null;
      window.BATTLE_SCENE.mount({
        container: c, modules: shipModules, loadout: shipLoadout, unlocked: [...shipUnlocked],
        battleNumber: getBattleCount() + 1, buffs: journey.buffs, enemyConfig: waveBoss, homePerks,
        onExit: () => {
          $("event-card")?.classList.remove("is-fullscreen-3d");
          if (journey.islandIntegrity <= 0) {
            showIslandCrash();
          } else if (lastBattleWon) {
            ctx.closeEventOverlay?.();
            board();
            saveGame();
            if (conqueredPlanetOutcome?.conqueredPlanet) {
              ctx.showPlanetConqueredModal?.(conqueredPlanetOutcome.conqueredPlanet);
            }
          } else {
            drawShip();
            finish(0, { cleared: false });
          }
        },
        onResult: result => {
          incBattleCount(); renderGuide();
          if (result.won) {
            lastBattleWon = true;
            sdk?.happytime?.();
            addStars(waveBoss.rewardStars || 5);
            if (waveBoss.rewardMat && waveBoss.rewardMatCount) materials[waveBoss.rewardMat] += waveBoss.rewardMatCount;
            const partCount = waveBoss.rewardParts || 1;
            const partKeys = ["plasmaCore", "titaniumPlate", "warpCoil", "alloyBeam"];
            if (waveBoss.rewardPart && waveBoss.rewardPart in journey.shipParts) {
              journey.shipParts[waveBoss.rewardPart]++;
              for (let k = 1; k < partCount; k++) {
                const extraPk = partKeys[(waveBoss.wave + k) % partKeys.length];
                journey.shipParts[extraPk] = (journey.shipParts[extraPk] || 0) + 1;
              }
            }
            const reclaimed = [...(journey.threat.alienParts || [])];
            reclaimed.forEach((pk) => {
              if (pk in journey.shipParts) journey.shipParts[pk]++;
            });
            journey.threat.alienParts = [];
            const cardMeta = grantTacticalCard(waveBoss.rewardCard || null);
            const nextWave = (journey.threat.wave || 1) + 1;
            const nextSteps = getWaveMaxSteps(nextWave);
            const stageBefore = getUnlockStage();
            journey.threat.wins = (journey.threat.wins || 0) + 1;
            journey.threat.wave = nextWave;
            journey.threat.maxSteps = nextSteps;
            journey.threat.stepsLeft = nextSteps;
            journey.threat.alertActive = false;
            journey.threat.overdueRolls = 0;
            journey.teleportTickets = (journey.teleportTickets || 0) + 1;
            journey.freeDiceRolls = (journey.freeDiceRolls || 0) + 1;
            window.MASHUP_DATA?.addWreckagePods?.(journey, 1);
            const bossDrop = window.MASHUP_DATA?.grantDrop?.(journey, "boss");
            conqueredPlanetOutcome = ctx.onBossVictory?.(waveBoss) || null;
            setPendingIslandEffect("upgrade-glow");
            const stageAfter = getUnlockStage();
            const unlockNotice = stageAfter > stageBefore
              ? (stageAfter === 2 ? " · 🎉 " + t("新解锁：混搭实验台与基地设施扩建！") : " · 🎉 " + t("新解锁：全属性高阶混搭与深空航线！"))
              : "";
            const reclaimNotice = reclaimed.length
              ? " · 🧲 " + t("夺回外星缴获配件：{list}", { list: reclaimed.map(pk => (C.SHIP_PARTS_META?.[pk]?.emoji || "") + t(getResName(pk))).join(t("、")) })
              : "";
            const wreckageNotice = " · 🛸 " + t("拖回外星战舰残骸 ×1（回基地工坊拆解）") + (bossDrop ? " + " + bossDrop.item.emoji + t(bossDrop.item.name) : "");
            const rewardSummary = (waveBoss.rewardPart
              ? t("获得 +{stars} 星、{mat} ×{cnt}、{part} 与策略卡「{card}」", { stars: waveBoss.rewardStars || 5, mat: t(waveBoss.rewardMat), cnt: waveBoss.rewardMatCount, part: t(getResName(waveBoss.rewardPart)), card: t(cardMeta.name) })
              : t("获得 +{stars} 星、{mat} ×{cnt} 与策略卡「{card}」", { stars: waveBoss.rewardStars || 5, mat: t(waveBoss.rewardMat), cnt: waveBoss.rewardMatCount, card: t(cardMeta.name) })) +
              " · +1 🌀 " + t("任意传送翼") + " & +1 🎲 " + t("幸运骰") + wreckageNotice + reclaimNotice + unlockNotice;
            if (conqueredPlanetOutcome?.conqueredPlanet) {
              const pName = conqueredPlanetOutcome.conqueredPlanet.nameParams
                ? t(conqueredPlanetOutcome.conqueredPlanet.name, conqueredPlanetOutcome.conqueredPlanet.nameParams)
                : t(conqueredPlanetOutcome.conqueredPlanet.name);
              result.rewardHeadline = "🏆 " + t("已攻克「{planet}」顶层！", { planet: pName });
            } else {
              result.rewardHeadline = "🏆 " + t("击退第 {floor} 关「{boss}」！已推进至第 {nextFloor} 关", {
                floor: waveBoss.bossFloor || 5, boss: t(waveBoss.name), nextFloor: journey.highestFloor
              });
            }
            result.rewardDetail = rewardSummary;
            renderInventory(); board();
            setBoardMessage("🎉 击退「{boss}」！已返回星图开启第 {floor} 关（+1 🌀 任意传送翼 & +1 🎲 幸运骰）。", { boss: waveBoss.name, floor: journey.highestFloor });
          } else {
            const alienGain = grantAlienVictoryPart?.();
            journey.islandIntegrity = Math.max(0, journey.islandIntegrity - 30);
            journey.threat.alertActive = false;
            journey.threat.stepsLeft = 3;
            journey.threat.overdueRolls = 0;
            renderInventory(); board();
            if (alienGain) {
              const pName = t(getResName(alienGain.partKey));
              const efName = t(alienGain.effect.label);
              result.rewardHeadline = "⚠️ " + t("撤离休整 · 外星舰缴获配件强化！");
              result.rewardDetail = alienGain.stolenFromPlayer
                ? t("外星舰抢走了你 1 件「{part}」并立即装配（{effect}）！浮岛完好度降至 {pct}%。", { part: pName, effect: efName, pct: journey.islandIntegrity })
                : t("外星舰搜刮战利品「{part}」强化自身（{effect}）！浮岛完好度降至 {pct}%。", { part: pName, effect: efName, pct: journey.islandIntegrity });
            }
            if (journey.islandIntegrity <= 0) {
              setBoardMessage("🚨 浮岛完好度归零！返回浮岛将面临失守抉择。");
            } else if (alienGain) {
              setBoardMessage("外星突袭获胜并装配「{part}」（{effect}）！浮岛降至 {pct}%，回岛整备后再夺回！", { part: getResName(alienGain.partKey), effect: alienGain.effect.label, pct: journey.islandIntegrity });
            } else {
              setBoardMessage("外星突袭造成浮岛完好度降至 {pct}%！争取到 3 步重整时间，回中央家园修复或改船再战。", { pct: journey.islandIntegrity });
            }
          }
          saveGame();
        }
      });
    }
    setActiveEventRefresh(() => {
      if (inBattle) applyEventHeader();
      else drawShip();
    });
    if (openKind === "敌机巡逻") {
      fightEncounter("skirmish");
      return;
    }
    if (openKind === "精英护航") {
      fightEncounter("elite");
      return;
    }
    drawShip(); finish();
  }

  window.SHIP_WORKSHOP = Object.freeze({ showWorkshop, showShipyard });
})();
