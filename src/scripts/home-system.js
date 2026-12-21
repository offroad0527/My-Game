/* Modular Home Building, Courtyard Free-Placement, Orchard & Resource Beacon Locator. */
(() => {
  const ORCHARD_CYCLE_MS = 10 * 60 * 1000;

  function getYardProsperity(journey) {
    const C = window.GAME_CATALOG;
    const decors = C?.YARD_DECORS || [];
    if (Array.isArray(journey.yardPlacements)) {
      return journey.yardPlacements.reduce((score, item) => {
        const d = decors.find((x) => x.id === item?.id);
        return score + (d ? d.prosperity || 0 : 0);
      }, 0);
    }
    const grid = Array.isArray(journey.yardGrid) ? journey.yardGrid : [];
    let score = 0;
    grid.forEach((id) => {
      const d = decors.find((x) => x.id === id);
      if (d) score += d.prosperity || 0;
    });
    return score;
  }

  function orchardPlotStatus(plot, now = Date.now()) {
    const elapsed = Math.max(0, now - plot.plantedAt);
    const cycle = plot.cycleMs || ORCHARD_CYCLE_MS;
    const ratio = Math.min(1, elapsed / cycle);
    const remain = Math.max(0, cycle - elapsed);
    const stage = ratio >= 1 ? 3 : ratio >= 0.6 ? 2 : ratio >= 0.25 ? 1 : 0;
    return {
      mature: ratio >= 1,
      remain,
      stage,
      icon: ["🌱", "🌿", "🌸", "🍎"][stage],
      stageName: ["嫩芽期", "抽枝期", "开花期", "挂果成熟"][stage]
    };
  }

  function renderHomePreviewSvg(lv, style) {
    const roof = ({ teal: "#4e9299", rose: "#d97b74", violet: "#7668a6" })[style] || "#4e9299";
    if (lv <= 0) {
      return '<svg class="home-svg" viewBox="0 0 180 135" aria-hidden="true">' +
        '<ellipse cx="90" cy="116" rx="58" ry="12" fill="#8bb072"/>' +
        '<rect x="52" y="92" width="76" height="16" rx="4" fill="#d9c6a3" stroke="#9d835d" stroke-width="2"/>' +
        '<line x1="64" y1="92" x2="64" y2="38" stroke="#8b6243" stroke-width="4" stroke-linecap="round"/>' +
        '<polygon points="66,40 104,50 66,62" fill="#f59e0b"/>' +
        '<circle cx="118" cy="82" r="10" fill="#63a871"/><circle cx="128" cy="87" r="7" fill="#4d915e"/>' +
      '</svg>';
    }
    const wall = ["", "#f6e3ba", "#dce8c2", "#ddd2f0", "#c8ddf2", "#fce8b8"][lv] || "#f6e3ba";
    return '<svg class="home-svg" viewBox="0 0 180 135" aria-hidden="true">' +
      '<ellipse cx="90" cy="118" rx="74" ry="12" fill="#7aa66a" opacity="0.45"/>' +
      (lv >= 5 ? '<ellipse cx="90" cy="28" rx="58" ry="11" fill="none" stroke="#fbbf24" stroke-width="4" opacity="0.9"/>' : '') +
      (lv >= 4 ? '<rect x="18" y="64" width="18" height="48" rx="3" fill="#64748b"/><circle cx="27" cy="57" r="6.5" fill="#38bdf8"/><rect x="144" y="64" width="18" height="48" rx="3" fill="#64748b"/><circle cx="153" cy="57" r="6.5" fill="#38bdf8"/>' : '') +
      (lv >= 2 ? '<rect x="108" y="34" width="12" height="22" rx="2" fill="#a87c65"/>' : '') +
      '<rect x="44" y="56" width="92" height="56" rx="7" fill="' + wall + '" stroke="#5c6b5e" stroke-width="2"/>' +
      (lv >= 3 ? '<path d="M56 56 A34 28 0 0 1 124 56 Z" fill="' + roof + '" stroke="#3b4d49" stroke-width="2"/>' : '<polygon points="34,60 90,22 146,60" fill="' + roof + '" stroke="#3b4d49" stroke-width="2" stroke-linejoin="round"/>') +
      '<rect x="80" y="78" width="20" height="34" rx="3" fill="#8b6243"/>' +
      '<rect x="54" y="70" width="17" height="17" rx="3" fill="#ffe17d" stroke="#8b6243" stroke-width="2"/>' +
      '<rect x="109" y="70" width="17" height="17" rx="3" fill="#ffe17d" stroke="#8b6243" stroke-width="2"/>' +
      (lv >= 2 ? '<circle cx="40" cy="104" r="10" fill="#5da66b"/><circle cx="140" cy="104" r="10" fill="#5da66b"/>' : '') +
      (lv >= 3 ? '<line x1="98" y1="30" x2="126" y2="12" stroke="#eab308" stroke-width="6" stroke-linecap="round"/><circle cx="128" cy="11" r="5" fill="#38bdf8"/>' : '') +
      (lv >= 5 ? '<polygon points="90,5 82,21 98,21" fill="#fde047"/>' : '') +
    '</svg>';
  }

  function renderMissingSourceChips(cost, starsNeeded, ctx) {
    const { t, C, getResCount, getResName, getStars } = ctx;
    const sources = C.RESOURCE_SOURCES || {};
    const rows = [];
    if (cost) {
      Object.entries(cost).forEach(([k, need]) => {
        const cur = getResCount(k);
        if (cur < need) {
          const src = sources[k];
          rows.push(
            '<div class="missing-source-row">' +
              '<details><summary>❌ ' + t(getResName(k)) + ' ' + cur + '/' + need + '</summary><p>' + (src ? t("来源：{hint}", { hint: t(src.exploreZone && !window.FEATURE_PROGRESS.getLocks(ctx.getJourney(), ctx.getPreviewMode?.()).explore ? "探险尚未开放，可领取有限应急补给或用基础武器重试。" : src.hint) }) : '') + '</p>' +
              (src ? '<button type="button" class="locate-chip" data-locate-res="' + k + '">📍 ' + t("地图定位") + '</button>' : '') +
              (["木料", "导线", "齿轮"].includes(k) ? '<button type="button" class="item-choice" data-emergency-resource>' + t("领取应急补给") + '</button>' : '') + '</details>' +
            '</div>'
          );
        }
      });
    }
    if (starsNeeded > 0 && getStars() < starsNeeded) {
      const src = sources.stars;
      rows.push(
        '<div class="missing-source-row">' +
          '<span>❌ ' + t("星币") + ' ' + getStars() + '/' + starsNeeded + (src ? ' · ' + t("来源：{hint}", { hint: t(src.hint) }) : '') + '</span>' +
          (src ? '<button type="button" class="locate-chip" data-locate-res="stars">📍 ' + t("地图定位") + '</button>' : '') +
        '</div>'
      );
    }
    return rows.join("");
  }

  function bindLocateButtons(root, ctx) {
    root.querySelectorAll('[data-emergency-resource]').forEach(button => { button.onclick = () => { window.PLAY_EXPERIENCE.supply(ctx); ctx.refreshCurrentEvent?.(); }; });
    root.querySelectorAll("[data-locate-res]").forEach((btn) => {
      btn.onclick = () => {
        ctx.sfx("click");
        ctx.locateResource(btn.dataset.locateRes);
      };
    });
  }

  function showHome(ctx, homeFb = null, decorFb = null, orchardFb = null) {
    const {
      $, t, sfx, sdk, C, J, resolveParams, timeLabel,
      getJourney, getMaterials, getStars, addStars, spendResCost, getResCount,
      formatCost, formatMissingItems, getHomePerks, getIslandMaxHp, getIslandCurHp, getIslandArmor,
      renderInventory, board, tickJourney, saveGame, finish,
      setActiveEventRefresh, setPendingIslandEffect
    } = ctx;

    const journey = getJourney();
    const materials = getMaterials();
    const homes = C.HOMES;
    const furnitureCatalog = C.FURNITURE_CATALOG;
    const yardDecors = C.YARD_DECORS;

    if (!Array.isArray(journey.yardGrid) || journey.yardGrid.length !== 15) journey.yardGrid = Array(15).fill(null);
    if (!Array.isArray(journey.ownedDecors)) journey.ownedDecors = ["flowerbed"];

    let curHomeFb = homeFb, curDecorFb = decorFb, curOrchardFb = orchardFb;
    let selectedYardDecor = journey.ownedDecors[0] || "flowerbed";
    let adBoxClaimed = false;

    const renderHomeBody = () => {
      const lv = journey.homeLevel, cur = homes[lv], nxt = homes[lv + 1], maxLv = homes.length - 1;
      $("event-type").textContent = t("星际基地");
      $("event-title").textContent = t("星际基地");
      $("event-description").textContent = t("建造星核总控台与基地设施、管理星球帝国图鉴，或装扮基地广场。");

      const now = Date.now();
      const plots = journey.garden.plots || [];
      const stages = ["🌱", "🌿", "🌸", "🍎"];
      const plantedIcons = plots.map(p => orchardPlotStatus(p, now).icon).join("") || Array.from({ length: Math.min(journey.garden.planted, 6) }, () => stages[1]).join("");
      const gardenIcons = [lv >= 2 ? "🌿 🌷 🌿" : "", plantedIcons].filter(Boolean).join(" ");
      const damaged = journey.islandIntegrity < 100;
      const prosperity = getYardProsperity(journey);
      const prosperityHp = Math.floor(prosperity / 20) * 5;
      const prosperityArmor = Math.floor(prosperity / 20);

      const renderFarmGridHtml = (plotsList, forHomeBody = false) => {
        const attrKey = forHomeBody ? "data-home-plot" : "data-farm-plot";
        const emptyAttr = forHomeBody ? "data-home-plant" : "data-farm-plant";
        return '<div class="farm-grid">' + Array.from({ length: 6 }, (_, idx) => {
          const plot = plotsList[idx];
          if (!plot) {
            return '<button type="button" class="farm-plot is-empty" ' + emptyAttr + '="' + idx + '" ' + (!journey.garden.saplings ? "disabled" : "") + '>' +
              '<span class="farm-tag">' + (journey.garden.saplings > 0 ? '+ ' + t("播种") : t("缺苗")) + '</span>' +
              '<div class="farm-soil-mound"><span class="farm-plus">🌱</span></div>' +
              '<small>' + t("肥沃土地 #{n}", { n: idx + 1 }) + '</small>' +
            '</button>';
          }
          const st = orchardPlotStatus(plot, now);
          const cycle = Math.max(1000, plot.cycleMs || ORCHARD_CYCLE_MS);
          const pct = Math.min(100, Math.max(6, Math.round(((now - (plot.plantedAt || now)) / cycle) * 100)));
          const cropFile = st.mature ? "crop_fruit.png" : pct >= 66 ? "crop_bloom.png" : pct >= 32 ? "crop_branch.png" : "crop_sprout.png";
          return '<button type="button" class="farm-plot ' + (st.mature ? "is-mature" : "is-growing") + '" ' + attrKey + '="' + plot.id + '" data-mode="' + (st.mature ? "harvest" : "fertilize") + '">' +
            '<span class="farm-tag ' + (st.mature ? "is-ready" : journey.garden.flowers > 0 ? "is-fert" : "") + '">' +
              (st.mature ? '🍎 ' + t("采摘") : journey.garden.flowers > 0 ? t("🌻 -3分") : '#' + (idx + 1)) +
            '</span>' +
            '<div class="farm-soil-mound"><img class="farm-crop-img" src="assets/farm/' + cropFile + '?v=cg-v48" draggable="false" alt=""></div>' +
            '<i class="farm-prog"><b style="width:' + pct + '%"></b></i>' +
            '<small class="orchard-plot-clock" data-plot-id="' + plot.id + '">' + (st.mature ? t("点击收获") : timeLabel(st.remain)) + '</small>' +
          '</button>';
        }).join("") + '</div>';
      };

      const plotsMarkup = renderFarmGridHtml(plots, true);

      const homePerks = getHomePerks();
      const perkBadges = [
        '<span class="perk-chip">🏝️ ' + t("浮岛血量 {cur}/{max} · 护甲 {armor}", { cur: getIslandCurHp(), max: getIslandMaxHp(), armor: getIslandArmor() }) + '</span>',
        '<span class="perk-chip">✨ ' + t("庭院繁荣度 {p} (+{hp}岛血 +{arm}甲)", { p: prosperity, hp: prosperityHp, arm: prosperityArmor }) + '</span>',
        homePerks.bonusHp ? '<span class="perk-chip">🛡️ ' + t("飞船耐久 +{n}", { n: homePerks.bonusHp }) + '</span>' : "",
        homePerks.bonusDamage ? '<span class="perk-chip">⚔️ ' + t("武器火力 +{n}", { n: homePerks.bonusDamage }) + '</span>' : "",
        homePerks.bonusShield ? '<span class="perk-chip">💠 ' + t("开局护盾 +{n}", { n: homePerks.bonusShield }) + '</span>' : "",
        homePerks.bonusEnergy ? '<span class="perk-chip">⚡ ' + t("战前能量 +{n}", { n: homePerks.bonusEnergy }) + '</span>' : "",
        homePerks.fastWake ? '<span class="perk-chip">🐈 ' + t("软窝：每3骰+1体 · 秒醒") + '</span>' : "",
        homePerks.lapBonusCard ? '<span class="perk-chip">🪑 ' + t("观星椅：每圈+1策略卡") + '</span>' : ""
      ].filter(Boolean).join("");

      const ladderHtml =
        '<div class="home-ladder"><b>🗺️ ' + t("浮岛家园升级路线（Lv.1 → Lv.5）") + '</b>' +
        homes.slice(1).map((tier, idx) => {
          const tierLv = idx + 1;
          const cls = lv >= tierLv ? "is-done" : lv + 1 === tierLv ? "is-next" : "";
          const badge = lv >= tierLv ? t("已建成") : lv + 1 === tierLv ? t("可建造/下一级") : t("待解锁");
          return '<div class="home-tier ' + cls + '"><div><b>Lv.' + tierLv + ' ' + t(tier.name) + ' · 🏝️' + tier.maxHp + ' ' + t("护甲") + tier.armor + '</b><small>' + formatCost(tier.cost) + ' + ' + t("星币 ×{count}", { count: tier.stars }) + ' · ' + t(tier.perk) + '</small></div><span class="home-tier-badge">' + badge + '</span></div>';
        }).join("") +
        '</div>';

      const nextMissingHtml = nxt ? renderMissingSourceChips(nxt.cost, nxt.stars, ctx) : "";

      const placements = Array.isArray(journey.yardPlacements) ? journey.yardPlacements : [];
      const stockTotal = Object.values(journey.decorStock || {}).reduce((s, n) => s + (Number(n) || 0), 0);
      const placedSummaryIcons = placements.slice(0, 10).map((p) => {
        const dec = yardDecors.find((d) => d.id === p.id);
        return dec ? '<span class="perk-chip">' + dec.icon + ' ' + t(dec.name) + '</span>' : "";
      }).join("");

      const yardHtml =
        '<div class="home-decor">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
            '<b>🏡 ' + t("庭院立体装扮（繁荣度 {p}）", { p: prosperity }) + '</b>' +
            '<span class="perk-chip">' + t("已摆 {placed} 件 · 仓库余 {stock} 件", { placed: placements.length, stock: stockTotal }) + '</span>' +
          '</div>' +
          '<p>' + t("进入独立立体庭院空间，从真实仓库拖放家具、旋转朝向或打造新装饰，保存后将同步呈现在浮岛中央！") + '</p>' +
          (placedSummaryIcons ? '<div class="perk-chip-row" style="margin:8px 0">' + placedSummaryIcons + '</div>' : '') +
          '<div style="margin-top:8px"><button type="button" id="open-decor-3d" class="primary-button">🏡 ' + t("进入立体庭院装扮") + '</button></div>' +
        '</div>';

      const freeRolls = Math.max(0, journey.freeDiceRolls || 0);
      const diceArcadeHtml =
        '<div class="recipe-card dice-arcade-entry">' +
          '<b>🎲 ' + t("幸运骰子角（彩蛋奖惩）") + '</b>' +
          '<p>' + t("随机趣味挑战搬进家园啦！免费次数：{rolls} 次（也可花 2★ 随时摇一局）。1 点触发回退小惩罚，2～5 点触发答题/找不同/星际黑市/太阳系小憩，6 点暴击大奖！", { rolls: freeRolls }) + '</p>' +
          '<button type="button" id="open-dice-arcade" class="item-choice">🎲 ' + t(freeRolls > 0 ? "免费摇幸运骰（剩 {rolls} 次）" : "花 2★ 摇幸运骰", { rolls: freeRolls }) + '</button>' +
        '</div>';

      $("event-content").innerHTML =
        '<div class="home-preview level-' + lv + ' style-' + journey.homeStyle + '"><div class="home-moon">☾</div><div class="home-art">' + renderHomePreviewSvg(lv, journey.homeStyle) + '</div><div class="home-furniture">' + furnitureCatalog.filter(item => journey.furniture.includes(item.id)).map(item => '<span title="' + t(item.name) + '">' + item.icon + '</span>').join("") + '</div><div class="home-garden">' + gardenIcons + '</div></div>' +
        '<div class="goal-card"><b>' + t(cur.name) + '</b><p>' + t("家园等级 {level}/{maxLv} · 浮岛生命 {cur}/{max} ({integrity}%)", { level: lv, maxLv, cur: getIslandCurHp(), max: getIslandMaxHp(), integrity: journey.islandIntegrity }) + '</p><small>' + t("升级家园与摆放庭院装饰可永久提升浮岛生命上限、护甲与飞船战力！") + '</small>' + (perkBadges ? '<div class="perk-chip-row">' + perkBadges + '</div>' : "") + '</div>' +
        (damaged
          ? '<div class="recipe-card"><b>🔧 ' + t("浮岛受损修复") + '</b><p>' + t("外星突袭造成浮岛破损（当前完好度 {integrity}%），使用拆解合金梁或材料即可修复 +25% 并获 +2 星。", { integrity: journey.islandIntegrity }) + '</p>' +
            '<button id="repair-island-alloy" class="item-choice" ' + (journey.shipParts.alloyBeam < 1 ? "disabled" : "") + '>🪵 ' + t("合金梁修复 (+25%)") + '</button> ' +
            '<button id="repair-island-mat" class="item-choice" ' + (materials.木料 < 1 || materials.齿轮 < 1 ? "disabled" : "") + '>🛠️ ' + t("木料+齿轮修复 (+25%)") + '</button></div>'
          : '') +
        (nxt ? '<div class="recipe-card"><b>' + t(lv ? "升级为{name}" : "建造{name}", { name: t(nxt.name) }) + '</b><p>' + formatCost(nxt.cost) + ' + ' + t("星币 ×{count}", { count: nxt.stars }) + '</p>' + nextMissingHtml + '<button id="build-home" class="item-choice">' + t(lv ? "立即升级" : "开始建造") + '</button><p id="home-feedback">' + (curHomeFb ? t(curHomeFb.key, curHomeFb.params) : "") + '</p></div>' : '<p class="home-complete">🏆 ' + t("星际要塞已封顶建成！浮岛防御力已达巅峰。") + '</p>') +
        yardHtml +
        ladderHtml +
        diceArcadeHtml +
        (lv ? '<div class="home-decor"><b>' + t("给家添点颜色") + '</b><p>' + t("外观随时可换；每件家具都会提供永久实战加成。") + '</p><div class="home-style-options">' + [["teal", "湖蓝屋顶"], ["rose", "珊瑚屋顶"], ["violet", "星夜屋顶"]].map(([id, name]) => '<button class="item-choice ' + (journey.homeStyle === id ? "is-active" : "") + '" data-home-style="' + id + '">' + t(name) + '</button>').join("") + '</div><div class="home-furniture-options">' + furnitureCatalog.map(item => '<button class="item-choice" data-furniture="' + item.id + '" ' + (journey.furniture.includes(item.id) ? "disabled" : "") + '>' + item.icon + ' ' + t(item.name) + '（' + t(item.perkDesc) + '）· ' + formatCost(item.cost) + ' + ' + t("星币 ×{count}", { count: item.stars }) + (journey.furniture.includes(item.id) ? " · " + t("已拥有") : "") + '</button>').join("") + '</div><p id="decor-feedback">' + (curDecorFb ? t(curDecorFb.key, curDecorFb.params) : "") + '</p></div>' : "") +
        '<div class="goal-card"><b>🌱 ' + t("家园种植园（慢周期生长）") + '</b><p>' + t("树苗 ×{saplings} · 种植位 {planted}/6", { saplings: journey.garden.saplings, planted: plots.length }) + '</p><p>' + t("花卉 ×{flowers} · 果实 ×{fruits}", { flowers: journey.garden.flowers, fruits: journey.garden.fruits }) + '</p>' +
          plotsMarkup +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">' +
            '<button id="plant-tree" class="item-choice" ' + (!journey.garden.saplings || plots.length >= 6 ? "disabled" : "") + '>🌱 ' + t(plots.length >= 6 ? "树林已满 (6/6)" : "种下一棵树苗") + '</button>' +
            '<button id="home-eat-fruit" class="item-choice" ' + (!journey.garden.fruits || journey.energy.value >= J.CAP ? "disabled" : "") + '>🍎 ' + t("吃 1 颗果实 (+2 体力)") + '</button>' +
            '<button id="home-fruit-buff" class="item-choice" ' + (!journey.garden.fruits || journey.buffs.fruitPower ? "disabled" : "") + '>⚔️ ' + t(journey.buffs.fruitPower ? "战前果实增益已激活" : "备战果实 (下战攻+4 盾+6)") + '</button>' +
          '</div>' +
          '<p id="orchard-feedback">' + (curOrchardFb ? t(curOrchardFb.key, resolveParams(curOrchardFb.params)) : "") + '</p>' +
        '</div>';

      bindLocateButtons($("event-content"), ctx);

      $("open-decor-3d")?.addEventListener("click", () => {
        sfx("click");
        ctx.openHomeDecor3D?.(true);
      });
      $("open-dice-arcade")?.addEventListener("click", () => {
        sfx("click");
        ctx.openHomeDiceArcade?.();
      });

      $("repair-island-alloy")?.addEventListener("click", () => {
        if (journey.shipParts.alloyBeam < 1 || journey.islandIntegrity >= 100) return;
        sfx("victory"); sdk?.happytime?.();
        journey.shipParts.alloyBeam--;
        journey.islandIntegrity = Math.min(100, journey.islandIntegrity + 25);
        addStars(2);
        curOrchardFb = { key: "已用星际合金梁修复浮岛！完好度升至 {pct}%（+2 星）", params: { pct: journey.islandIntegrity } };
        renderInventory(); board(); renderHomeBody(); saveGame();
      });
      $("repair-island-mat")?.addEventListener("click", () => {
        if (materials.木料 < 1 || materials.齿轮 < 1 || journey.islandIntegrity >= 100) return;
        sfx("victory"); sdk?.happytime?.();
        materials.木料--; materials.齿轮--;
        journey.islandIntegrity = Math.min(100, journey.islandIntegrity + 25);
        addStars(2);
        curOrchardFb = { key: "浮岛已加固修复！完好度升至 {pct}%（+2 星）", params: { pct: journey.islandIntegrity } };
        renderInventory(); board(); renderHomeBody(); saveGame();
      });

      $("plant-tree").onclick = () => {
        if (!journey.garden.saplings || (journey.garden.plots || []).length >= 6) return;
        sfx("assemble");
        journey.garden.saplings--;
        journey.garden.planted = Math.min(6, (journey.garden.plots || []).length + 1);
        journey.garden.plots.push({ id: Date.now() + Math.floor(Math.random() * 999), plantedAt: Date.now(), cycleMs: ORCHARD_CYCLE_MS });
        curOrchardFb = { key: "种下新树苗！每 10 分钟自然成熟挂果（可用夏季花卉加速）。" };
        board(); saveGame(); renderHomeBody();
      };
      $("home-eat-fruit")?.addEventListener("click", () => {
        journey.energy = J.normalizeEnergy(journey.energy);
        const gain = Math.min(2, J.CAP - journey.energy.value);
        if (!journey.garden.fruits || !gain) return;
        sfx("assemble");
        journey.garden.fruits--;
        journey.energy = J.addEnergy(journey.energy, gain);
        curOrchardFb = { key: "咬下一口香甜果肉，体力 +{gain}！", params: { gain } };
        tickJourney(); saveGame(); renderHomeBody();
      });
      $("home-fruit-buff")?.addEventListener("click", () => {
        if (!journey.garden.fruits || journey.buffs.fruitPower) return;
        sfx("victory");
        journey.garden.fruits--;
        journey.buffs.fruitPower = true;
        curOrchardFb = { key: "🍎 果实备战能量充盈！下场战斗攻击 +4、开局护盾 +6。" };
        tickJourney(); saveGame(); renderHomeBody();
      });
      $("event-content").querySelectorAll("[data-home-plant]").forEach(btn => btn.onclick = () => {
        if (!journey.garden.saplings || (journey.garden.plots || []).length >= 6) return;
        sfx("assemble");
        journey.garden.saplings--;
        journey.garden.planted = Math.min(6, (journey.garden.plots || []).length + 1);
        journey.garden.plots.push({ id: Date.now() + Math.floor(Math.random() * 999), plantedAt: Date.now(), cycleMs: ORCHARD_CYCLE_MS });
        curOrchardFb = { key: "种下新树苗！每 10 分钟自然成熟挂果（可用夏季花卉加速）。" };
        board(); saveGame(); renderHomeBody();
      });
      $("event-content").querySelectorAll("[data-home-plot]").forEach(btn => btn.onclick = () => {
        const pid = Number(btn.dataset.homePlot);
        const plot = journey.garden.plots.find(p => p.id === pid);
        if (!plot) return;
        if (btn.dataset.mode === "harvest" && orchardPlotStatus(plot).mature) {
          sfx("victory"); sdk?.happytime?.();
          journey.garden.plots = journey.garden.plots.filter(p => p.id !== pid);
          journey.garden.planted = journey.garden.plots.length;
          journey.garden.fruits += 1;
          journey.energy = J.normalizeEnergy(journey.energy);
          const gain = Math.min(3, J.CAP - journey.energy.value);
          if (gain > 0) journey.energy = J.addEnergy(journey.energy, gain);
          else addStars(2);
          curOrchardFb = { key: "采摘丰收！获得 🍎 果实×1，地块已腾空可重种。" };
          tickJourney(); board(); saveGame(); renderHomeBody();
        } else if (journey.garden.flowers > 0) {
          sfx("assemble");
          journey.garden.flowers--;
          plot.plantedAt -= 180000;
          curOrchardFb = { key: "施入芬芳花肥，成熟周期缩短 3 分钟！" };
          board(); saveGame(); renderHomeBody();
        }
      });

      if (nxt) $("build-home").onclick = () => {
        if (journey.homeLevel !== lv) return;
        const missing = Object.entries(nxt.cost).filter(([name, count]) => getResCount(name) < count);
        if (missing.length || getStars() < nxt.stars) {
          sfx("error");
          curHomeFb = { key: "还缺：{items}", params: { items: formatMissingItems(missing, nxt.stars - getStars()) } };
          $("home-feedback").textContent = t(curHomeFb.key, curHomeFb.params);
          return;
        }
        sfx("victory");
        sdk?.happytime?.();
        curHomeFb = null;
        spendResCost(nxt.cost);
        addStars(-nxt.stars);
        journey.homeLevel++;
        setPendingIslandEffect("upgrade-glow");
        renderInventory(); board(); renderHomeBody(); saveGame();
      };
      $("event-content").querySelectorAll("[data-home-style]").forEach(button => button.onclick = () => {
        sfx("click");
        journey.homeStyle = button.dataset.homeStyle; board(); renderHomeBody(); saveGame();
      });
      $("event-content").querySelectorAll("[data-furniture]").forEach(button => button.onclick = () => {
        const item = furnitureCatalog.find(x => x.id === button.dataset.furniture);
        if (!item || !journey.homeLevel || journey.furniture.includes(item.id)) return;
        const missing = Object.entries(item.cost).filter(([name, count]) => getResCount(name) < count);
        if (missing.length || getStars() < item.stars) {
          sfx("error");
          curDecorFb = { key: "还缺：{items}", params: { items: formatMissingItems(missing, item.stars - getStars()) } };
          $("decor-feedback").textContent = t(curDecorFb.key, curDecorFb.params);
          return;
        }
        sfx("assemble");
        curDecorFb = null;
        spendResCost(item.cost);
        addStars(-item.stars);
        journey.furniture.push(item.id);
        renderInventory(); board(); renderHomeBody(); saveGame();
      });
      finish();
      $("finish-event").textContent = t("返回星图");
    };
    setActiveEventRefresh(renderHomeBody);
    renderHomeBody();
  }

  function renderBaseDrawer(drawerEl, tab, ctx, onRefresh3D, onCloseDrawer, onLaunchAction) {
    if (["greenhouse", "explore", "codex"].includes(tab) && !window.FEATURE_PROGRESS.require(ctx, tab)) { drawerEl.hidden = true; return; }
    window.FEATURE_PROGRESS.enter(tab);
    const {
      t, sfx, sdk, C, J, resolveParams, timeLabel,
      getJourney, getMaterials, getStars, addStars, spendResCost, getResCount,
      formatCost, formatMissingItems, getHomePerks, getIslandMaxHp, getIslandCurHp, getIslandArmor,
      renderInventory, board, tickJourney, saveGame, switchPlanet, closeEventOverlay
    } = ctx;
    const journey = getJourney();
    const materials = getMaterials();
    if (!journey.baseBuildings) journey.baseBuildings = { forge: 0, hangar: 0, greenhouse: 0 };

    let feedbackMsg = null;
    const redraw = () => {
      const lv = journey.homeLevel || 0;
      const homes = C.HOMES || [];
      const cur = homes[lv] || { name: "星核营地空地" };
      const nxt = homes[lv + 1];
      const maxLv = homes.length - 1;
      const damaged = journey.islandIntegrity < 100;
      const perks = getHomePerks();
      const closeBtn = '<button type="button" id="base-drawer-close" class="tile-tip-close" aria-label="' + t("关闭") + '">×</button>';

      if (tab === "explore") {
        drawerEl.classList.remove("is-farm-drawer");
        if (!journey.exploreLevels) journey.exploreLevels = { 森林: 1, 海岸: 1, 遗迹: 1 };
        const EXPLORE_UPGRADES = {
          森林: [null, null, { cost: { 木料: 2 }, stars: 4, perk: "结算 +1 收获 +1 ★" }, { cost: { 木料: 3, alloyBeam: 1 }, stars: 8, perk: "结算 +2 收获 +2 ★ · 额外混搭材料" }],
          海岸: [null, null, { cost: { 导线: 2 }, stars: 4, perk: "结算 +1 导线 +1 ★" }, { cost: { 导线: 3, warpCoil: 1 }, stars: 8, perk: "结算 +2 导线 +2 ★ · 额外混搭材料" }],
          遗迹: [null, null, { cost: { 齿轮: 2 }, stars: 4, perk: "结算 +1 齿轮 +1 ★" }, { cost: { 齿轮: 3, titaniumPlate: 1 }, stars: 8, perk: "结算 +2 齿轮 +2 ★ · 额外混搭材料" }]
        };
        const zones = [
          { zone: "森林", icon: "🌲", name: "四季森林", res: "木料 / 树苗 / 花卉 / 果实", drop: "🌀 电风扇 · 💡 台灯 · 🌶️ 辣椒核心 · 🦘 弹簧腿" },
          { zone: "海岸", icon: "🌊", name: "海岸潮汐", res: "导线 / 漂流基础零件", drop: "🍞 烤面包机 · 📻 收音机 · 🧲 强磁线圈 · 🧊 液氮胶囊" },
          { zone: "遗迹", icon: "🏛️", name: "遗迹机关", res: "齿轮 ×2 / 古代机械件", drop: "⏰ 闹钟 · 💡 台灯 · 🚀 火箭喷嘴 · 🪩 霓虹灯球" }
        ];
        drawerEl.innerHTML = closeBtn +
          '<h3>🧭 ' + t("野外探险传送门") + '</h3>' +
          '<p class="progress-copy">' + t("消耗 1 点体力即可随时飞赴各探索区采集材料；升级探险等级可永久提高对应副本产出！") + '</p>' +
          (feedbackMsg ? '<p class="tool-status" style="margin:4px 0">' + t(feedbackMsg.key, resolveParams(feedbackMsg.params)) + '</p>' : "") +
          '<div class="planet-codex-list">' +
            zones.map((z) => {
              const eLv = Math.max(1, Math.min(3, journey.exploreLevels[z.zone] || 1));
              const nxtUp = EXPLORE_UPGRADES[z.zone]?.[eLv + 1];
              const curPerk = eLv >= 2 ? EXPLORE_UPGRADES[z.zone]?.[eLv]?.perk : "基础采集收益";
              const missing = nxtUp ? Object.entries(nxtUp.cost).filter(([n, c]) => getResCount(n) < c) : [];
              const canUp = nxtUp && !missing.length && getStars() >= nxtUp.stars;
              const upHtml = nxtUp
                ? '<div class="base-explore-upgrade-row"><small>✨ ' + t("下级：") + t(nxtUp.perk) + '</small><button type="button" class="item-choice" data-up-explore="' + z.zone + '" ' + (canUp ? "" : "disabled") + '>⬆️ ' + t("升至 Lv.{lv}（{cost}）", { lv: eLv + 1, cost: formatCost(nxtUp.cost) + " + " + t("星币 ×{count}", { count: nxtUp.stars }) }) + '</button></div>'
                : '<div class="base-explore-upgrade-row"><span class="perk-chip">👑 ' + t("探险等级已满 · {perk}", { perk: t(curPerk) }) + '</span></div>';
              return '<div class="planet-codex-card base-explore-card">' +
                '<div class="planet-codex-head">' +
                  '<span class="planet-orb-badge" style="background:rgba(14,165,233,.28)">' + z.icon + '</span>' +
                  '<div><b>' + t(z.name) + ' <span class="home-tier-badge">Lv.' + eLv + '/3</span></b><small>' + t("常规产出：{res}", { res: t(z.res) }) + ' · ' + t(curPerk) + '</small></div>' +
                  '<button type="button" class="primary-button" data-base-explore="' + z.zone + '">🚀 ' + t("出发 · ⚡1") + '</button>' +
                '</div>' +
                '<div class="perk-chip-row"><span class="perk-chip">🧪 ' + t("混搭掉落：{drop}", { drop: t(z.drop) }) + '</span></div>' +
                upHtml +
              '</div>';
            }).join("") +
          '</div>';
        drawerEl.querySelector("#base-drawer-close").onclick = () => onCloseDrawer?.();
        drawerEl.querySelectorAll("[data-up-explore]").forEach((btn) => {
          btn.onclick = () => {
            const zone = btn.dataset.upExplore;
            const curLv = Math.max(1, Math.min(3, journey.exploreLevels[zone] || 1));
            const spec = EXPLORE_UPGRADES[zone]?.[curLv + 1];
            if (!spec) return;
            const missing = Object.entries(spec.cost).filter(([n, c]) => getResCount(n) < c);
            if (missing.length || getStars() < spec.stars) {
              sfx("error");
              feedbackMsg = { key: "还缺：{items}", params: { items: formatMissingItems(missing, spec.stars - getStars()) } };
              redraw();
              return;
            }
            sfx("victory"); sdk?.happytime?.();
            spendResCost(spec.cost); addStars(-spec.stars);
            journey.exploreLevels[zone] = curLv + 1;
            feedbackMsg = { key: "🧭 {zone}探险已升至 Lv.{lv}！", params: { zone: t(zone), lv: curLv + 1 } };
            renderInventory(); board(); saveGame(); onRefresh3D?.();
          };
        });
        drawerEl.querySelectorAll("[data-base-explore]").forEach((btn) => {
          btn.onclick = () => {
            const zone = btn.dataset.baseExplore;
            sfx("click");
            ctx.setReturnBaseTab?.("explore");
            const launch = () => {
              ctx.setActiveFloorNum?.(0);
              window.TILE_EVENTS?.exploreRegion?.(ctx, zone);
            };
            if (onLaunchAction) onLaunchAction(launch);
            else { closeEventOverlay?.(); launch(); }
          };
        });
        return;
      }

      if (tab === "codex") {
        let subTab = drawerEl.dataset.codexSubTab || "planets";
        let selectedPid = Number(drawerEl.dataset.codexPid) || journey.activePlanetId || 1;
        let selectedWonderKey = drawerEl.dataset.codexWonder || "";
        const PLANET_BGS = ["assets/planet-sakura-mountain.jpg", "assets/planet-azure-tide.jpg", "assets/planet-autumn-gear.jpg", "assets/planet-polar-frost.jpg"];
        const PLANET_WONDERS = {
          1: {
            scenic: { name: "浮空樱云古亭", bg: "assets/explore/forest-glade-bg.jpg", prop: "assets/props/summit_temple.png", lore: "云端樱林与星门古道交汇的春日浮岛奇观，藏着母星最初的记忆。" },
            trophy: { modId: "weapon-bio-vine", shieldId: "vineBuffer", name: "母星藤蔓徽章", lore: "解放漂流樱云母星的象征：孢子藤蔓炮与森林韧藤护盾蓝图。" }
          },
          2: {
            scenic: { name: "珊瑚磁潮灯塔", bg: "assets/explore/coast-bay-bg.jpg", prop: "assets/props/lighthouse.png", lore: "电磁浪潮与荧光贝壳映照的碧蓝浅湾，潮汐退去时浮现远古星航灯塔。" },
            trophy: { modId: "weapon-arc", shieldId: "seaInsulator", name: "潮汐磁暴珍藏", lore: "征服碧蓝潮汐星的战利品：磁暴炮与深海绝缘护盾蓝图。" }
          },
          3: {
            scenic: { name: "夕阳星光神殿", bg: "assets/explore/ruins-chamber-bg.jpg", prop: "assets/props/stargate.png", lore: "悬浮于金秋熔炉之上的远古青铜棱镜阵，曾折射星光驱动整颗机械星。" },
            trophy: { modId: "weapon-meteor-hammer", shieldId: "runePurifier", name: "星陨齿轮圣印", lore: "攻克金秋机械星的战利品：陨石重锤炮与遗迹符文净蚀盾蓝图。" }
          },
          4: {
            scenic: { name: "极光霜核圣殿", bg: "assets/shooter/space_bg_4.jpg", prop: "assets/props/golden_pavilion.png", lore: "永冻极光冰峰之巅的鎏金霜核圣殿，封存着舰队远征深空的曲速星图。" },
            trophy: { modId: "weapon-cryo-beam", shieldId: null, partEmoji: "⚡", partName: "曲速能量环", lore: "跨越极地霜核试炼的巅峰战利品：极地霜冻炮与曲速核心珍藏。" }
          }
        };
        const getPlanetWonderSpec = (pid) => PLANET_WONDERS[pid] || {
          scenic: { name: "深空星门圣坛", bg: `assets/shooter/space_bg_${((pid - 1) % 4) + 1}.jpg`, prop: pid % 2 === 0 ? "assets/props/golden_pavilion.png" : "assets/props/stargate.png", lore: "漂浮在未知深空航道中的远古观测台，闪烁着跨星系的跃迁信号。" },
          trophy: { modId: "weapon-plasma", shieldId: null, partEmoji: "🔫", partName: "离子炮芯", lore: "探索未知深空星域的远征纪念：拆解离子炮与深空核心战利品。" }
        };
        const renderCodexDrawer = () => {
          const conqueredMap = journey.conqueredPlanets || {};
          const unlockedSet = new Set(journey.unlockedPlanets || [1]);
          const activePid = journey.activePlanetId || 1;
          const maxShowPid = Math.max(4, ...[...unlockedSet], activePid + 1);
          const speciesList = window.BOSS_SPECIES?.SPECIES_BOSSES || [];
          const planetNodes = [];
          const ptCoords = [];
          for (let pid = 1; pid <= maxShowPid; pid++) {
            const pSpec = C.getPlanetSpec ? C.getPlanetSpec(pid) : { id: pid, name: "漂流樱云母星", floors: 15, season: 0, emoji: "🌸", color: "#f472b6", desc: "", bonusDesc: "" };
            const prog = journey.planetProgress?.[pid] || { highestFloor: 1, floorLevels: {}, clearedBossFloors: [] };
            const isConquered = !!conqueredMap[pid];
            const isUnlocked = unlockedSet.has(pid) || isConquered;
            const isActive = pid === activePid;
            const bgArt = PLANET_BGS[((pSpec.season ?? (pid - 1)) % 4 + 4) % 4];
            const u = maxShowPid > 1 ? (pid - 1) / (maxShowPid - 1) : 0.5;
            const xPct = 13 + u * 74;
            const yPct = 50 + Math.sin(pid * 1.45) * 23;
            ptCoords.push({ xPct, yPct, unlocked: isUnlocked });
            const statusCls = isConquered ? "is-conquered" : isActive ? "is-active" : isUnlocked ? "is-open" : "is-locked";
            const pName = pSpec.nameParams ? t(pSpec.name, pSpec.nameParams) : t(pSpec.name);
            planetNodes.push(
              `<button type="button" class="galaxy-planet-node ${statusCls}${selectedPid === pid ? " is-selected" : ""}" data-select-planet="${pid}" style="left:${xPct.toFixed(1)}%;top:${yPct.toFixed(1)}%;--p-col:${pSpec.color || "#38bdf8"}">` +
                `<span class="planet-ring"></span>` +
                `<span class="planet-orb-art">${isUnlocked ? `<img src="${bgArt}?v=cg-v48" alt="">` : "🔒"}</span>` +
                (isConquered ? `<em class="planet-badge-crown">👑</em>` : isActive ? `<em class="planet-orbit-ship">🚀</em>` : "") +
                `<small>${pSpec.emoji} ${pName}</small>` +
              `</button>`
            );
          }
          const routePaths = ptCoords.slice(1).map((pt, idx) => {
            const prev = ptCoords[idx];
            const mx = (prev.xPct + pt.xPct) * 0.5;
            const my = (prev.yPct + pt.yPct) * 0.5 - 8;
            return `<path class="galaxy-warp-line${pt.unlocked ? " is-open" : ""}" d="M${prev.xPct} ${prev.yPct} Q${mx} ${my} ${pt.xPct} ${pt.yPct}"/>`;
          }).join("");

          const sp = C.getPlanetSpec ? C.getPlanetSpec(selectedPid) : { id: selectedPid, name: "漂流樱云母星", floors: 15, season: 0, emoji: "🌸", color: "#f472b6", desc: "", bonusDesc: "" };
          const sName = sp.nameParams ? t(sp.name, sp.nameParams) : t(sp.name);
          const sProg = journey.planetProgress?.[selectedPid] || { highestFloor: 1, floorLevels: {}, clearedBossFloors: [] };
          const sConq = !!conqueredMap[selectedPid];
          const sOpen = unlockedSet.has(selectedPid) || sConq;
          const sActive = selectedPid === activePid;
          const sCurFloor = Math.min(sProg.highestFloor || 1, sp.floors);
          const sPct = Math.round((sCurFloor / Math.max(1, sp.floors)) * 100);
          const sCleared = sProg.clearedBossFloors || [];
          const sBg = PLANET_BGS[((sp.season ?? (selectedPid - 1)) % 4 + 4) % 4];
          const summitBoss = window.BATTLE_SCENE?.getBossForPlanetFloor?.(selectedPid, sp.floors)
            || speciesList[(selectedPid - 1) % Math.max(1, speciesList.length)]
            || { sprite: "boss_gravity", name: "星陨岩石精怪", type: "gravity", weak: "bio" };
          const wSpec = getPlanetWonderSpec(selectedPid);
          const trophyMod = (C.SHIP_MODULES || []).find((m) => m.id === wSpec.trophy.modId);
          const trophyIconSm = trophyMod && window.SHIP_VISUALS?.renderModuleIcon
            ? window.SHIP_VISUALS.renderModuleIcon(trophyMod, "md")
            : (wSpec.trophy.partEmoji || "🏆");
          const trophyIconLg = trophyMod && window.SHIP_VISUALS?.renderModuleIcon
            ? window.SHIP_VISUALS.renderModuleIcon(trophyMod, "lg")
            : (wSpec.trophy.partEmoji || "🏆");
          const scenicUnlocked = sOpen;
          const bossDefeated = sConq || sCleared.includes(sp.floors);
          const bossUnlocked = bossDefeated || sCleared.length > 0;
          const trophyUnlocked = sConq || sCleared.length >= 2;
          const wonderCount = (scenicUnlocked ? 1 : 0) + (bossUnlocked ? 1 : 0) + (trophyUnlocked ? 1 : 0);
          const elemMeta = C.ELEMENT_META || {};
          const bossElem = elemMeta[summitBoss.type];
          const weakElem = elemMeta[summitBoss.weak];
          const shieldMeta = wSpec.trophy.shieldId ? window.BOSS_SPECIES?.SPECIES_SHIELDS?.[wSpec.trophy.shieldId] : null;
          let wonderInspectorHtml = "";
          if (selectedWonderKey === "scenic") {
            wonderInspectorHtml =
              `<div class="galaxy-wonder-inspector">` +
                `<div class="wonder-inspector-frame">` +
                  `<img class="wonder-ins-bg${scenicUnlocked ? "" : " is-locked"}" src="${wSpec.scenic.bg}?v=cg-v48" alt="">` +
                  `<img class="wonder-ins-prop${scenicUnlocked ? "" : " is-locked"}" src="${wSpec.scenic.prop}?v=cg-v48" alt="">` +
                `</div>` +
                `<div class="wonder-inspector-copy">` +
                  `<div class="wonder-inspector-head"><b>🏞️ ${t(wSpec.scenic.name)}</b><span class="perk-chip">${scenicUnlocked ? "✅ " + t("已发现") : "🔒 " + t("到达此星解锁")}</span></div>` +
                  `<p>${t(wSpec.scenic.lore)}</p>` +
                `</div>` +
              `</div>`;
          } else if (selectedWonderKey === "boss") {
            const bossMetaLine = bossElem && weakElem
              ? `${bossElem.icon || ""} ${t(bossElem.name)} · ⭐ ${t("弱点：{weak}", { weak: t(weakElem.name) })}`
              : "";
            wonderInspectorHtml =
              `<div class="galaxy-wonder-inspector">` +
                `<div class="wonder-inspector-frame is-boss-frame">` +
                  `<img class="wonder-ins-bg" src="${sBg}?v=cg-v48" alt="">` +
                  `<img class="wonder-ins-boss${bossUnlocked ? "" : " is-silhouette"}" src="assets/shooter/${summitBoss.sprite || "boss_gravity"}.png?v=cg-v48" alt="">` +
                `</div>` +
                `<div class="wonder-inspector-copy">` +
                  `<div class="wonder-inspector-head"><b>👾 ${t(summitBoss.name)}</b><span class="perk-chip">${bossDefeated ? "🏆 " + t("已击破") : bossUnlocked ? "🔎 " + t("已交锋") : "🔒 " + t("待迎战")}</span></div>` +
                  (bossMetaLine ? `<small>${bossMetaLine}</small>` : "") +
                  `<p>${summitBoss.trait ? t(summitBoss.trait) : t("盘踞在「{planet}」第 {floor} 层之巅的镇守巨兽。", { planet: sName, floor: sp.floors })}</p>` +
                `</div>` +
              `</div>`;
          } else if (selectedWonderKey === "trophy") {
            const lootSub = [
              trophyMod ? `${trophyMod.emoji} ${t(trophyMod.name)}` : "",
              shieldMeta ? `${shieldMeta.emoji} ${t(shieldMeta.name)}` : wSpec.trophy.partName ? `${wSpec.trophy.partEmoji || "⚡"} ${t(wSpec.trophy.partName)}` : ""
            ].filter(Boolean).join(" · ");
            wonderInspectorHtml =
              `<div class="galaxy-wonder-inspector">` +
                `<div class="wonder-inspector-frame is-trophy-frame${trophyUnlocked ? "" : " is-locked"}">${trophyIconLg}</div>` +
                `<div class="wonder-inspector-copy">` +
                  `<div class="wonder-inspector-head"><b>🏆 ${t(wSpec.trophy.name)}</b><span class="perk-chip">${trophyUnlocked ? "✅ " + t("已收藏") : "🔒 " + t("击败星域首领收集")}</span></div>` +
                  (lootSub ? `<small>${lootSub}</small>` : "") +
                  `<p>${t(wSpec.trophy.lore)}</p>` +
                `</div>` +
              `</div>`;
          }
          const wondersGridHtml =
            `<div class="galaxy-wonder-grid">` +
              `<button type="button" class="galaxy-wonder-card${scenicUnlocked ? "" : " is-locked"}${selectedWonderKey === "scenic" ? " is-selected" : ""}" data-wonder-card="scenic">` +
                `<div class="galaxy-wonder-thumb">` +
                  `<img class="gw-scenic-bg" src="${wSpec.scenic.bg}?v=cg-v48" alt="">` +
                  `<img class="gw-scenic-prop" src="${wSpec.scenic.prop}?v=cg-v48" alt="">` +
                `</div>` +
                `<small>🏞️ ${t("奇特景观")}</small>` +
                `<b>${t(wSpec.scenic.name)}</b>` +
              `</button>` +
              `<button type="button" class="galaxy-wonder-card${bossUnlocked ? "" : " is-locked"}${selectedWonderKey === "boss" ? " is-selected" : ""}" data-wonder-card="boss">` +
                `<div class="galaxy-wonder-thumb is-boss-thumb">` +
                  `<img class="gw-boss-img${bossUnlocked ? "" : " is-silhouette"}" src="assets/shooter/${summitBoss.sprite || "boss_gravity"}.png?v=cg-v48" alt="">` +
                `</div>` +
                `<small>👾 ${t("镇守巨兽")}</small>` +
                `<b>${t(summitBoss.name)}</b>` +
              `</button>` +
              `<button type="button" class="galaxy-wonder-card${trophyUnlocked ? "" : " is-locked"}${selectedWonderKey === "trophy" ? " is-selected" : ""}" data-wonder-card="trophy">` +
                `<div class="galaxy-wonder-thumb is-trophy-thumb">${trophyIconSm}</div>` +
                `<small>🏆 ${t("星球战利品")}</small>` +
                `<b>${t(wSpec.trophy.name)}</b>` +
              `</button>` +
            `</div>` +
            wonderInspectorHtml;

          let sActionBtn = '<span class="perk-chip">🔒 ' + t("解放上一颗星球后解锁") + '</span>';
          if (sActive) sActionBtn = '<button type="button" class="item-choice" data-jump-planet="' + selectedPid + '">🚀 ' + t("继续拓荒此星") + '</button>';
          else if (sConq) sActionBtn = '<button type="button" class="primary-button" data-jump-planet="' + selectedPid + '">🔭 ' + t("传送回顾此星") + '</button>';
          else if (sOpen) sActionBtn = '<button type="button" class="primary-button" data-jump-planet="' + selectedPid + '">🛸 ' + t("启航登陆此星") + '</button>';

          const galaxyHtml =
            `<div class="galaxy-chart-stage">` +
              `<svg class="galaxy-warp-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${routePaths}</svg>` +
              planetNodes.join("") +
            `</div>` +
            `<div class="galaxy-dossier-card" style="--p-col:${sp.color || "#38bdf8"}">` +
              `<div class="galaxy-dossier-banner">` +
                `<img class="galaxy-banner-art" src="${sBg}?v=cg-v48" alt="">` +
                `<div class="galaxy-banner-scrim"></div>` +
                `<img class="galaxy-boss-thumb" src="assets/shooter/${summitBoss.sprite || "boss_gravity"}.png?v=cg-v48" alt="">` +
                `<div class="galaxy-banner-copy"><b>${sp.emoji} ${sName} · ${t("共 {n} 关", { n: sp.floors })}</b><small>${t(sp.desc)}</small></div>` +
                `<span class="home-tier-badge">${t(sConq ? "已解放" : sActive ? "拓荒中" : sOpen ? "可启航" : "未解锁")}</span>` +
              `</div>` +
              `<div class="galaxy-dossier-prog"><div class="galaxy-prog-track"><i style="width:${sPct}%"></i></div><span>📍 ${t("进度 {cur}/{max}", { cur: sCurFloor, max: sp.floors })}</span></div>` +
              `<div class="perk-chip-row">` +
                `<span class="perk-chip">👑 ${t("奇观 {cur}/3", { cur: wonderCount })}</span>` +
                (sCleared.some((f) => f % 5 === 0 && f % 15 !== 0) ? `<span class="perk-chip">🟢 ${t("普通胜")}</span>` : "") +
                (sCleared.some((f) => f % 15 === 0 && f % 30 !== 0) ? `<span class="perk-chip">🟠 ${t("困难胜")}</span>` : "") +
                (sCleared.some((f) => f % 30 === 0) ? `<span class="perk-chip">🔴 ${t("超难胜")}</span>` : "") +
                `<span class="perk-chip">✨ ${t(sp.bonusDesc)}${sConq ? " ✓" : ""}</span>` +
              `</div>` +
              wondersGridHtml +
              `<div class="galaxy-dossier-actions">${sActionBtn}</div>` +
            `</div>`;

          const M = window.MASHUP_DATA;
          const eggs = M?.easterEggs || [];
          const ownedBadges = journey.mashupBadges || [];
          const badgesHtml = eggs.map((e) => {
            const yes = ownedBadges.includes(e.id);
            const bItem = M?.baseItems?.find((x) => x.id === e.itemId);
            const aPart = M?.attrParts?.find((x) => x.id === e.partId);
            const modMatch = (C.SHIP_MODULES || []).find((m) => m.mashupId === e.id);
            const badgeIcon = yes && modMatch && window.SHIP_VISUALS?.renderModuleIcon
              ? window.SHIP_VISUALS.renderModuleIcon(modMatch, "sm")
              : (yes ? e.emoji : "❓");
            const combo = bItem && aPart ? (bItem.emoji + " " + t(bItem.name) + " + " + aPart.emoji + " " + t(aPart.name)) : "";
            return '<div class="badge-wall-card ' + (yes ? "is-unlocked" : "is-locked") + '">' +
              '<div class="badge-wall-head"><span>' + badgeIcon + '</span><b>' + t(yes ? e.badge : "神秘彩蛋勋章") + '</b></div>' +
              '<small>' + (yes ? t(e.name) : t("在工坊混搭台尝试新组合解锁")) + '</small>' +
              (yes ? '<div class="badge-wall-recipe">' + combo + '</div><p>' + t(e.desc) + '</p>' : '<div class="badge-wall-recipe">🔒 ' + (bItem ? bItem.emoji + " " + t(bItem.name) + " + ?" : "?") + '</div>') +
            '</div>';
          }).join("");
          drawerEl.innerHTML = closeBtn +
            '<div class="codex-drawer-tabs">' +
              '<button type="button" class="workshop3d-tab ' + (subTab === "planets" ? "is-active" : "") + '" data-codex-sub="planets">🌌 ' + t("星球图鉴") + '</button>' +
              '<button type="button" class="workshop3d-tab ' + (subTab === "badges" ? "is-active" : "") + '" data-codex-sub="badges">🏅 ' + t("彩蛋勋章") + ' (' + ownedBadges.length + '/' + eggs.length + ')</button>' +
            '</div>' +
            (subTab === "badges"
              ? '<h3>🏅 ' + t("奇葩混搭彩蛋勋章墙") + '</h3><p class="progress-copy">' + t("在制造工坊「混搭」投入日常基底与异星核心，命中 9 组隐藏公式即可点亮限定勋章与神器！") + '</p><div class="badge-wall-grid">' + badgesHtml + '</div>'
              : '<h3>🌌 ' + t("全息银河星轨 · 星球图鉴") + '</h3><p class="progress-copy">' + t("点击星轨上的星球节点查看风景档案与镇守巨兽；解放星球激活永久星系加成。") + '</p>' + galaxyHtml);

          drawerEl.querySelector("#base-drawer-close").onclick = () => onCloseDrawer?.();
          drawerEl.querySelectorAll("[data-select-planet]").forEach((btn) => {
            btn.onclick = () => {
              sfx("click");
              selectedPid = Number(btn.dataset.selectPlanet);
              selectedWonderKey = "";
              drawerEl.dataset.codexPid = String(selectedPid);
              drawerEl.dataset.codexWonder = "";
              renderCodexDrawer();
            };
          });
          drawerEl.querySelectorAll("[data-wonder-card]").forEach((btn) => {
            btn.onclick = () => {
              sfx("click");
              const wk = btn.dataset.wonderCard;
              selectedWonderKey = selectedWonderKey === wk ? "" : wk;
              drawerEl.dataset.codexWonder = selectedWonderKey;
              renderCodexDrawer();
            };
          });
          drawerEl.querySelectorAll("[data-codex-sub]").forEach((btn) => {
            btn.onclick = () => {
              sfx("click");
              subTab = btn.dataset.codexSub;
              drawerEl.dataset.codexSubTab = subTab;
              renderCodexDrawer();
            };
          });
          drawerEl.querySelectorAll("[data-jump-planet]").forEach((btn) => {
            btn.onclick = () => {
              const pid = Number(btn.dataset.jumpPlanet);
              sfx("victory");
              closeEventOverlay?.();
              switchPlanet?.(pid);
            };
          });
        };
        renderCodexDrawer();
        return;
      }

      if (tab === "greenhouse") {
        drawerEl.classList.add("is-farm-drawer");
        const now = Date.now();
        const plots = journey.garden?.plots || [];
        const ghLv = journey.baseBuildings?.greenhouse || 0;
        const maturePlots = plots.filter((p) => orchardPlotStatus(p, now).mature);

        const cellsHtml = Array.from({ length: 6 }, (_, idx) => {
          const plot = plots[idx];
          if (!plot) {
            return '<button type="button" class="farm-plot is-empty" data-farm-plant="' + idx + '" ' + (!journey.garden.saplings ? "disabled" : "") + '>' +
              '<span class="farm-tag">' + (journey.garden.saplings > 0 ? '+ ' + t("播种") : t("缺苗")) + '</span>' +
              '<div class="farm-soil-mound"><span class="farm-plus">🌱</span></div>' +
              '<small>' + t("肥沃土地 #{n}", { n: idx + 1 }) + '</small>' +
            '</button>';
          }
          const st = orchardPlotStatus(plot, now);
          const cycle = Math.max(1000, plot.cycleMs || ORCHARD_CYCLE_MS);
          const pct = Math.min(100, Math.max(6, Math.round(((now - (plot.plantedAt || now)) / cycle) * 100)));
          const cropFile = st.mature ? "crop_fruit.png" : pct >= 66 ? "crop_bloom.png" : pct >= 32 ? "crop_branch.png" : "crop_sprout.png";
          return '<button type="button" class="farm-plot ' + (st.mature ? "is-mature" : "is-growing") + '" data-farm-plot="' + plot.id + '" data-mode="' + (st.mature ? "harvest" : "fertilize") + '">' +
            '<span class="farm-tag ' + (st.mature ? "is-ready" : journey.garden.flowers > 0 ? "is-fert" : "") + '">' +
              (st.mature ? '🍎 ' + t("采摘") : journey.garden.flowers > 0 ? t("🌻 -3分") : '#' + (idx + 1)) +
            '</span>' +
            '<div class="farm-soil-mound"><img class="farm-crop-img" src="assets/farm/' + cropFile + '?v=cg-v48" draggable="false" alt=""></div>' +
            '<i class="farm-prog"><b style="width:' + pct + '%"></b></i>' +
            '<small class="orchard-plot-clock" data-plot-id="' + plot.id + '">' + (st.mature ? t("点击收获") : timeLabel(st.remain)) + '</small>' +
          '</button>';
        }).join("");

        const plantableCount = Math.min(Math.max(0, 6 - plots.length), journey.garden.saplings);
        drawerEl.innerHTML = closeBtn +
          '<div class="farm-stage">' +
            '<div class="farm-header">' +
              '<h3>🌱 ' + t("生态温室舱 · Lv.{lv}/3", { lv: ghLv }) + '</h3>' +
              '<div class="farm-res-pills">' +
                '<span>🌱 ' + journey.garden.saplings + '</span>' +
                '<span>🌻 ' + journey.garden.flowers + '</span>' +
                '<span>🍎 ' + journey.garden.fruits + '</span>' +
              '</div>' +
            '</div>' +
            '<p class="farm-hint">' + t("点击空地播种树苗 · 点击幼苗施花肥（-3分）· 成熟红果轻点直接采摘！") + '</p>' +
            '<div class="farm-grid">' + cellsHtml + '</div>' +
            '<div class="farm-actions">' +
              (maturePlots.length
                ? '<button type="button" id="gh-harvest-all" class="farm-btn is-gold">🌟 ' + t("一键收获 ({n})", { n: maturePlots.length }) + '</button>'
                : '') +
              (plantableCount > 0
                ? '<button type="button" id="gh-plant-all" class="farm-btn is-green">🌱 ' + t("一键播种 ({n})", { n: plantableCount }) + '</button>'
                : '') +
              '<button type="button" id="gh-eat" class="farm-btn" ' + (!journey.garden.fruits || journey.energy.value >= J.CAP ? "disabled" : "") + '>🍎 ' + t("吃果 +2体力") + '</button>' +
              '<button type="button" id="gh-buff" class="farm-btn" ' + (!journey.garden.fruits || journey.buffs.fruitPower ? "disabled" : "") + '>⚔️ ' + t(journey.buffs.fruitPower ? "已激活 +4攻+6盾" : "备战 +4攻+6盾") + '</button>' +
            '</div>' +
            (feedbackMsg ? '<p class="tool-status" style="margin:6px 0 0;color:#fde68a">' + t(feedbackMsg.key, resolveParams(feedbackMsg.params)) + '</p>' : "") +
          '</div>';

        const plantSaplings = (count = 1) => {
          const room = Math.max(0, 6 - journey.garden.plots.length);
          const n = Math.min(count, room, journey.garden.saplings);
          if (n <= 0) return 0;
          const speedup = (journey.baseBuildings?.greenhouse || 0) * 60000;
          const cycleMs = Math.max(240000, ORCHARD_CYCLE_MS - speedup);
          for (let k = 0; k < n; k++) {
            journey.garden.saplings--;
            journey.garden.plots.push({ id: Date.now() + Math.floor(Math.random() * 9999) + k, plantedAt: Date.now(), cycleMs });
          }
          journey.garden.planted = journey.garden.plots.length;
          return n;
        };

        drawerEl.querySelector("#base-drawer-close").onclick = () => onCloseDrawer?.();
        drawerEl.querySelectorAll("[data-farm-plant]").forEach((btn) => {
          btn.onclick = () => {
            if (!plantSaplings(1)) return;
            sfx("assemble");
            feedbackMsg = { key: "已在温室种下新树苗！" };
            board(); saveGame(); onRefresh3D?.();
          };
        });
        drawerEl.querySelector("#gh-plant-all")?.addEventListener("click", () => {
          const n = plantSaplings(6);
          if (!n) return;
          sfx("assemble");
          feedbackMsg = { key: "一键种下 {n} 棵树苗！", params: { n } };
          board(); saveGame(); onRefresh3D?.();
        });
        drawerEl.querySelectorAll("[data-farm-plot]").forEach((btn) => {
          btn.onclick = () => {
            const pid = Number(btn.dataset.farmPlot);
            const p = plots.find((x) => x.id === pid);
            if (!p) return;
            if (btn.dataset.mode === "harvest" && orchardPlotStatus(p).mature) {
              sfx("victory"); sdk?.happytime?.();
              journey.garden.plots = plots.filter((x) => x.id !== pid);
              journey.garden.planted = journey.garden.plots.length;
              journey.garden.fruits += 1;
              journey.energy = J.normalizeEnergy(journey.energy);
              const g = Math.min(3, J.CAP - journey.energy.value);
              if (g > 0) journey.energy = J.addEnergy(journey.energy, g);
              else addStars(2);
              feedbackMsg = { key: "采摘丰收！果实 ×1，土地已腾空可重种。" };
              tickJourney(); board(); saveGame(); redraw();
            } else {
              if (!journey.garden.flowers) {
                sfx("error");
                feedbackMsg = { key: "暂无花卉肥料，探索关卡可获得🌻花卉！" };
                redraw();
                return;
              }
              sfx("assemble");
              journey.garden.flowers--;
              p.plantedAt -= 180000;
              feedbackMsg = { key: "施入芬芳花肥，成熟周期缩短 3 分钟！" };
              board(); saveGame(); redraw();
            }
          };
        });
        drawerEl.querySelector("#gh-harvest-all")?.addEventListener("click", () => {
          let harvested = 0;
          const remaining = [];
          plots.forEach((p) => {
            if (!orchardPlotStatus(p).mature) {
              remaining.push(p);
              return;
            }
            harvested++;
            journey.garden.fruits += 1;
            journey.energy = J.normalizeEnergy(journey.energy);
            const g = Math.min(3, J.CAP - journey.energy.value);
            if (g > 0) journey.energy = J.addEnergy(journey.energy, g);
            else addStars(2);
          });
          if (!harvested) return;
          journey.garden.plots = remaining;
          journey.garden.planted = remaining.length;
          sfx("victory"); sdk?.happytime?.();
          feedbackMsg = { key: "一键采摘 {n} 块地！果实 +{n}，空地可点击一键播种。", params: { n: harvested } };
          tickJourney(); board(); saveGame(); redraw();
        });
        drawerEl.querySelector("#gh-eat").onclick = () => {
          journey.energy = J.normalizeEnergy(journey.energy);
          const gain = Math.min(2, J.CAP - journey.energy.value);
          if (!journey.garden.fruits || !gain) return;
          sfx("assemble");
          journey.garden.fruits--;
          journey.energy = J.addEnergy(journey.energy, gain);
          feedbackMsg = { key: "体力 +{gain}！", params: { gain } };
          tickJourney(); saveGame(); redraw();
        };
        drawerEl.querySelector("#gh-buff").onclick = () => {
          if (!journey.garden.fruits || journey.buffs.fruitPower) return;
          sfx("victory");
          journey.garden.fruits--;
          journey.buffs.fruitPower = true;
          feedbackMsg = { key: "🍎 果实备战能量充盈！下场战斗攻击 +4、开局护盾 +6。" };
          tickJourney(); saveGame(); redraw();
        };
        return;
      }

      drawerEl.classList.remove("is-farm-drawer");
      // Default tab === "command"
      const facilities = C.BASE_FACILITIES || [];
      const facHtml = facilities.map((fac) => {
        const curLv = journey.baseBuildings[fac.id] || 0;
        const nextSpec = fac.levels[curLv + 1];
        return '<div class="home-tier ' + (curLv >= 3 ? "is-done" : "is-next") + '">' +
          '<div><b>' + fac.icon + ' ' + t(fac.name) + ' · Lv.' + curLv + '/3</b>' +
          '<small>' + (nextSpec ? formatCost(nextSpec.cost) + ' + ' + t("星币 ×{count}", { count: nextSpec.stars }) + ' → ' + t(nextSpec.perkDesc) : t("已满级 · 顶级基地设施")) + '</small></div>' +
          (nextSpec ? '<button type="button" class="item-choice" data-up-fac="' + fac.id + '">⬆️ ' + t("扩建") + '</button>' : '<span class="home-tier-badge">👑 MAX</span>') +
        '</div>';
      }).join("");

      drawerEl.innerHTML = closeBtn +
        '<h3>🏛️ ' + t("星核总控台 · {name}", { name: t(cur.name) }) + '</h3>' +
        '<div class="perk-chip-row">' +
          '<span class="perk-chip">🏝️ ' + t("基地血量 {cur}/{max} · 护甲 {armor}", { cur: getIslandCurHp(), max: getIslandMaxHp(), armor: getIslandArmor() }) + '</span>' +
          (perks.bonusHp ? '<span class="perk-chip">🛡️ +' + perks.bonusHp + '</span>' : '') +
          (perks.bonusDamage ? '<span class="perk-chip">⚔️ +' + perks.bonusDamage + '</span>' : '') +
          (perks.bonusShield ? '<span class="perk-chip">💠 +' + perks.bonusShield + '</span>' : '') +
          (perks.bonusEnergy ? '<span class="perk-chip">⚡ +' + perks.bonusEnergy + '</span>' : '') +
        '</div>' +
        (damaged
          ? '<div class="recipe-card" style="margin-top:8px"><b>🔧 ' + t("基地受损修复 ({pct}%)", { pct: journey.islandIntegrity }) + '</b>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">' +
              '<button id="dr-repair-alloy" class="item-choice" ' + (journey.shipParts.alloyBeam < 1 ? "disabled" : "") + '>🪵 ' + t("合金梁修复 (+25%)") + '</button>' +
              '<button id="dr-repair-mat" class="item-choice" ' + (materials.木料 < 1 || materials.齿轮 < 1 ? "disabled" : "") + '>🛠️ ' + t("木料+齿轮修复 (+25%)") + '</button>' +
            '</div></div>'
          : '') +
        (nxt
          ? '<div class="recipe-card" style="margin-top:8px"><b>' + t(lv ? "升级总控台：{name}" : "建造总控台：{name}", { name: t(nxt.name) }) + '</b>' +
            '<p>' + formatCost(nxt.cost) + ' + ' + t("星币 ×{count}", { count: nxt.stars }) + ' · ' + t(nxt.perk) + '</p>' +
            '<button id="dr-build-core" class="primary-button">' + t(lv ? "立即升级总控台" : "建造总控台") + '</button></div>'
          : '<p class="home-complete" style="margin-top:8px">🏆 ' + t("星际帝国总控塔已封顶！") + '</p>') +
        '<div class="home-ladder" style="margin-top:8px"><b>🏗️ ' + t("基地外围设施扩建") + '</b>' + facHtml + '</div>' +
        (feedbackMsg ? '<p class="tool-status">' + t(feedbackMsg.key, resolveParams(feedbackMsg.params)) + '</p>' : "");

      drawerEl.querySelector("#base-drawer-close").onclick = () => onCloseDrawer?.();
      drawerEl.querySelector("#dr-repair-alloy")?.addEventListener("click", () => {
        if (journey.shipParts.alloyBeam < 1 || journey.islandIntegrity >= 100) return;
        sfx("victory"); journey.shipParts.alloyBeam--; journey.islandIntegrity = Math.min(100, journey.islandIntegrity + 25); addStars(2);
        renderInventory(); board(); saveGame(); onRefresh3D?.();
      });
      drawerEl.querySelector("#dr-repair-mat")?.addEventListener("click", () => {
        if (materials.木料 < 1 || materials.齿轮 < 1 || journey.islandIntegrity >= 100) return;
        sfx("victory"); materials.木料--; materials.齿轮--; journey.islandIntegrity = Math.min(100, journey.islandIntegrity + 25); addStars(2);
        renderInventory(); board(); saveGame(); onRefresh3D?.();
      });
      drawerEl.querySelector("#dr-build-core")?.addEventListener("click", () => {
        if (!nxt) return;
        const missing = Object.entries(nxt.cost).filter(([name, count]) => getResCount(name) < count);
        if (missing.length || getStars() < nxt.stars) {
          sfx("error");
          feedbackMsg = { key: "还缺：{items}", params: { items: formatMissingItems(missing, nxt.stars - getStars()) } };
          redraw();
          return;
        }
        sfx("victory"); sdk?.happytime?.();
        spendResCost(nxt.cost); addStars(-nxt.stars); journey.homeLevel++;
        feedbackMsg = { key: "✨ 总控台已升级！" };
        renderInventory(); board(); saveGame(); onRefresh3D?.();
      });
      drawerEl.querySelectorAll("[data-up-fac]").forEach((btn) => {
        btn.onclick = () => {
          const fac = facilities.find((x) => x.id === btn.dataset.upFac);
          if (!fac) return;
          const curLv = journey.baseBuildings[fac.id] || 0;
          const nxtSpec = fac.levels[curLv + 1];
          if (!nxtSpec) return;
          const missing = Object.entries(nxtSpec.cost).filter(([n, c]) => getResCount(n) < c);
          if (missing.length || getStars() < nxtSpec.stars) {
            sfx("error");
            feedbackMsg = { key: "还缺：{items}", params: { items: formatMissingItems(missing, nxtSpec.stars - getStars()) } };
            redraw();
            return;
          }
          sfx("victory"); sdk?.happytime?.();
          spendResCost(nxtSpec.cost); addStars(-nxtSpec.stars);
          journey.baseBuildings[fac.id] = curLv + 1;
          feedbackMsg = { key: "🏗️ {name} 已扩建至 Lv.{lv}！", params: { name: fac.name, lv: curLv + 1 } };
          renderInventory(); board(); saveGame(); onRefresh3D?.();
        };
      });
    };
    redraw();
  }

  window.HOME_SYSTEM = Object.freeze({
    ORCHARD_CYCLE_MS,
    getYardProsperity,
    orchardPlotStatus,
    renderHomePreviewSvg,
    renderMissingSourceChips,
    bindLocateButtons,
    showHome,
    renderBaseDrawer
  });
})();
