/* Modular Workshop (Mashup Lab & Tools) and Shipyard / Alien Boss Battle Hub. */
(() => {
  function showWorkshop(ctx, applyEventHeader, descState, setDescState, opts = {}) {
    if (!window.FEATURE_PROGRESS.require(ctx, "base")) return;
    window.FEATURE_PROGRESS.enter("base");
    const {
      $, t, sfx, sdk, C, D, J, resolveParams,
      getJourney, getMaterials, getTools, getBag, getDiscoveries, getShipUnlocked, getShipLoadout,
      getStars, addStars, getResCount, spendResCost, formatMissingCost, setGuideCraftedTool, refreshDiscoveryText, setDiscoveryState,
      getUnlockStage, formatCost, grantTacticalCard, renderInventory, renderCodex, renderGuide, board,
      tickJourney, saveGame, finish, setActiveEventRefresh, runLeap, setMashupStage, getMashupStage,
      setBoardMessage, getIdleBoardHint, setPendingIslandEffect
    } = ctx;

    const journey = getJourney();
    const materials = getMaterials();
    const bag = getBag();
    const discoveries = getDiscoveries();
    const shipUnlocked = getShipUnlocked();
    const shipLoadout = getShipLoadout();
    const shipModules = C.SHIP_MODULES;

    setDescState({ key: "从旅途背包选择配方，检查材料是否齐全；奇葩混搭可永久解锁飞船武器或外挂！" });
    let shopFeedback = null;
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
    let showBadgeWall = false;

    function applyMashupReward(res) {
      if (res.isEasterEgg) {
        const egg = res.egg;
        const firstTime = !journey.mashupBadges.includes(egg.id);
        const mod = shipModules.find(m => m.mashupId === egg.id);
        let unlockedEquip = null;
        if (firstTime) {
          journey.mashupBadges.push(egg.id);
          discoveries.add(egg.id);
          if (mod) { shipUnlocked.add(mod.id); journey.newGearIds = [...new Set([...(journey.newGearIds || []), mod.id])]; unlockedEquip = mod; }
          if (egg.buff === "flameShield") journey.buffs.flameShield = true;
          else if (egg.buff === "leap") { addStars(3); grantTacticalCard("overdrive"); }
          else if (egg.buff === "jumpBoost") { grantTacticalCard("shield"); grantTacticalCard("overdrive"); journey.energy = J.addEnergy(journey.energy, 3); }
          else if (egg.buff === "stars") { addStars(4); journey.energy = J.addEnergy(journey.energy, 3); }
          else if (egg.buff === "loot") { materials.导线 += 2; materials.齿轮 += 1; }
          else if (egg.buff === "frostArmor") journey.buffs.frostArmor = true;
          else if (egg.buff === "energy") { journey.energy = J.addEnergy(journey.energy, 6); addStars(2); }
          else if (egg.buff === "hotMic") { addStars(3); journey.energy = J.addEnergy(journey.energy, 2); }
          else if (egg.buff === "fridgeArmor") { addStars(2); journey.buffs.frostArmor = true; }
        } else {
          if (mod) shipUnlocked.add(mod.id);
          if (mod && journey.threat?.stolenWeapons?.includes(mod.id)) {
            if (!Array.isArray(journey.threat.recraftedWeapons)) journey.threat.recraftedWeapons = [];
            if (!journey.threat.recraftedWeapons.includes(mod.id)) journey.threat.recraftedWeapons.push(mod.id);
            unlockedEquip = mod;
          }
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
      addStars(2);
      const fallbackCard = grantTacticalCard();
      journey.tempMashup = {
        baseId: res.item.id,
        partId: res.part.id,
        name: t("{adj}{item}", { adj: t(res.part.adj), item: t(res.item.name) }),
        emoji: res.item.emoji + res.part.emoji,
        action: res.item.action,
        attr: res.part.attr
      };
      saveGame();
      sfx("assemble");
      return { grantedFallback, firstTime: false, unlockedEquip: null, fallbackCard, tempMashup: journey.tempMashup };
    }

    function mashupLabMarkup() {
      if (!M) return "";
      M.ensureStock(journey);
      if (showBadgeWall) {
        const eggs = M.easterEggs || [];
        const owned = journey.mashupBadges || [];
        const badgeCards = eggs.map((e) => {
          const yes = owned.includes(e.id);
          const bItem = M.baseItems.find((x) => x.id === e.itemId);
          const aPart = M.attrParts.find((x) => x.id === e.partId);
          const combo = bItem && aPart ? (bItem.emoji + " " + t(bItem.name) + " + " + aPart.emoji + " " + t(aPart.name)) : "";
          const modMatch = shipModules.find(m => m.mashupId === e.id);
          const badgeIcon = yes && modMatch && window.SHIP_VISUALS?.renderModuleIcon ? window.SHIP_VISUALS.renderModuleIcon(modMatch, "sm") : (yes ? e.emoji : "❓");
          const slotTag = yes && modMatch ? '<div class="badge-slot-pill">' + (modMatch.slot === "武器" ? "🔫 " + t("主武器") : "🧪 " + t("外挂")) + '</div><button type="button" class="item-choice" data-badge-equip="' + modMatch.id + '" style="margin-top:4px">🚀 ' + t("去停机坪装配") + '</button>' : "";
          return '<div class="badge-wall-card ' + (yes ? "is-unlocked" : "is-locked") + '"><div class="badge-wall-head"><span>' + badgeIcon + '</span><b>' + t(yes ? e.badge : "神秘彩蛋勋章") + '</b></div><small>' + (yes ? t(e.name) : t("在工坊混搭台尝试新组合解锁")) + '</small>' + (yes ? '<div class="badge-wall-recipe">' + combo + '</div><p>' + t(e.desc) + '</p>' + slotTag : '<div class="badge-wall-recipe">🔒 ' + (bItem ? bItem.emoji + " " + t(bItem.name) + " + ?" : "?") + '</div>') + '</div>';
        }).join("");
        return '<section class="mashup-lab">' +
          '<div class="mashup-lab-head">' +
            '<h3>🏅 ' + t("奇葩混搭彩蛋勋章墙") + ' (' + owned.length + '/' + eggs.length + ')</h3>' +
            '<button type="button" id="workshop-badges-back" class="badge-wall-pill">← ' + t("返回混搭") + '</button>' +
          '</div>' +
          '<p>' + t("投入日常基底 × 异星核心命中 9 组隐藏公式，即可收集限定勋章并永久解锁强力飞船模块！") + '</p>' +
          '<div class="badge-wall-grid">' + badgeCards + '</div>' +
        '</section>';
      }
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
            ? '<p class="progress-copy">🔥 ' + t("已拥有该发明！本次重复加工转化为武器过载充能（下战火力 +4）并获战术卡 ×1。") + '</p>'
            : "";
          revealHtml =
            '<div id="mashup-result" class="mashup-reveal is-egg ' + mashupResult.fx + '">' +
              '<b>🎉 ' + t(mashupResult.firstTime ? "隐藏彩蛋首次解锁！" : "奇葩神器二次过载！") + ' · ' + egg.emoji + ' ' + t(egg.name) + '</b>' +
              '<div><span class="mashup-badge">🏅 ' + t("限定勋章：{badge}", { badge: t(egg.badge) }) + '</span></div>' +
              '<p>' + t(egg.desc) + '</p>' +
              equipTip +
              repeatTip +
            '</div>';
        } else {
          const comboName = t("{adj}{item}", { adj: t(mashupResult.part.adj), item: t(mashupResult.item.name) });
          const rewardNote = t("已临时挂载至战机「🧪 {name}」（下战自动助战 1 场），并获 +2 ★ 与「{card}」×1！", { name: comboName, card: t(mashupResult.fallbackCard?.name || "护盾卡") });
          revealHtml =
            '<div id="mashup-result" class="mashup-reveal is-fallback ' + mashupResult.fx + '">' +
              '<b>✨ ' + t("奇葩发明诞生！") + ' · ' + mashupResult.item.emoji + mashupResult.part.emoji + ' ' + comboName + '</b>' +
              '<p>' + t("把「{action}」与「{attr}」硬凑在一起竟然意外能用！", { action: t(mashupResult.item.action), attr: t(mashupResult.part.attr) }) + '</p>' +
              '<small>' + rewardNote + '</small>' +
            '</div>';
        }
      }
      return '<section class="mashup-lab">' +
        '<div class="mashup-lab-head">' +
          '<h3>🧪 ' + t("奇葩混搭实验台") + '</h3>' +
          '<button type="button" id="workshop-badges-btn" class="badge-wall-pill">🏅 ' + t("彩蛋勋章") + ' (' + journey.mashupBadges.length + '/' + (M.easterEggs?.length || 9) + ')</button>' +
        '</div>' +
        '<p>' + t("投入 1 件日常基底 × 1 个异星核心启动反应釜：命中隐藏公式永久解锁飞船武器/外挂！材料全靠探险与拆解残骸收集。") + '</p>' +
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

    function starShopMarkup() {
      if (!journey.starTech || typeof journey.starTech !== "object") journey.starTech = { hpLv: 0, atkLv: 0 };
      const st = journey.starTech;
      const curStars = getStars();
      const hpCost = 6 + (st.hpLv || 0) * 4;
      const atkCost = 8 + (st.atkLv || 0) * 5;
      const cardsFull = ["shield", "overdrive", "repair"].every((k) => (journey.cards?.[k] || 0) >= 5);
      const energyFull = J.normalizeEnergy(journey.energy).value >= J.CAP;
      const items = [
        { id: "mashup-box", emoji: "🧪", name: "混搭材料盲盒", desc: "随机获得日常基底 ×1 + 异星核心 ×1", cost: 10, disabled: curStars < 10 },
        { id: "tac-card", emoji: "🃏", name: "战术卡补给包", desc: "随机获得未满 5 张的战术卡 ×1", cost: 6, disabled: curStars < 6 || cardsFull, note: cardsFull ? "策略卡已满" : "" },
        { id: "warp-ticket", emoji: "🌀", name: "任意传送翼 ×1", desc: "战斗层双倍战利品直达道具", cost: 8, disabled: curStars < 8 },
        { id: "energy-pack", emoji: "⚡", name: "探险体力 +5", desc: "立刻补充探险与副本所需体力", cost: 5, disabled: curStars < 5 || energyFull, note: energyFull ? "体力已满" : "" },
        { id: "tech-hp", emoji: "🛡️", name: t("星核耐久微调 · Lv.{lv}", { lv: st.hpLv || 0 }), desc: t("永久提升飞船总血量 +4（当前 +{cur}）", { cur: (st.hpLv || 0) * 4 }), cost: hpCost, disabled: curStars < hpCost, rawTitle: true },
        { id: "tech-atk", emoji: "🔥", name: t("星核火力微调 · Lv.{lv}", { lv: st.atkLv || 0 }), desc: t("永久提升飞船全武器火力 +2（当前 +{cur}）", { cur: (st.atkLv || 0) * 2 }), cost: atkCost, disabled: curStars < atkCost, rawTitle: true }
      ];
      return '<div class="goal-card"><b>🛒 ' + t("星币补给商店") + ' · ✦ ' + curStars + '</b>' +
        '<p>' + t("将多余星币兑换为混搭材料、战术补给或永久星核微调强化！") + '</p>' +
        (shopFeedback ? '<p class="tool-status">' + t(shopFeedback.key, resolveParams(shopFeedback.params)) + '</p>' : '') +
      '</div>' +
      items.map((it) =>
        '<div class="tool-recipe">' +
          '<div><b>' + it.emoji + ' ' + (it.rawTitle ? it.name : t(it.name)) + '</b><small>' + (it.rawTitle ? it.desc : t(it.desc)) + '</small></div>' +
          '<button type="button" class="item-choice" data-star-buy="' + it.id + '" ' + (it.disabled ? "disabled" : "") + '>✦ ' + (it.note ? t(it.note) : it.cost) + '</button>' +
        '</div>'
      ).join("");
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
      const lockedSet = new Set((journey.threat?.stolenWeapons || []).filter(id => !(journey.threat?.recraftedWeapons || []).includes(id)));
      const iconW = (m) => window.SHIP_VISUALS?.renderModuleIcon?.(m, "sm") || m.emoji;
      const cardsHtml = sorted.map((m) => {
        const unlocked = shipUnlocked.has(m.id);
        const locked = lockedSet.has(m.id);
        const isFocus = m.id === forgeFocusId;
        const isForging = m.id === forgingId;
        const enough = m.cost && Object.entries(m.cost).every(([n, v]) => getResCount(n) >= v);
        const stat = m.hp ? t("耐久 {hp} · 护甲 {armor}", { hp: m.hp, armor: m.armor })
          : m.speed ? t("机动 {speed}", { speed: m.speed })
          : m.gadgetDesc ? t(m.gadgetDesc)
          : t("火力 {damage} · {kind}", { damage: m.damage, kind: t(C.ELEMENT_META?.[m.type]?.name || "脉冲") });
        const costLine = m.cost ? formatCost(m.cost) : "";
        const missingRow = (!unlocked || locked) && m.cost ? (window.HOME_SYSTEM?.renderMissingSourceChips(m.cost, 0, ctx) || "") : "";
        let btnHtml = "";
        if (locked && m.cost) {
          btnHtml = '<button type="button" class="primary-button" data-forge-craft="' + m.id + '" ' + (!enough || forgingId ? "disabled" : "") + '>🔨 ' + t("重制新枪") + '</button>';
        } else if (unlocked) {
          btnHtml = '<button type="button" class="item-choice" data-forge-hangar="' + m.id + '">🚀 ' + t("已锻造 · 去装配") + '</button>';
        } else if (m.cost) {
          btnHtml = '<button type="button" class="primary-button" data-forge-craft="' + m.id + '" ' + (!enough || forgingId ? "disabled" : "") + '>' + (isForging ? "⚙️ " + t("锻造熔接中…") : "🔨 " + t("启动锻造工序")) + '</button>';
        }
        const mashupBtn = (!unlocked || locked) && m.mashupId
          ? '<button type="button" class="item-choice" data-forge-mashup="' + m.mashupId + '">🧪 ' + t("去混搭台试炼") + '</button>'
          : "";
        return '<div class="recipe-card ' + (isFocus ? "forge-highlight-card" : "") + '">' +
          '<b>' + iconW(m) + ' ' + t(m.name) + ' <small>(' + t(m.slot) + ')</small>' + (locked ? ' <span class="hangar-stolen-tag">🛸 ' + t("已被敌舰缴获") + '</span>' : '') + '</b>' +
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
            '</div>' +
            '<details class="workshop-more"><summary>☰ ' + t("更多") + '</summary><div>' +
              '<button id="workshop-tab-tools" class="workshop3d-tab">🛒 ' + t("补给") + '</button>' +
              '<button id="workshop-hangar-btn" class="hud3d-ghost-btn">🚀 ' + t("停机坪") + '</button>' +
              '<button id="workshop-close-btn" class="hud3d-ghost-btn">✕ ' + t("返回") + '</button>' +
            '</div></details>' +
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
      if (ctx.returnToOrigin) ctx.returnToOrigin();
      else {
        ctx.closeEventOverlay();
        const idleHint = getIdleBoardHint();
        setBoardMessage(idleHint.key, idleHint.params);
      }
    };
    $("workshop-close-btn").onclick = closeWorkshop;
    $("workshop-hangar-btn").onclick = () => {
      sfx("click");
      ctx.getSalvageView?.()?.dispose?.(); ctx.setSalvageView?.(null);
      getMashupStage()?.dispose?.(); setMashupStage(null);
      ctx.open("飞船工坊", 0);
    };
    $("workshop-tab-forge").onclick = () => { sfx("click"); activeTab = "forge"; showBadgeWall = false; renderWorkshop(); };
    $("workshop-tab-mashup").onclick = () => { sfx("click"); activeTab = "mashup"; showBadgeWall = false; renderWorkshop(); };
    $("workshop-tab-wreckage").onclick = () => { sfx("click"); activeTab = "wreckage"; showBadgeWall = false; renderWorkshop(); };
    $("workshop-tab-tools").onclick = () => { sfx("click"); activeTab = "tools"; showBadgeWall = false; renderWorkshop(); };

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
      window.AUDIO_MANAGER?.setBgmScene?.("explore");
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
                  '<button id="salvage-back-map" class="item-choice">✕ ' + t(ctx.getReturnBaseTab?.() ? "返回基地" : "返回星图") + '</button>' +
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
      if (tabTools) { tabTools.textContent = "🛒 " + t("补给"); tabTools.classList.toggle("is-active", activeTab === "tools"); }
      if (hangarBtn) hangarBtn.textContent = "🚀 " + t("停机坪");
      if (closeBtn) closeBtn.textContent = "✕ " + t(ctx.getReturnBaseTab?.() ? "返回基地" : "返回");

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
            const recraftLocked = mod && journey.threat?.stolenWeapons?.includes(mod.id) && !(journey.threat?.recraftedWeapons || []).includes(mod.id);
            if (!mod || (shipUnlocked.has(mod.id) && !recraftLocked) || !mod.cost) return;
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
              shipUnlocked.add(mod.id); journey.newGearIds = [...new Set([...(journey.newGearIds || []), mod.id])];
              if (recraftLocked) {
                if (!Array.isArray(journey.threat.recraftedWeapons)) journey.threat.recraftedWeapons = [];
                journey.threat.recraftedWeapons.push(mod.id);
              }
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
        body.innerHTML = starShopMarkup();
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
        $("mashup-result")?.scrollIntoView?.({ block: "nearest" });
        window.PLAY_EXPERIENCE.reveal(mashupResult, ctx, () => { showBadgeWall = true; renderWorkshop(); }, (mod) => { if (mod?.id) window.__HANGAR_FOCUS_MOD__ = mod.id; getMashupStage()?.dispose?.(); setMashupStage(null); ctx.open("飞船工坊", 0); });
      });
      body.querySelectorAll("[data-go-explore]").forEach((btn) => {
        btn.onclick = () => {
          if (!window.FEATURE_PROGRESS.require(ctx, "explore")) return;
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
      $("workshop-badges-btn")?.addEventListener("click", () => {
        sfx("click");
        showBadgeWall = true;
        renderWorkshop();
      });
      $("workshop-badges-back")?.addEventListener("click", () => { sfx("click"); showBadgeWall = false; renderWorkshop(); });
      body.querySelectorAll("[data-badge-equip]").forEach(btn => { btn.onclick = () => { sfx("click"); window.__HANGAR_FOCUS_MOD__ = btn.dataset.badgeEquip; getMashupStage()?.dispose?.(); setMashupStage(null); ctx.open("飞船工坊", 0); }; });

      body.querySelectorAll("[data-star-buy]").forEach((btn) => {
        btn.onclick = () => {
          const id = btn.dataset.starBuy;
          if (!journey.starTech || typeof journey.starTech !== "object") journey.starTech = { hpLv: 0, atkLv: 0 };
          const st = journey.starTech;
          const costMap = { "mashup-box": 10, "tac-card": 6, "warp-ticket": 8, "energy-pack": 5, "tech-hp": 6 + (st.hpLv || 0) * 4, "tech-atk": 8 + (st.atkLv || 0) * 5 };
          const cost = costMap[id] ?? 999;
          if (getStars() < cost) { sfx("error"); return; }
          if (id === "mashup-box") {
            addStars(-cost);
            const bDrop = M?.grantDrop?.(journey, "scavenge-base");
            const aDrop = M?.grantDrop?.(journey, "scavenge-attr");
            shopFeedback = { key: "开启混搭盲盒！获得 {base} + {attr}！", params: { base: bDrop ? (bDrop.item.emoji + t(bDrop.item.name)) : "", attr: aDrop ? (aDrop.item.emoji + t(aDrop.item.name)) : "" } };
          } else if (id === "tac-card") {
            const avail = ["shield", "overdrive", "repair"].filter((k) => (journey.cards?.[k] || 0) < 5);
            if (!avail.length) return;
            addStars(-cost);
            const c = grantTacticalCard(avail[Math.floor(Math.random() * avail.length)]);
            shopFeedback = { key: "补给完成！获得战术卡「{card}」×1！", params: { card: t(c.name) } };
          } else if (id === "warp-ticket") {
            addStars(-cost);
            journey.teleportTickets = (journey.teleportTickets || 0) + 1;
            shopFeedback = { key: "兑换成功！任意传送翼 +1（现有 {n} 张）。", params: { n: journey.teleportTickets } };
          } else if (id === "energy-pack") {
            if (J.normalizeEnergy(journey.energy).value >= J.CAP) return;
            addStars(-cost);
            journey.energy = J.addEnergy(journey.energy, 5);
            shopFeedback = { key: "能量已注入！体力恢复至 {cur}/{cap}。", params: { cur: journey.energy.value, cap: J.CAP } };
          } else if (id === "tech-hp") {
            addStars(-cost);
            st.hpLv = (st.hpLv || 0) + 1;
            shopFeedback = { key: "🛡️ 星核耐久微调升至 Lv.{lv}！总耐久永久 +{val}。", params: { lv: st.hpLv, val: st.hpLv * 4 } };
          } else if (id === "tech-atk") {
            addStars(-cost);
            st.atkLv = (st.atkLv || 0) + 1;
            shopFeedback = { key: "🔥 星核火力微调升至 Lv.{lv}！全武器火力永久 +{val}。", params: { lv: st.atkLv, val: st.atkLv * 2 } };
          }
          sfx("victory");
          sdk?.happytime?.();
          getMashupStage()?.updateStock?.(getPairStock());
          renderInventory(); tickJourney(); board?.(); saveGame(); renderWorkshop();
        };
      });
    }
    setActiveEventRefresh(renderWorkshop);
    renderWorkshop(); finish();
  }

  function showShipyard(ctx, applyEventHeader, setTitleState, setDescState, setFinishLabelKey, openKind = "飞船工坊") {
    const {
      $, t, sfx, sdk, C, resolveParams, getJourney, getMaterials, getShipUnlocked, getShipLoadout,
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
    setDescState({ key: "点击悬浮战舰或四周标签，查看状态并配置出击模块！" });
    setFinishLabelKey("返回星图");
    let inBattle = false;
    let activeDrawer = (() => { const fmId = window.__HANGAR_FOCUS_MOD__; if (fmId) { window.__HANGAR_FOCUS_MOD__ = null; const fm = shipModules.find(x => x.id === fmId); if (fm) return fm.slot; } return null; })(); // null | "船体" | "引擎" | "武器" | "外挂" | "status" | "prep" | "power"
    let slotElemFilter = "all";
    let selectedShieldInfo = null;
    let selectedModInfo = null;
    let pendingInstallId = null;
    let prepFeedback = null;
    let repairFeedback = null;
    let justInstalled = false;
    const card = $("event-card");
    const pendingEncounterMode = openKind === "敌机巡逻" ? "skirmish" : openKind === "精英护航" ? "elite" : null;
    const isBattlePrep = !!pendingEncounterMode || ((ctx.getActiveFloorNum?.() || 0) > 0 && !!ctx.getFloorSpec?.(ctx.getActiveFloorNum()).isBoss);

    const closeHangar = () => {
      window.TUTORIAL_SPOTLIGHT?.dismiss?.();
      sfx("click");
      card?.classList.remove("is-fullscreen-3d", "is-hangar-3d");
      if (ctx.returnToOrigin) ctx.returnToOrigin();
      else {
        ctx.closeEventOverlay?.();
        const idleHint = ctx.getIdleBoardHint?.();
        if (idleHint) setBoardMessage(idleHint.key, idleHint.params);
      }
    };

    function buildEncounterConfig(mode, planetId, floorNum) {
      const fSpec = ctx.getFloorSpec?.(floorNum, planetId) || { zone: "森林", tier: 1 };
      const flSp = C.getFloorEnemySpecies?.(planetId, floorNum) || { type: "bio", weak: "magnetic", skirmishName: "外星先遣无人机", eliteName: "铁幕护航巡洋舰" };
      const zoneMat = ({ 森林: "木料", 海岸: "导线", 遗迹: "齿轮" })[fSpec.zone] || "木料";
      const isElite = mode === "elite";
      const earlyMult = (planetId === 1 && floorNum <= 2) ? 0.55 : (planetId === 1 && floorNum <= 4) ? 0.75 : 1;
      const scale = (1 + (planetId - 1) * 0.3) * (1 + (floorNum - 1) * 0.05) * earlyMult;
      return {
        name: isElite ? flSp.eliteName : flSp.skirmishName,
        combatMode: mode,
        difficulty: isElite ? "hard" : "normal",
        difficultyLabel: isElite ? "精英编队" : "巡逻小队",
        difficultyIcon: isElite ? "🟠" : "🟢",
        planetId,
        bossFloor: floorNum,
        wave: Math.max(1, Math.ceil(floorNum / 4)),
        type: flSp.type,
        weak: flSp.weak,
        zone: fSpec.zone,
        hp: Math.round((isElite ? 48 : 32) * scale),
        shield: Math.round((isElite ? 20 : 8) * scale),
        attack: Math.max(6, Math.round((isElite ? 14 : 11) * (1 + (planetId - 1) * 0.22) * (1 + (floorNum - 1) * 0.038) * earlyMult)),
        scale: isElite ? 1.02 : 0.92,
        rewardStars: isElite ? 4 + Math.floor(planetId / 2) : 2 + Math.floor(planetId / 2),
        rewardMat: zoneMat,
        rewardMatCount: isElite ? 2 : 1,
        dropsWreckage: isElite
      };
    }

    function fightEncounter(mode) {
      window.FEATURE_PROGRESS.leave();
      inBattle = true;
      sdk?.gameplayStart?.();
      card?.classList.remove("is-hangar-3d");
      card?.classList.add("is-fullscreen-3d");
      $("finish-event").hidden = true;
      const activePid = ctx.getActivePlanet?.()?.id || 1;
      const floorNum = ctx.getActiveFloorNum?.() || 1;
      const enc = buildEncounterConfig(mode, activePid, floorNum);
      enc.lockedWeapons = (journey.threat?.stolenWeapons || []).filter(id => !(journey.threat?.recraftedWeapons || []).includes(id));
      const homePerks = getHomePerks();
      let encWon = false;
      let encWonStars = enc.rewardStars;
      window.BATTLE_SCENE.mount({
        container: c, modules: shipModules, loadout: shipLoadout, unlocked: [...shipUnlocked],
        battleNumber: getBattleCount() + 1, buffs: journey.buffs, enemyConfig: enc, homePerks,
        speciesShields: journey.speciesShields || {},
        onConsumeShield: (sid) => { if ((journey.speciesShields?.[sid] || 0) > 0) journey.speciesShields[sid]--; },
        shipDamaged: !!journey.shipDamaged, tempMashup: journey.tempMashup || null,
        onExit: () => {
          card?.classList.remove("is-fullscreen-3d", "is-hangar-3d");
          if (encWon) {
            finish(encWonStars, { cleared: true, combatWon: true, floorNum });
            ctx.closeEventOverlay?.();
          } else {
            drawShip();
            finish(0, { cleared: false });
          }
          board();
          saveGame();
        },
        onResult: (result) => {
          incBattleCount(); renderGuide();
          journey.tempMashup = null;
          if (!result.won && !(activePid === 1 && floorNum <= 4)) journey.shipDamaged = true;
          if (result.won) {
            encWon = true;
            sdk?.happytime?.();
            const multLoot = journey.buffs?.doubleLootOnce ? 2 : 1;
            if (journey.buffs?.doubleLootOnce) journey.buffs.doubleLootOnce = false;
            encWonStars = enc.rewardStars * multLoot;
            const gainedMat = enc.rewardMatCount * multLoot;
            addStars(encWonStars);
            materials[enc.rewardMat] += gainedMat;
            const drop = window.MASHUP_DATA?.grantDrop?.(journey, enc.zone || "森林");
            let podLine = "";
            if (enc.dropsWreckage) {
              window.MASHUP_DATA?.addWreckagePods?.(journey, 1);
              podLine = " · 🛸 " + t("拖回外星残骸 ×1");
            }
            const dropText = drop ? (" · 🧪 " + drop.item.emoji + t(drop.item.name) + " ×1") : "";
            const dblTag = multLoot > 1 ? " · 🌀 " + t("双倍战利品") : "";
            setPendingIslandEffect("upgrade-glow");
            result.rewardHeadline = "🏆 " + t("第 {floor} 关空战清剿胜利！", { floor: floorNum });
            result.rewardDetail = t("获得 +{stars} 星、{mat} ×{cnt}", { stars: encWonStars, mat: t(enc.rewardMat), cnt: gainedMat }) + dropText + podLine + dblTag;
            setBoardMessage("🎉 击退第 {floor} 关敌机！获得 +{stars} 星{extra}。", { floor: floorNum, stars: encWonStars, extra: enc.dropsWreckage ? " 与外星残骸舱" : "" });
          } else {
            window.PLAY_EXPERIENCE.defeat(ctx, enc, false);
            result.rewardHeadline = "🛠️ " + t("暂避锋芒 · 整备再战");
            result.rewardDetail = t("巡逻撤退不扣基地完好度；可前往工坊混搭更强武器或利用克制属性再挑战！");
            setBoardMessage("已从第 {floor} 关巡逻编队安全撤离，整备后可随时再战。", { floor: floorNum });
          }
          if (result.won) finish(encWonStars, { cleared: true, combatWon: true, floorNum, deferUi: true });
          renderInventory(); saveGame();
        }
      });
    }

    function drawShip() {
      inBattle = false;
      window.AUDIO_MANAGER?.setBgmScene?.("hangar");
      applyEventHeader();
      card?.classList.add("is-fullscreen-3d", "is-hangar-3d");
      $("finish-event").hidden = true;
      const slotDefs = [
        { slot: "船体", icon: "🛡️", cls: "slot-hull" },
        { slot: "引擎", icon: "🚀", cls: "slot-engine" },
        { slot: "武器", icon: "🔫", cls: "slot-weapon" },
        { slot: "外挂", icon: "🧪", cls: "slot-gadget" }
      ];
      const activePlanet = ctx.getActivePlanet?.() || { id: 1, name: "漂流樱云母星", floors: 15 };
      const featureLocks = window.FEATURE_PROGRESS.getLocks(journey, ctx.getPreviewMode?.());
      const activeF = ctx.getActiveFloorNum?.() || 0;
      const boss = !isBattlePrep ? { name: "日常整备", type: "none", weak: "none", hp: 0, shield: 0, attack: 0, rewardStars: 0, rewardMat: "木料", rewardMatCount: 0 } : pendingEncounterMode ? buildEncounterConfig(pendingEncounterMode, activePlanet.id, Math.max(1, activeF)) : getCurrentBoss();
      const th = journey.threat;
      const perks = getHomePerks();
      const myPwr = getPlayerCombatPower(isBattlePrep ? boss : null);
      const bossPwr = getBossCombatPower(boss);
      const elemMeta = C.ELEMENT_META || {
        bio: { id: "bio", icon: "🌱", name: "生物能", counters: "gravity", color: "#4ade80" },
        gravity: { id: "gravity", icon: "🪨", name: "引力", counters: "cryo", color: "#c084fc" },
        cryo: { id: "cryo", icon: "❄️", name: "冷凝", counters: "thermal", color: "#38bdf8" },
        thermal: { id: "thermal", icon: "🔥", name: "热能", counters: "magnetic", color: "#fb923c" },
        magnetic: { id: "magnetic", icon: "🧲", name: "磁能", counters: "bio", color: "#60a5fa" },
        pulse: { id: "pulse", icon: "⚪", name: "脉冲", counters: null, color: "#fde047" }
      };
      const elemOrder = ["bio", "gravity", "cryo", "thermal", "magnetic", "pulse"];
      const eqHull = shipModules.find(m => m.id === shipLoadout.船体) || shipModules[0];
      const eqEngine = shipModules.find(m => m.id === shipLoadout.引擎) || shipModules[3];
      const eqWeapon = shipModules.find(m => m.id === shipLoadout.武器) || shipModules[6];
      const eqGadget = shipLoadout.外挂 ? shipModules.find(m => m.id === shipLoadout.外挂) : null;
      const eqWeaponElem = elemMeta[eqWeapon?.type || "pulse"] || elemMeta.pulse;
      const eqWeaponCounters = eqWeaponElem.id === boss.weak || eqWeaponElem.counters === boss.type;
      const eqWeaponWeak = elemMeta[boss.type]?.counters === eqWeaponElem.id;

      const formatPartCounts = (list) => {
        const counts = {};
        (list || []).forEach(pk => { counts[pk] = (counts[pk] || 0) + 1; });
        return Object.entries(counts).map(([pk, n]) => (C.SHIP_PARTS_META?.[pk]?.emoji || "") + t(getResName(pk)) + (n > 1 ? " ×" + n : "")).join(t("、"));
      };

      const iconHtml = (m, sz = "md") => window.SHIP_VISUALS?.renderModuleIcon?.(m, sz) || m?.emoji || "❔";
      const stolenSet = new Set(journey.threat?.stolenWeapons || []);
      const recraftedSet = new Set(journey.threat?.recraftedWeapons || []);
      const renderModuleCard = (m, isCounterPick) => {
        const unlocked = shipUnlocked.has(m.id), active = shipLoadout[m.slot] === m.id;
        const stolen = stolenSet.has(m.id) && !recraftedSet.has(m.id);
        const canAfford = m.cost && Object.entries(m.cost).every(([k, n]) => getResCount(k) >= n);
        const stat = m.hp ? t("耐久 {hp} · 护甲 {armor}", { hp: m.hp, armor: m.armor })
          : m.speed ? t("机动 {speed}", { speed: m.speed })
          : m.gadgetDesc ? t(m.gadgetDesc)
          : t("火力 {damage} · {kind}", { damage: m.damage, kind: t(elemMeta[m.type]?.name || "脉冲") });
        const actionBtn = stolen
          ? '<button type="button" class="item-choice" data-goto-forge="' + m.id + '">🔨 ' + t("前往工坊重制") + '</button>'
          : unlocked
            ? (active
                ? (m.slot === "外挂" || (m.slot === "武器" && m.id !== "weapon-basic")
                    ? '<button type="button" class="item-choice hangar-unequip-btn" data-unequip-slot="' + m.slot + '">✕ ' + t("卸下") + '</button>'
                    : '<span class="equipment-required-note">' + t(m.slot === "武器" ? "基础武器常驻，可替换" : "必需装备，可替换，不能留空") + '</span>')
                : '<button type="button" class="item-choice hangar-grab-btn" data-grab-equip="' + m.id + '">✋ ' + t("抓起安装") + '</button>')
            : '<button type="button" class="item-choice" data-goto-forge="' + m.id + '">🛠️ ' + t("前往工坊打造") + '</button>';
        if (!unlocked && !stolen) {
          const openInfo = selectedModInfo === m.id;
          const infoHtml = openInfo
            ? '<div class="mod-info-card"><small>' + t("所需材料：{cost}", { cost: m.cost ? formatCost(m.cost) : t("基础模块") }) + '</small>' +
              (m.cost ? window.HOME_SYSTEM?.renderMissingSourceChips(m.cost, 0, ctx) || "" : "") +
              '<button type="button" class="item-choice" data-goto-forge="' + m.id + '">🛠️ ' + t("前往工坊打造") + '</button></div>'
            : "";
          return '<div class="ship-module-wrap"><div class="ship-module is-locked-mod"><div><b>' + iconHtml(m, "sm") + ' ' + t(m.name) + '</b><small>' + stat + '</small></div>' +
            '<button type="button" class="mod-bang-btn" data-mod-info="' + m.id + '" aria-label="' + t("获取说明") + '">❗</button></div>' + infoHtml + '</div>';
        }
        const missingRow = (!unlocked || stolen) && m.cost ? window.HOME_SYSTEM?.renderMissingSourceChips(m.cost, 0, ctx) || "" : "";
        const dragAttr = unlocked && !active && !stolen ? ' data-drag-equip="' + m.id + '"' : "";
        const stolenTag = stolen ? '<span class="hangar-stolen-tag">🛸 ' + t("已被敌舰缴获") + '</span>' : "";
        return '<div class="ship-module ' + (active ? "is-equipped " : "") + (isCounterPick ? "is-counter-pick" : "") + '"' + dragAttr + '><div><b>' + iconHtml(m, "sm") + ' ' + t(m.name) + (isCounterPick ? ' <span class="counter-badge">⭐ ' + t("克制") + '</span>' : '') + stolenTag + '</b><small>' + stat + (stolen ? ' · ' + t("击败首领免费夺回，或直接重制新枪") : '') + '</small>' + missingRow + '</div>' + actionBtn + '</div>';
      };

      const risk = isBattlePrep ? window.BOSS_SPECIES?.evaluateLoadoutRisk?.(boss.type, shipLoadout, shipModules, journey.speciesShields || {}) : null;
      const riskSlots = new Set(risk?.vulnerableSlots || []);
      const slotLvs = journey.slotLevels || { 船体: 1, 引擎: 1, 武器: 1, 外挂: 1 };
      const slotNodesHtml = slotDefs.map(({ slot, icon, cls }) => {
        const eqMod = shipModules.find(m => m.id === shipLoadout[slot]);
        const isSelected = activeDrawer === slot;
        const isRisk = riskSlots.has(slot) && !risk?.protected;
        const badgeHtml = isRisk
          ? '<span class="hangar-stolen-tag">⚠️ ' + t("受克") + '</span>'
          : (slot === "武器" || slot === "外挂") && (eqMod?.type === boss.weak || elemMeta[eqMod?.type]?.counters === boss.type)
            ? '<span class="hangar-node-tag">⭐ ' + t("克制") + '</span>'
            : (eqMod ? '<span class="hangar-node-ok">Lv.' + (slotLvs[slot] || 1) + '</span>' : '<span class="hangar-node-empty">' + t("待配") + '</span>');
        const isNewSlot = (journey.newGearIds || []).some(id => shipModules.find(m => m.id === id)?.slot === slot);
        return '<button type="button" class="hangar25d-label ' + cls + (isSelected ? " is-selected" : "") + (isRisk ? " is-risk-warn" : "") + '" data-hangar-drawer="' + slot + '"><div class="hangar-node-top"><span>' + icon + ' ' + t(slot) + (isNewSlot ? '<em class="hangar-new-pip">NEW</em>' : '') + '</span>' + badgeHtml + '</div><div class="hangar-node-body"><span class="hangar-node-emoji">' + (eqMod ? iconHtml(eqMod, "md") : "❔") + '</span><b>' + (eqMod ? t(eqMod.name) : t("未装配")) + '</b></div></button>';
      }).join("");

      const rewardPreview = boss.rewardPart
        ? t("+{stars} 星 · {mat} ×{matCount} · {part} · {card}", { stars: boss.rewardStars, mat: t(boss.rewardMat), matCount: boss.rewardMatCount, part: t(getResName(boss.rewardPart)), card: t(tacticalCards.find(x => x.id === boss.rewardCard)?.name || "过载卡") })
        : t("+{stars} 星 · {mat} ×{matCount} · {card}", { stars: boss.rewardStars, mat: t(boss.rewardMat), matCount: boss.rewardMatCount, card: t(tacticalCards.find(x => x.id === boss.rewardCard)?.name || "护盾卡") });

      const wornSh = journey.buffs.activeSpeciesShield ? window.BOSS_SPECIES?.SPECIES_SHIELDS?.[journey.buffs.activeSpeciesShield] : null;
      const activeBuffChips = [
        wornSh ? '<span class="perk-chip">' + wornSh.emoji + ' ' + t(wornSh.name) + ' ✓' + t("已佩戴") + '</span>' : "",
        journey.buffs.glitchGuard ? '<span class="perk-chip">🛡️ ' + t("护盾 +15") + '</span>' : "",
        journey.buffs.bossShieldBreak ? '<span class="perk-chip">📡 ' + t("敌盾 -{pct}%", { pct: Math.round(journey.buffs.bossShieldBreak * 100) }) + '</span>' : "",
        journey.buffs.challengeShield ? '<span class="perk-chip">⏱️ ' + t("校准盾 +{n}", { n: journey.buffs.challengeShield }) + '</span>' : "",
        journey.buffs.firstStrikeCrit ? '<span class="perk-chip">⚡ ' + t("首击1.5倍") + '</span>' : "",
        journey.buffs.overchargeAtk ? '<span class="perk-chip">🔥 ' + t("火力 +{n}", { n: journey.buffs.overchargeAtk }) + '</span>' : "",
        journey.buffs.fruitPower ? '<span class="perk-chip">🍎 ' + t("+4攻+6盾") + '</span>' : "",
        journey.buffs.doubleLootOnce ? '<span class="perk-chip">🌀 ' + t("双倍战利品") + '</span>' : ""
      ].filter(Boolean);

      const alienPartsList = boss.alienParts || [];
      const alienBonus = getAlienPartBonus?.() || { atk: 0, siege: 0, shield: 0, hp: 0 };
      const stolenList = [...stolenSet];
      const stolenNames = stolenList.map(id => { const m = shipModules.find(x => x.id === id); return m ? m.emoji + t(m.name) : id; }).join(t("、"));
      const alienPartsHtml = (alienPartsList.length
        ? '<div class="hangar-alien-alert">🛸 ' + t("敌舰已缴获 {n} 件配件（击退可全额夺回）：", { n: alienPartsList.length }) +
          formatPartCounts(alienPartsList) +
          '（' + t("火力+{atk} 护盾+{shield}", { atk: alienBonus.atk, shield: alienBonus.shield }) + '）</div>'
        : "") +
        (stolenList.length ? '<div class="hangar-alien-alert">⚠️ ' + t("敌舰已挂载你被缴获的武器：{list}（战中反击 · 击败夺回）", { list: stolenNames }) + '</div>' : "");

      const pState = ctx.getPlanetState?.(activePlanet.id) || { highestFloor: journey.highestFloor || 1 };
      const activeFSpec = activeF > 0 ? ctx.getFloorSpec?.(activeF, activePlanet.id) : null;
      const bossFloor = boss.bossFloor || ctx.getNextBossFloorForPlanet?.(activePlanet.id) || 5;
      const floorsToBoss = Math.max(0, bossFloor - (pState.highestFloor || 1));
      const canFightNow = isBattlePrep && (!!pendingEncounterMode || (activeF > 0 && !!activeFSpec?.isBoss && activeF <= (pState.highestFloor || 1)));
      const diffPill = '<span class="boss-tier-pill is-' + (boss.difficulty || "normal") + '">' + (boss.difficultyIcon || "🟢") + ' ' + t(boss.difficultyLabel || "普通星舰") + '</span>';
      const elemName = (k) => t(({ bio: "生物能", thermal: "热能", gravity: "引力", magnetic: "磁能", cryo: "冷凝" })[k] || "脉冲");
      const shieldCardCount = Math.max(0, journey.cards?.shield || 0);
      const overdriveCardCount = Math.max(0, journey.cards?.overdrive || 0);
      const repairCardCount = Math.max(0, journey.cards?.repair || 0);
      const overdriveActive = (journey.buffs.overchargeAtk || 0) >= 5 && !!journey.buffs.firstStrikeCrit;
      const hpMult = journey.shipDamaged ? 0.8 : 1;
      const totalHp = Math.round((eqHull.hp + (perks.bonusHp || 0)) * 2.75 * hpMult);
      const totalShield = Math.round((8 + (eqEngine.speed || 2) + (perks.bonusShield || 0) + (journey.buffs.challengeShield || 0) + (journey.buffs.glitchGuard ? 15 : 0) + (journey.buffs.fruitPower ? 6 : 0)) * 2.3);
      const totalAtk = eqWeapon.damage + (perks.bonusDamage || 0) + (journey.buffs.overchargeAtk || 0) + (journey.buffs.fruitPower ? 4 : 0);

      let drawerHtml = "";
      let popoverHtml = "";
      if (activeDrawer) {
        let drawerTitle = "";
        let drawerBody = "";
        if (activeDrawer === "status") {
          drawerTitle = "📊 " + t("战舰状态总览");
          const matchupText = eqWeaponCounters
            ? "⭐ " + t("当前武器克制敌方（+50%伤害 & 双倍破盾）")
            : eqWeaponWeak
              ? "⚠️ " + t("当前武器被敌方克制（-35%伤害），建议切换")
              : t("当前属性中性，切换弱点属性「{weak}」可增伤 50%", { weak: elemName(boss.weak) });
          drawerBody =
            '<div class="hangar-status-grid">' +
              '<div class="hangar-stat-box"><small>❤️ ' + t("战舰总耐久") + '</small><b>' + totalHp + (journey.shipDamaged ? " 💢" : "") + '</b><span>' + t(eqHull.name) + ' (+' + (perks.bonusHp || 0) + ')</span></div>' +
              '<div class="hangar-stat-box"><small>🛡️ ' + t("最大护盾") + '</small><b>' + totalShield + '</b><span>' + t("机动 {spd} · 护甲 {arm}", { spd: eqEngine.speed || 2, arm: eqHull.armor || 0 }) + '</span></div>' +
              '<div class="hangar-stat-box"><small>🔥 ' + t("武器火力") + '</small><b>' + totalAtk + '</b><span>' + eqWeaponElem.icon + ' ' + t(eqWeaponElem.name) + '</span></div>' +
              '<div class="hangar-stat-box"><small>🧪 ' + t("外挂绝技") + '</small><b>' + (eqGadget ? iconHtml(eqGadget, "sm") : "—") + '</b><span>' + (eqGadget ? t(eqGadget.name) : t("未装配")) + '</span></div>' +
            '</div>' +
            (journey.tempMashup ? '<div class="hangar-temp-note">🧪 ' + t("临时奇葩副炮已挂载：{emoji} {name}（下战自动助战 1 场）", { emoji: journey.tempMashup.emoji, name: journey.tempMashup.name }) + '</div>' : "") +
            (isBattlePrep
              ? '<div class="hangar-boss-bar" style="margin-top:8px"><div class="hangar-boss-head"><b>🛸 ' + t("第 {floor} 关：{boss}", { floor: bossFloor, boss: t(boss.name) }) + ' ' + diffPill + '</b><span class="hangar-pwr-pill ' + (myPwr >= bossPwr ? "is-strong" : "is-warn") + '">⚔️ ' + myPwr + ' / ' + bossPwr + '</span></div><div class="hangar-boss-sub"><span>' + matchupText + '</span><small>' + t("掉落：{reward}", { reward: rewardPreview }) + '</small></div>' + alienPartsHtml + (activeBuffChips.length ? '<div class="ship-buff-row">' + activeBuffChips.join("") + '</div>' : "") + '</div>'
              : (activeBuffChips.length ? '<div class="ship-buff-row" style="margin-top:8px">' + activeBuffChips.join("") + '</div>' : ""));
          drawerHtml =
            '<div class="hangar25d-drawer-backdrop" id="hangar-drawer-backdrop">' +
              '<section class="hangar25d-drawer" role="dialog" aria-label="' + drawerTitle + '">' +
                '<div class="hangar25d-drawer-head"><b>' + drawerTitle + '</b><button type="button" id="hangar-drawer-close" class="hud3d-ghost-btn">✕</button></div>' +
                '<div class="hangar25d-drawer-body">' + drawerBody + '</div>' +
              '</section>' +
            '</div>';
        } else if (activeDrawer === "prep") {
          const starOc = !!journey.buffs.starOvercharge;
          drawerTitle = "🧪 " + t("战前补给与战术卡");
          drawerBody =
            (prepFeedback ? '<div class="hangar-prep-toast">' + t(prepFeedback.key, resolveParams(prepFeedback.params)) + '</div>' : "") +
            '<p class="hangar-prep-hint">' + t("消耗果实、战术卡或星币叠加开局增益；再次点击已激活项可取消并全额退还。") + '</p>' +
            '<div class="hangar-prep-bar">' +
              '<button type="button" id="ship-eat-fruit" class="hangar-prep-chip ' + (journey.buffs.fruitPower ? "is-active" : "") + '" ' + (!journey.garden.fruits && !journey.buffs.fruitPower ? "disabled" : "") + '>🍎 ' + (journey.buffs.fruitPower ? t("果实 ✓·卸下") : t("吃果 ({n})", { n: journey.garden.fruits })) + '</button>' +
              '<button type="button" class="hangar-prep-chip ' + (journey.buffs.glitchGuard ? "is-active" : "") + '" data-hangar-card="shield" ' + (shieldCardCount <= 0 && !journey.buffs.glitchGuard ? "disabled" : "") + '>🛡️ ' + (journey.buffs.glitchGuard ? t("护盾卡 ✓·卸下") : t("护盾卡") + ' ×' + shieldCardCount) + '</button>' +
              '<button type="button" class="hangar-prep-chip ' + (overdriveActive ? "is-active" : "") + '" data-hangar-card="overdrive" ' + (overdriveCardCount <= 0 && !overdriveActive ? "disabled" : "") + '>⚡ ' + (overdriveActive ? t("过载卡 ✓·卸下") : t("过载卡") + ' ×' + overdriveCardCount) + '</button>' +
              '<button type="button" class="hangar-prep-chip" data-hangar-card="repair" ' + (repairCardCount <= 0 ? "disabled" : "") + '>🔧 ' + t("急修卡") + ' ×' + repairCardCount + '</button>' +
              '<button type="button" id="ship-star-overcharge" class="hangar-prep-chip ' + (starOc || overdriveActive ? "is-active" : "") + '" ' + (!starOc && (overdriveActive || getStars() < 4) ? "disabled" : "") + '>✨ ' + t(starOc ? "过载+4·卸下" : overdriveActive ? "已由过载卡+5" : "4★火力+4") + '</button>' +
              (journey.islandIntegrity < 100 ? '<button type="button" id="ship-star-repair" class="hangar-prep-chip" ' + (getStars() < 4 ? "disabled" : "") + '>🏛️ ' + t("4★修岛 ({pct}%)", { pct: journey.islandIntegrity }) + '</button>' : "") +
            '</div>' +
            (!featureLocks.cards ? '<small>' + t("完整卡牌功能将在首领后开放，已获得的补给现在就能使用。") + '</small>' : '') +
            (window.BOSS_SPECIES?.renderShieldSectionHtml?.(journey.speciesShields || {}, selectedShieldInfo, t, journey.buffs.activeSpeciesShield || null, featureLocks.explore) || "") +
            (activeBuffChips.length ? '<div class="ship-buff-row">' + activeBuffChips.join("") + '</div>' : "");
          drawerHtml =
            '<div class="hangar25d-drawer-backdrop" id="hangar-drawer-backdrop">' +
              '<section class="hangar25d-drawer" role="dialog" aria-label="' + drawerTitle + '">' +
                '<div class="hangar25d-drawer-head"><b>' + drawerTitle + '</b><button type="button" id="hangar-drawer-close" class="hud3d-ghost-btn">✕</button></div>' +
                '<div class="hangar25d-drawer-body">' + drawerBody + '</div>' +
              '</section>' +
            '</div>';
        } else if (activeDrawer === "power") {
          drawerTitle = "⚔️ " + t("战力提升指南");
          drawerBody = window.BOSS_SPECIES?.renderPowerGuideHtml?.({ myPwr, bossPwr, boss, hull: eqHull, engine: eqEngine, weapon: eqWeapon, gadget: eqGadget, perks, buffs: journey.buffs, slotLevels: slotLvs, elemMeta, tr: t }) || "";
          drawerHtml = '<div class="hangar25d-drawer-backdrop" id="hangar-drawer-backdrop"><section class="hangar25d-drawer" role="dialog" aria-label="' + drawerTitle + '"><div class="hangar25d-drawer-head"><b>' + drawerTitle + '</b><button type="button" id="hangar-drawer-close" class="hud3d-ghost-btn">✕</button></div><div class="hangar25d-drawer-body">' + drawerBody + '</div></section></div>';
        } else if (activeDrawer === "repair") {
          drawerTitle = t("🔧 战机维修中心");
          drawerBody = (repairFeedback ? '<div class="hangar-prep-toast">' + t(repairFeedback.key, resolveParams(repairFeedback.params)) + '</div>' : "") + '<p class="hangar-prep-hint">' + t("战损会降低 20% 出战耐久，可消耗材料精修或直接免费应急整备恢复。") + '</p><div class="hangar-prep-bar">' +
            '<button type="button" id="hangar-repair-basic" class="item-choice">🔧 ' + t("基础修（木×2 导×1 齿×1）") + '</button>' +
            '<button type="button" id="hangar-repair-part" class="item-choice">💠 ' + t("精修（钛板/合金梁 ×1）") + '</button>' +
            '<button type="button" id="hangar-repair-ad" class="item-choice">🎬 ' + t("广告免费精修") + '</button>' +
            '<button type="button" id="hangar-repair-free" class="item-choice hangar-prep-chip is-active">🛠️ ' + t("免费应急整备（恢复基础耐久）") + '</button></div>';
          drawerHtml = '<div class="hangar25d-drawer-backdrop" id="hangar-drawer-backdrop"><section class="hangar25d-drawer" role="dialog" aria-label="' + drawerTitle + '"><div class="hangar25d-drawer-head"><b>' + drawerTitle + '</b><button type="button" id="hangar-drawer-close" class="hud3d-ghost-btn">✕</button></div><div class="hangar25d-drawer-body">' + drawerBody + '</div></section></div>';
        } else {
          const slotDef = slotDefs.find(s => s.slot === activeDrawer) || slotDefs[0];
          const posCls = ({ 船体: "pos-hull", 引擎: "pos-engine", 武器: "pos-weapon", 外挂: "pos-gadget" })[activeDrawer] || "pos-hull";
          const curSlotLv = slotLvs[activeDrawer] || 1;
          const upSpec = C.getSlotUpgradeCost?.(activeDrawer, curSlotLv);
          const gainText = ({ 船体: "+6耐 +1甲", 引擎: "+4盾 +0.4速", 武器: "+3火力", 外挂: "+3盾 +2火力" })[activeDrawer] || "+3火力";
          const canUp = upSpec && getStars() >= upSpec.stars && Object.entries(upSpec.cost).every(([k, n]) => getResCount(k) >= n);
          const slotUpHtml = '<div class="hangar-slot-upgrade-bar"><div><b>⚡ ' + t("{slot}槽位 Lv.{lv}/{max}", { slot: t(activeDrawer), lv: curSlotLv, max: C.SLOT_UPGRADE_MAX || 10 }) + '</b><small>' + (upSpec ? t("下级 {gain} · 需 {cost} + {stars}★", { gain: t(gainText), cost: formatCost(upSpec.cost), stars: upSpec.stars }) : t("已满级 · 战力巅峰！")) + '</small>' + (upSpec && !canUp ? window.HOME_SYSTEM?.renderMissingSourceChips(upSpec.cost, Math.max(0, upSpec.stars - getStars()), ctx) || "" : "") + '</div>' + (upSpec ? '<button type="button" class="primary-button" data-upgrade-slot="' + activeDrawer + '" ' + (canUp ? "" : "disabled") + '>⚡ ' + t("强化") + '</button>' : '') + '</div>';
          drawerTitle = slotDef.icon + " " + t("{slot}装配", { slot: t(activeDrawer) });
          const activeSlotModules = shipModules.filter(m => m.slot === activeDrawer);
          if (activeDrawer !== "武器" && activeDrawer !== "外挂") {
            drawerBody = slotUpHtml + '<div class="hangar-pop-tip">✋ ' + t("按住「抓起安装」直接拖向战机，或轻点收起列表后拖至高亮挂点") + '</div>' +
              activeSlotModules.map(m => renderModuleCard(m, false)).join("");
          } else {
            const tabItems = [
              { id: "all", label: t("全部") },
              { id: "counter", label: "⭐ " + t("克制") },
              ...["bio", "gravity", "cryo", "thermal", "magnetic"].map(k => ({ id: k, label: elemMeta[k].icon + t(elemMeta[k].name) }))
            ];
            const tabsHtml = '<div class="hangar-elem-tabs">' + tabItems.filter(tb => isBattlePrep || tb.id !== "counter").map(tb => '<button type="button" class="hangar-elem-tab' + (slotElemFilter === tb.id ? " is-active" : "") + '" data-elem-tab="' + tb.id + '">' + tb.label + '</button>').join("") + '</div>';
            const counterStrip = '<div class="element-counter-strip">' + t("五行相克：🌱生物 → 🪨引力 → ❄️冷凝 → 🔥热能 → 🧲磁能（克制 +50% · 拖向战机安装）") + '</div>';
            const sortedElems = [...elemOrder].filter(elKey => {
              if (slotElemFilter === "all") return true;
              if (slotElemFilter === "counter") return elKey === boss.weak || elemMeta[elKey]?.counters === boss.type;
              return elKey === slotElemFilter;
            }).sort((a, b) => {
              const ac = a === boss.weak || elemMeta[a]?.counters === boss.type ? 0 : 1;
              const bc = b === boss.weak || elemMeta[b]?.counters === boss.type ? 0 : 1;
              return ac - bc;
            });
            drawerBody = slotUpHtml + tabsHtml + counterStrip + (sortedElems.map(elKey => {
              const items = activeSlotModules.filter(m => (m.type || "pulse") === elKey);
              if (!items.length) return "";
              const em = elemMeta[elKey];
              const isCounter = elKey === boss.weak || em?.counters === boss.type;
              const groupTitle = em.icon + ' ' + t(em.name) + (em.counters ? ' → ' + t("克{target}", { target: t(elemMeta[em.counters]?.name || "") }) : ' · ' + t("通用"));
              return '<div class="weapon-elem-group ' + (isCounter ? "is-counter-pick" : "") + '">' +
                '<div class="weapon-elem-head"><span>' + groupTitle + '</span>' + (isCounter ? '<span class="counter-tag">⭐ ' + t("克制") + '</span>' : '') + '</div>' +
                items.map(m => renderModuleCard(m, isCounter)).join("") +
              '</div>';
            }).join("") || '<p class="hangar-pop-tip">' + t("该属性暂无可选模块，点击顶部「全部」查看全部装备。") + '</p>');
          }
          popoverHtml =
            '<section class="hangar25d-popover ' + posCls + '" role="dialog" aria-label="' + drawerTitle + '">' +
              '<div class="hangar25d-drawer-head"><b>' + drawerTitle + '</b><button type="button" id="hangar-drawer-close" class="hud3d-ghost-btn">✕</button></div>' +
              '<div class="hangar25d-drawer-body">' + drawerBody + '</div>' +
            '</section>';
        }
      }

      const pendingMod = pendingInstallId ? shipModules.find(m => m.id === pendingInstallId) : null;
      const shipMarkup = window.SHIP_VISUALS?.renderHangarShipMarkup
        ? window.SHIP_VISUALS.renderHangarShipMarkup({ loadout: shipLoadout, modules: shipModules, damaged: !!journey.shipDamaged, tempMashup: journey.tempMashup, highlightSlot: pendingMod?.slot || null, activeSpeciesShield: journey.buffs.activeSpeciesShield || null })
        : '<img class="hangar25d-ship-img" src="assets/shooter/player_ship.png?v=cg-v48" draggable="false" alt="">';
      const floatingPieceHtml = pendingMod && !activeDrawer
        ? '<div class="hangar-floating-piece" id="hangar-floating-piece" data-floating-equip="' + pendingMod.id + '" title="' + t(pendingMod.name) + '">' +
            '<span class="hangar-floating-icon">' + iconHtml(pendingMod, "lg") + '</span>' +
            '<button type="button" class="hangar-floating-cancel" id="hangar-cancel-pending" aria-label="' + t("取消") + '">✕</button>' +
          '</div>'
        : "";

      const repairHtml = journey.shipDamaged
        ? '<button type="button" class="hangar25d-repair-pill" data-hangar-drawer="repair">⚠️ ' + t("战机战损 (-20% 耐久) · 点击修复") + '</button>'
        : (repairFeedback ? '<div class="hangar25d-repair-ok"><b>' + t(repairFeedback.key, resolveParams(repairFeedback.params)) + '</b></div>' : "");

      const pLabel = activePlanet.nameParams ? t(activePlanet.name, activePlanet.nameParams) : t(activePlanet.name);
      c.innerHTML =
        '<div class="hangar25d-shell" style="--ship-aura:' + (eqWeaponElem.color || "#38bdf8") + '">' +
          '<img class="hangar25d-bg" src="assets/hangar-bay-bg.jpg?v=cg-v48" draggable="false" alt="">' +
          '<div class="hangar25d-vignette"></div>' +
          '<header class="hangar25d-top">' +
            '<div class="hangar25d-boss-pill">' +
              '<div class="hangar25d-boss-row">' +
                '<b>' + (activePlanet.emoji || "🛸") + ' ' + pLabel + ' · F' + bossFloor + ' ' + t(boss.name) + '</b>' + diffPill +
                '<button type="button" class="hangar-pwr-pill ' + (myPwr >= bossPwr ? "is-strong" : "is-warn") + '" data-hangar-drawer="power">⚔️ ' + myPwr + '/' + bossPwr + ' ⓘ</button>' +
              '</div>' +
              '<small>' + (elemMeta[boss.type]?.icon || "🛸") + ' ' + elemName(boss.type) + ' · ⭐ ' + t("弱点：{weak}", { weak: elemName(boss.weak) }) + (risk?.species?.trait ? ' · ' + t(risk.species.trait) : '') + ' · ' + (pendingEncounterMode ? t("🎯 战前机库整备") : floorsToBoss === 0 ? t("🎯 已抵近首领关") : t("距首领还差 {n} 层", { n: floorsToBoss })) + '</small>' +
              ((() => {
                if (!(window.HUD_PANELS?.getFeatureLocks?.(journey, ctx.getPreviewMode?.())?.base)) return '';
                const wornMatch = !!(risk?.shieldMeta && journey.buffs.activeSpeciesShield === risk.shieldMeta.id);
                if (wornMatch) return '<div class="hangar-risk-strip is-safe"><span>' + risk.shieldMeta.emoji + ' ' + t("已佩戴「{shield}」免疫首领特技", { shield: t(risk.shieldMeta.name) }) + '</span></div>';
                if (risk?.vulnerableSlots?.length && !risk?.protected) {
                  if (!window.FEATURE_PROGRESS.getLocks(journey, ctx.getPreviewMode?.()).explore && risk.shieldCount <= 0) return '<div class="hangar-risk-strip is-safe"><span>' + t("护盾来源：{zone}探险 · 击败第 5 关首领后开放。护盾不是必需品，可换装或走位应对。", { zone: t(risk.species.exploreZone) }) + '</span></div>';
                  const actBtn = risk.shieldCount > 0
                    ? '<button type="button" class="locate-chip" data-hangar-drawer="prep">' + risk.shieldMeta.emoji + ' ' + t("佩戴防护盾") + '</button>'
                    : '<button type="button" class="locate-chip" data-go-shield="' + risk.species.exploreZone + '" title="' + t("去{zone}拿{shield}", { zone: t(risk.species.exploreZone), shield: t(risk.shieldMeta.name) }) + '">❗ ' + t("获取防护盾") + '</button>';
                  return '<div class="hangar-risk-strip"><span>⚠️ ' + t("部分装备受克") + '</span>' + actBtn + '</div>';
                }
                return '';
              })()) +
            '</div>' +
            '<button type="button" id="hangar-close-btn" class="hud3d-ghost-btn">✕ ' + t(ctx.getReturnBaseTab?.() ? "返回基地" : "返回") + '</button>' +
          '</header>' +
          '<main class="hangar25d-stage">' +
            '<svg class="hangar25d-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
              '<line x1="20" y1="22" x2="43" y2="42"/><line x1="80" y1="22" x2="57" y2="42"/>' +
              '<line x1="20" y1="74" x2="43" y2="56"/><line x1="80" y1="74" x2="57" y2="56"/>' +
            '</svg>' +
            '<div class="hangar25d-holo-pad"></div>' +
            '<div class="hangar25d-ship-center">' +
              '<div class="hangar25d-ship-aura"></div>' +
              '<button type="button" id="hangar-ship-dropzone" class="hangar25d-ship-btn' + (justInstalled ? " is-just-installed" : "") + (pendingMod ? " is-awaiting-drop" : "") + '" data-hangar-drawer="status" aria-label="' + t("查看飞船状态") + '">' +
                shipMarkup +
              '</button>' +
              '<button type="button" class="hangar25d-status-pill' + (activeDrawer === "status" ? " is-selected" : "") + '" data-hangar-drawer="status">' +
                '📊 ' + t("飞船状态") + ' · 🛡️' + totalHp + (journey.shipDamaged ? "💢" : "") + ' ⚡' + (eqEngine.speed || 2) + ' 🔥' + totalAtk +
              '</button>' +
              repairHtml +
            '</div>' +
            slotNodesHtml +
            floatingPieceHtml +
            popoverHtml +
          '</main>' +
          '<footer class="hangar25d-dock">' +
            '<button type="button" id="hangar-prep-btn" class="hangar25d-dock-btn' + (activeDrawer === "prep" ? " is-selected" : "") + '" data-hangar-drawer="prep">🧪 ' + t("战前补给") + (activeBuffChips.length ? ' <em class="hangar25d-dot">' + activeBuffChips.length + '</em>' : '') + '</button>' +
            '<button type="button" id="hangar-open-workshop" class="hangar25d-dock-btn">🛠️ ' + t("工坊") + '</button>' +
            (!isBattlePrep ? '<button id="start-battle" class="primary-button">' + t("返回地图") + '</button>' : canFightNow ? '<button id="start-battle" class="primary-button">⚔️ ' + t(pendingEncounterMode && !journey.buffs?.pendingTeleportBattle ? "发射迎战 · ⚡1" : !pendingEncounterMode ? "挑战首领 · 免费" : "发射迎战 · 免费") + '</button>' : '<button id="start-battle" class="primary-button" disabled>🔒 ' + t("第{floor}关迎战", { floor: bossFloor }) + '</button>') +
          '</footer>' +
          drawerHtml +
        '</div>';
      justInstalled = false;
      if (!isBattlePrep) {
        c.querySelector('.hangar25d-boss-pill').innerHTML = '<b>🚀 ' + t("停机坪 · 日常整备") + '</b><small>' + t("在这里换装、维修与查看属性。请从地图选择战斗关卡，才会显示敌情和克制建议。") + '</small>';
        c.querySelectorAll('.hangar-boss-bar, .hangar-risk-strip').forEach(element => element.remove());
      }
      const retry = window.PLAY_EXPERIENCE.record(boss);
      if (isBattlePrep && retry.captured && !retry.won && !retry.intelSeen) {
        const intel = document.createElement('p'); intel.className = 'hangar-captured-intel'; intel.textContent = t("敌人挂载了上次缴获的「{weapon}」，击败即可夺回。再次失败不再追加缴获或强化。", { weapon: t(shipModules.find(module => module.id === retry.captured)?.name || retry.captured) }); c.querySelector('.hangar25d-boss-pill').append(intel);
      }
      if (isBattlePrep && (retry.attempts || 0) >= 3 && !retry.aidUsed) {
        const aid = document.createElement('button'); aid.type = 'button'; aid.className = 'item-choice'; aid.textContent = t("领取重试援助"); aid.onclick = () => { window.PLAY_EXPERIENCE.assistance(ctx, boss); drawShip(); }; c.querySelector('.hangar25d-boss-pill').append(aid);
      }

      window.HOME_SYSTEM?.bindLocateButtons(c, ctx);
      c.querySelectorAll("[data-locate-res]").forEach(btn => btn.onclick = () => {
        sfx("click");
        const key = btn.dataset.locateRes;
        const zoneSrc = C.RESOURCE_SOURCES?.[key]?.exploreZone;
        const canExplore = window.HUD_PANELS?.getFeatureLocks?.(journey, ctx.getPreviewMode?.())?.explore !== false;
        if (zoneSrc && canExplore) {
          card?.classList.remove("is-fullscreen-3d", "is-hangar-3d");
          ctx.closeEventOverlay?.();
          ctx.setActiveFloorNum?.(0);
          window.TILE_EVENTS?.exploreRegion?.(ctx, zoneSrc);
        } else {
          card?.classList.remove("is-fullscreen-3d", "is-hangar-3d");
          ctx.locateResource?.(key);
        }
      });
      c.querySelectorAll("[data-mod-info]").forEach(btn => btn.onclick = (e) => {
        e.stopPropagation();
        sfx("click");
        selectedModInfo = selectedModInfo === btn.dataset.modInfo ? null : btn.dataset.modInfo;
        drawShip();
      });
      $("hangar-close-btn")?.addEventListener("click", closeHangar);
      c.querySelectorAll("[data-hangar-drawer]").forEach(btn => btn.onclick = () => {
        const target = btn.dataset.hangarDrawer;
        if (btn.id === "hangar-ship-dropzone" && pendingInstallId) {
          installModule(pendingInstallId);
          return;
        }
        sfx("click");
        pendingInstallId = null;
        if (target !== "prep") prepFeedback = null;
        if (activeDrawer !== target) { slotElemFilter = "all"; if (journey.newGearIds?.length) journey.newGearIds = journey.newGearIds.filter(id => shipModules.find(m => m.id === id)?.slot !== target); }
        activeDrawer = activeDrawer === target ? null : target;
        drawShip();
      });
      c.querySelectorAll("[data-elem-tab]").forEach(btn => btn.onclick = (e) => {
        e.stopPropagation();
        sfx("click");
        slotElemFilter = btn.dataset.elemTab;
        drawShip();
      });
      c.querySelectorAll("[data-shield-info]").forEach(btn => btn.onclick = (e) => {
        e.stopPropagation();
        sfx("click");
        const sid = btn.dataset.shieldInfo;
        selectedShieldInfo = selectedShieldInfo === sid ? null : sid;
        drawShip();
      });
      c.querySelectorAll("[data-equip-shield]").forEach(btn => btn.onclick = () => {
        const sid = btn.dataset.equipShield;
        const meta = window.BOSS_SPECIES?.SPECIES_SHIELDS?.[sid];
        if (!meta) return;
        if (journey.buffs.activeSpeciesShield === sid) {
          journey.buffs.activeSpeciesShield = null;
          journey.speciesShields[sid] = Math.min(5, (journey.speciesShields[sid] || 0) + 1);
          selectedShieldInfo = null;
          prepFeedback = { key: "↩️ 已卸下「{name}」，已退回背包。", params: { name: t(meta.name) } };
          sfx("click"); renderInventory(); saveGame(); drawShip();
          return;
        }
        const cnt = journey.speciesShields?.[sid] || 0;
        if (cnt <= 0) { sfx("click"); selectedShieldInfo = sid; drawShip(); return; }
        const prev = journey.buffs.activeSpeciesShield;
        if (prev) journey.speciesShields[prev] = Math.min(5, (journey.speciesShields[prev] || 0) + 1);
        journey.speciesShields[sid] = cnt - 1;
        journey.buffs.activeSpeciesShield = sid;
        selectedShieldInfo = null;
        prepFeedback = { key: "✅ 已佩戴「{name}」：下战开局护罩展开，专克物种免疫受克并挡 2 次禁锢！", params: { name: t(meta.name) } };
        sfx("victory"); renderInventory(); saveGame(); drawShip();
      });
      c.querySelectorAll("[data-unequip-slot]").forEach(btn => btn.onclick = (e) => {
        e.stopPropagation();
        const scrollTop = c.querySelector('.hangar25d-popover .hangar25d-drawer-body')?.scrollTop || 0;
        const slot = btn.dataset.unequipSlot;
        if (!["外挂", "武器"].includes(slot) || !shipLoadout[slot] || shipLoadout[slot] === "weapon-basic") return;
        const removed = shipModules.find(mod => mod.id === shipLoadout[slot]);
        shipLoadout[slot] = slot === "武器" ? "weapon-basic" : null;
        window.PLAY_EXPERIENCE.toast(t(slot === "武器" ? "已卸下「{name}」，改用基础脉冲发射器。" : "↩️ 已卸下「{name}」，已退回背包。", { name: t(removed?.name || "") }));
        sfx("click"); saveGame(); drawShip();
        const body = c.querySelector('.hangar25d-popover .hangar25d-drawer-body'); if (body) body.scrollTop = scrollTop;
      });
      c.querySelectorAll("[data-power-go]").forEach(btn => btn.onclick = () => {
        sfx("click");
        const act = btn.dataset.powerGo;
        if (act === "weapon") { activeDrawer = "武器"; slotElemFilter = "counter"; drawShip(); }
        else if (act === "slot") { activeDrawer = "船体"; drawShip(); }
        else if (act === "prep") { activeDrawer = "prep"; drawShip(); }
        else if (act === "base") { card?.classList.remove("is-fullscreen-3d", "is-hangar-3d"); ctx.closeEventOverlay?.(); ctx.openBaseHub3D?.("upgrade"); }
      });
      c.querySelectorAll("[data-upgrade-slot]").forEach(btn => btn.onclick = () => {
        const slot = btn.dataset.upgradeSlot;
        const lv = journey.slotLevels?.[slot] || 1;
        const spec = C.getSlotUpgradeCost?.(slot, lv);
        if (!spec || getStars() < spec.stars || !Object.entries(spec.cost).every(([k, n]) => getResCount(k) >= n)) { sfx("error"); return; }
        spendResCost(spec.cost); addStars(-spec.stars);
        if (!journey.slotLevels) journey.slotLevels = { 船体: 1, 引擎: 1, 武器: 1, 外挂: 1 };
        journey.slotLevels[slot] = lv + 1;
        justInstalled = true; sfx("victory"); renderInventory(); board(); saveGame(); drawShip();
      });
      c.querySelectorAll("[data-recraft-weapon]").forEach(btn => btn.onclick = () => {
        const mod = shipModules.find(x => x.id === btn.dataset.recraftWeapon);
        if (!mod?.cost || !Object.entries(mod.cost).every(([k, n]) => getResCount(k) >= n)) { sfx("error"); return; }
        spendResCost(mod.cost);
        shipUnlocked.add(mod.id);
        if (!Array.isArray(journey.threat.recraftedWeapons)) journey.threat.recraftedWeapons = [];
        if (!journey.threat.recraftedWeapons.includes(mod.id)) journey.threat.recraftedWeapons.push(mod.id);
        shipLoadout[mod.slot] = mod.id;
        justInstalled = true; sfx("victory"); renderInventory(); board(); saveGame(); drawShip();
      });
      c.querySelectorAll("[data-go-shield]").forEach(btn => btn.onclick = () => {
        if (!window.FEATURE_PROGRESS.require(ctx, "explore")) return;
        sfx("click");
        card?.classList.remove("is-fullscreen-3d", "is-hangar-3d");
        ctx.closeEventOverlay?.();
        const zone = btn.dataset.goShield;
        ctx.setActiveFloorNum?.(0);
        window.TILE_EVENTS?.exploreRegion?.(ctx, zone);
      });
      $("hangar-drawer-close")?.addEventListener("click", () => { sfx("click"); activeDrawer = null; prepFeedback = null; drawShip(); });
      $("hangar-drawer-backdrop")?.addEventListener("click", (e) => {
        if (e.target.id === "hangar-drawer-backdrop") { sfx("click"); activeDrawer = null; prepFeedback = null; drawShip(); }
      });
      $("hangar-cancel-pending")?.addEventListener("click", (e) => {
        e.stopPropagation();
        sfx("click");
        pendingInstallId = null;
        drawShip();
      });
      const runPrep = (kind) => {
        const fb = window.BOSS_SPECIES?.togglePrepBuff?.(kind, ctx);
        if (!fb) return;
        prepFeedback = fb;
        renderInventory(); board(); ctx.tickJourney?.(); saveGame(); drawShip();
      };
      c.querySelectorAll("[data-hangar-card]").forEach(btn => { btn.onclick = () => runPrep(btn.dataset.hangarCard); });
      const installModule = (modId) => {
        const m = shipModules.find(x => x.id === modId);
        if (!m || !shipUnlocked.has(m.id)) return;
        sfx("assemble");
        shipLoadout[m.slot] = m.id;
        if (journey.newGearIds?.length) journey.newGearIds = journey.newGearIds.filter(id => id !== m.id);
        pendingInstallId = null;
        activeDrawer = null;
        justInstalled = true;
        saveGame();
        drawShip();
      };
      const bindDragInstaller = (el, modId, isFromPopover) => {
        el.addEventListener("pointerdown", (e) => {
          if (e.target.closest("[data-goto-forge], .hangar-floating-cancel")) return;
          const mod = shipModules.find(x => x.id === modId);
          const shipDrop = $("hangar-ship-dropzone");
          const popoverEl = c.querySelector(".hangar25d-popover");
          if (!mod || !shipDrop) return;
          const startX = e.clientX, startY = e.clientY;
          let ghost = null, dragging = false;
          const onMove = (ev) => {
            if (!dragging && Math.hypot(ev.clientX - startX, ev.clientY - startY) > 6) {
              dragging = true;
              if (popoverEl) popoverEl.classList.add("is-hidden-drag");
              shipDrop.classList.add("is-awaiting-drop");
              ghost = document.createElement("div");
              ghost.className = "hangar-drag-ghost";
              ghost.innerHTML = iconHtml(mod, "drag");
              document.body.appendChild(ghost);
            }
            if (!dragging) return;
            ghost.style.left = ev.clientX + "px";
            ghost.style.top = ev.clientY + "px";
            const r = shipDrop.getBoundingClientRect();
            const inside = ev.clientX >= r.left - 28 && ev.clientX <= r.right + 28 && ev.clientY >= r.top - 28 && ev.clientY <= r.bottom + 28;
            shipDrop.classList.toggle("is-drop-ready", inside);
          };
          const onUp = (ev) => {
            window.removeEventListener("pointermove", onMove);
            window.removeEventListener("pointerup", onUp);
            window.removeEventListener("pointercancel", onUp);
            shipDrop.classList.remove("is-drop-ready");
            if (ghost) ghost.remove();
            if (dragging) {
              const r = shipDrop.getBoundingClientRect();
              const inside = ev.clientX >= r.left - 28 && ev.clientX <= r.right + 28 && ev.clientY >= r.top - 28 && ev.clientY <= r.bottom + 28;
              if (inside) installModule(modId);
              else {
                if (popoverEl) popoverEl.classList.remove("is-hidden-drag");
                if (!pendingInstallId) shipDrop.classList.remove("is-awaiting-drop");
              }
            } else if (isFromPopover) {
              activeDrawer = null;
              pendingInstallId = modId;
              sfx("click");
              drawShip();
            } else {
              installModule(modId);
            }
          };
          window.addEventListener("pointermove", onMove);
          window.addEventListener("pointerup", onUp);
          window.addEventListener("pointercancel", onUp);
        });
      };
      c.querySelectorAll("[data-drag-equip]").forEach((cardEl) => {
        bindDragInstaller(cardEl, cardEl.dataset.dragEquip, true);
      });
      const floatingEl = $("hangar-floating-piece");
      if (floatingEl) bindDragInstaller(floatingEl, floatingEl.dataset.floatingEquip, false);
      $("hangar-repair-basic")?.addEventListener("click", () => {
        const cost = { 木料: 2, 导线: 1, 齿轮: 1 };
        const enough = Object.entries(cost).every(([k, n]) => getResCount(k) >= n);
        if (!enough) { sfx("error"); repairFeedback = { key: "还缺：{missing}", params: { missing: formatMissingCost(cost) } }; drawShip(); return; }
        spendResCost(cost);
        journey.shipDamaged = false; activeDrawer = null; justInstalled = true;
        repairFeedback = { key: "✨ 焊接完成！战机已恢复满分耐久。" };
        sfx("victory"); renderInventory(); board(); saveGame(); drawShip();
      });
      $("hangar-repair-free")?.addEventListener("click", () => {
        journey.shipDamaged = false; activeDrawer = null; justInstalled = true;
        repairFeedback = { key: "🛠️ 应急整备完成！战机已恢复可出战状态。" };
        sfx("victory"); board(); saveGame(); drawShip();
      });
      $("hangar-repair-part")?.addEventListener("click", () => {
        const pk = getResCount("titaniumPlate") > 0 ? "titaniumPlate" : getResCount("alloyBeam") > 0 ? "alloyBeam" : null;
        if (!pk) { sfx("error"); repairFeedback = { key: "缺少钛合金板或星际合金梁（打残骸或探索获取）。" }; drawShip(); return; }
        spendResCost({ [pk]: 1 });
        journey.shipDamaged = false; activeDrawer = null; justInstalled = true;
        repairFeedback = { key: "✨ 合金精修完成！战机焕然一新。" };
        sfx("victory"); renderInventory(); board(); saveGame(); drawShip();
      });
      $("hangar-repair-ad")?.addEventListener("click", async () => {
        const btn = $("hangar-repair-ad");
        if (btn) btn.disabled = true;
        const res = await sdk?.requestRewardedAd?.();
        if (res?.rewarded) {
          journey.shipDamaged = false; activeDrawer = null; justInstalled = true;
          repairFeedback = { key: "🎬 广告紧急焊接完成！战机已恢复满分耐久。" };
          sfx("victory"); sdk?.happytime?.(); saveGame(); drawShip();
        } else if (res?.disabled) {
          repairFeedback = { key: "当前试玩阶段暂未开放广告，请直接使用免费应急修补或材料修复。" };
          drawShip();
        } else {
          if (btn) btn.disabled = false;
          repairFeedback = { key: "广告未完成，战机尚未修复。" };
          drawShip();
        }
      });
      c.querySelectorAll("[data-goto-forge]").forEach(btn => btn.onclick = () => {
        if (!window.FEATURE_PROGRESS.require(ctx, "base")) return;
        sfx("click"); card?.classList.remove("is-hangar-3d"); ctx.openWorkshopForModule?.(btn.dataset.gotoForge);
      });
      $("hangar-open-workshop")?.addEventListener("click", () => {
        if (!window.FEATURE_PROGRESS.require(ctx, "base")) return;
        sfx("click"); card?.classList.remove("is-hangar-3d"); ctx.openWorkshopForModule?.(null);
      });
      $("ship-eat-fruit")?.addEventListener("click", () => runPrep("fruit"));
      $("ship-star-overcharge")?.addEventListener("click", () => runPrep("starOvercharge"));
      $("ship-star-repair")?.addEventListener("click", () => {
        if (getStars() < 4 || journey.islandIntegrity >= 100) return;
        sfx("victory"); addStars(-4); journey.islandIntegrity = Math.min(100, journey.islandIntegrity + 25);
        prepFeedback = { key: "✅ 已修复基地完好度至 {pct}%！", params: { pct: journey.islandIntegrity } };
        board(); saveGame(); drawShip();
      });
      $("start-battle").onclick = () => { if (!isBattlePrep) { closeHangar(); return; } if (!canFightNow) return; if (pendingEncounterMode) { if (!ctx.consumeBattleEnergy?.()) return; } else ctx.recordDailyAction?.(); window.TUTORIAL_SPOTLIGHT?.advanceTo?.(4); window.TUTORIAL_SPOTLIGHT?.dismiss?.(); sfx("click"); if (pendingEncounterMode) fightEncounter(pendingEncounterMode); else fight(); };
      window.TUTORIAL_SPOTLIGHT?.onHangarDraw?.({ activeDrawer, hasStartBtn: !!canFightNow, onCloseDrawer: () => { activeDrawer = null; prepFeedback = null; drawShip(); }, onRefresh: drawShip });
    }

    function fight() {
      window.FEATURE_PROGRESS.leave();
      inBattle = true;
      sdk?.gameplayStart?.();
      card?.classList.remove("is-hangar-3d");
      card?.classList.add("is-fullscreen-3d");
      $("finish-event").hidden = true;
      const lockedWpns = (journey.threat?.stolenWeapons || []).filter(id => !(journey.threat?.recraftedWeapons || []).includes(id));
      const waveBoss = { ...getCurrentBoss(), planetId: ctx.getActivePlanet?.()?.id || 1, combatMode: "boss", lockedWeapons: lockedWpns };
      const homePerks = getHomePerks();
      const shieldMitigated = !!journey.buffs?.glitchGuard;
      let lastBattleWon = false;
      let conqueredPlanetOutcome = null;
      window.BATTLE_SCENE.mount({
        container: c, modules: shipModules, loadout: shipLoadout, unlocked: [...shipUnlocked],
        battleNumber: getBattleCount() + 1, buffs: journey.buffs, enemyConfig: waveBoss, homePerks,
        shipDamaged: !!journey.shipDamaged, tempMashup: journey.tempMashup || null,
        speciesShields: journey.speciesShields || {},
        onConsumeShield: (k) => { if (journey.speciesShields?.[k] > 0) { journey.speciesShields[k]--; saveGame(); } },
        onExit: async () => {
          card?.classList.remove("is-fullscreen-3d", "is-hangar-3d");
          if (journey.islandIntegrity <= 0) {
            showIslandCrash();
          } else if (lastBattleWon) {
            await sdk?.requestMidgameAd?.();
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
          journey.tempMashup = null;
          if (!result.won && !((ctx.getActivePlanet?.()?.id || 1) === 1 && (ctx.getActiveFloorNum?.() || 99) <= 4)) journey.shipDamaged = true;
          if (result.won) {
            lastBattleWon = true;
            window.PLAY_EXPERIENCE.victory(waveBoss);
            sdk?.happytime?.();
            const multLoot = journey.buffs?.doubleLootOnce ? 2 : 1;
            if (journey.buffs?.doubleLootOnce) journey.buffs.doubleLootOnce = false;
            const gainedStars = (waveBoss.rewardStars || 5) * multLoot;
            const gainedMat = (waveBoss.rewardMatCount || 0) * multLoot;
            addStars(gainedStars);
            if (waveBoss.rewardMat && gainedMat) materials[waveBoss.rewardMat] += gainedMat;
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
            const reclaimedWpns = [...(waveBoss.stolenWeapons || [])].filter(id => !(journey.threat.recraftedWeapons || []).includes(id));
            journey.threat.stolenWeapons = (journey.threat.stolenWeapons || []).filter(id => !(waveBoss.stolenWeapons || []).includes(id));
            journey.threat.recraftedWeapons = (journey.threat.recraftedWeapons || []).filter(id => !(waveBoss.stolenWeapons || []).includes(id));
            if (reclaimedWpns.length && shipLoadout.武器 === "weapon-basic") shipLoadout.武器 = reclaimedWpns[0];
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
            const partCounts = {};
            reclaimed.forEach(pk => { partCounts[pk] = (partCounts[pk] || 0) + 1; });
            const reclaimList = Object.entries(partCounts).map(([pk, n]) => (C.SHIP_PARTS_META?.[pk]?.emoji || "") + t(getResName(pk)) + (n > 1 ? " ×" + n : ""));
            reclaimedWpns.forEach(id => { const m = shipModules.find(x => x.id === id); if (m) reclaimList.push(m.emoji + t(m.name)); });
            const reclaimNotice = reclaimList.length
              ? " · 🧲 " + t("夺回外星缴获装备：{list}", { list: reclaimList.join(t("、")) })
              : "";
            const wreckageNotice = " · 🛸 " + t("拖回外星战舰残骸 ×1（回基地工坊拆解）") + (bossDrop ? " + " + bossDrop.item.emoji + t(bossDrop.item.name) : "");
            const dblNotice = multLoot > 1 ? " · 🌀 " + t("传送翼双倍战利品") : "";
            const rewardSummary = (waveBoss.rewardPart
              ? t("获得 +{stars} 星、{mat} ×{cnt}、{part} 与策略卡「{card}」", { stars: gainedStars, mat: t(waveBoss.rewardMat), cnt: gainedMat, part: t(getResName(waveBoss.rewardPart)), card: t(cardMeta.name) })
              : t("获得 +{stars} 星、{mat} ×{cnt} 与策略卡「{card}」", { stars: gainedStars, mat: t(waveBoss.rewardMat), cnt: gainedMat, card: t(cardMeta.name) })) +
              " · +1 🌀 " + t("任意传送翼") + " & +1 🎲 " + t("幸运骰") + wreckageNotice + reclaimNotice + unlockNotice + dblNotice;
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
            const retry = window.PLAY_EXPERIENCE.defeat(ctx, waveBoss);
            journey.threat.alertActive = false;
            journey.threat.overdueRolls = 0;
            renderInventory(); board();
            result.rewardHeadline = t("暂时失利，整备再来");
            result.rewardDetail = t("本关累计失利 {count} 次。最多首次缴获一件武器，敌方仅攻击小幅提高 5%；重试不再追加惩罚，装备始终可以夺回。", { count: retry.attempts }) + ' ' + t("屏障挡弹就绕侧，追踪锁定先引开再变向；缺装备可去工坊重制。");
            setBoardMessage("本关重试不会继续增强敌人；可以调整装备或领取重试援助。");
          }
          saveGame();
        }
      });
    }
    setActiveEventRefresh(() => {
      if (inBattle) applyEventHeader();
      else drawShip();
    });
    drawShip();
    sdk?.gameplayStop?.();
  }

  window.SHIP_WORKSHOP = Object.freeze({ showWorkshop, showShipyard });
})();
