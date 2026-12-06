/* Modular Home Building, Courtyard Free-Placement, Orchard & Resource Beacon Locator. */
(() => {
  const ORCHARD_CYCLE_MS = 10 * 60 * 1000;

  function getYardProsperity(journey) {
    const C = window.GAME_CATALOG;
    const grid = Array.isArray(journey.yardGrid) ? journey.yardGrid : [];
    const decors = C?.YARD_DECORS || [];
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
              '<span>❌ ' + t(getResName(k)) + ' ' + cur + '/' + need + (src ? ' · ' + t("来源：{hint}", { hint: t(src.hint) }) : '') + '</span>' +
              (src ? '<button type="button" class="locate-chip" data-locate-res="' + k + '">📍 ' + t("地图定位") + '</button>' : '') +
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
      $("event-type").textContent = t("小修的家");
      $("event-title").textContent = t("小修的家");
      $("event-description").textContent = t("建造宏伟家园、在庭院自由摆设装饰，并可直接定位缺少建材的地图格子。");

      const now = Date.now();
      const plots = journey.garden.plots || [];
      const stages = ["🌱", "🌿", "🌸", "🍎"];
      const plantedIcons = plots.map(p => orchardPlotStatus(p, now).icon).join("") || Array.from({ length: Math.min(journey.garden.planted, 6) }, () => stages[1]).join("");
      const gardenIcons = [lv >= 2 ? "🌿 🌷 🌿" : "", plantedIcons].filter(Boolean).join(" ");
      const damaged = journey.islandIntegrity < 100;
      const prosperity = getYardProsperity(journey);
      const prosperityHp = Math.floor(prosperity / 20) * 5;
      const prosperityArmor = Math.floor(prosperity / 20);

      const plotsMarkup = plots.length
        ? '<div class="orchard-plots">' + plots.map((plot, idx) => {
            const st = orchardPlotStatus(plot, now);
            const clockText = st.mature ? t("可收获！") : t("成熟倒计时：{time}", { time: timeLabel(st.remain) });
            return '<div class="orchard-plot ' + (st.mature ? "is-mature" : "") + '">' +
              '<span>' + st.icon + ' <b>#' + (idx + 1) + ' ' + t(st.stageName) + '</b> <small class="orchard-plot-clock" data-plot-id="' + plot.id + '">' + clockText + '</small></span>' +
              '<div class="orchard-plot-actions">' +
                (st.mature
                  ? '<button class="item-choice" data-harvest-plot="' + plot.id + '">🍎 ' + t("收获 (+3 体力 +果实 +种子)") + '</button>'
                  : '<button class="item-choice" data-fertilize-plot="' + plot.id + '" ' + (!journey.garden.flowers ? "disabled" : "") + '>🌼 ' + t("花卉施肥 (-3分)") + '</button>') +
              '</div>' +
            '</div>';
          }).join("") + '</div>'
        : '<p class="progress-copy">' + t("春季森林收集树苗后，可在家门口种下并长成结果果树！") + '</p>';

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

      const yardHtml =
        '<div class="home-decor">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
            '<b>🏡 ' + t("庭院自由装扮 (3×5 空地 · 繁荣度 {p})", { p: prosperity }) + '</b>' +
            '<button id="yard-ad-gift" class="item-choice" ' + (adBoxClaimed ? "disabled" : "") + '>🎬 ' + t(adBoxClaimed ? "本轮装饰盲盒已领" : "看广告领装饰礼盒") + '</button>' +
          '</div>' +
          '<p>' + t("先在下方选中装饰，再点击空地摆放；点击已摆放的装饰可收回重摆。") + '</p>' +
          '<div class="yard-grid">' +
            journey.yardGrid.map((did, idx) => {
              const dec = did ? yardDecors.find((d) => d.id === did) : null;
              return '<button type="button" class="yard-cell ' + (dec ? "is-occupied" : "") + '" data-yard-cell="' + idx + '" title="' + (dec ? t(dec.name) : t("空地")) + '">' + (dec ? dec.icon : '＋') + '</button>';
            }).join("") +
          '</div>' +
          '<div class="yard-palette">' +
            yardDecors.map((d) => {
              const owned = journey.ownedDecors.includes(d.id);
              const costDesc = d.costMat
                ? formatCost(d.costMat) + ' + ' + t("星币 ×{count}", { count: d.costStars })
                : t("星币 ×{count}", { count: d.costStars });
              if (owned) {
                return '<button type="button" class="item-choice ' + (selectedYardDecor === d.id ? "is-active" : "") + '" data-select-decor="' + d.id + '">' + d.icon + ' ' + t(d.name) + ' (+' + d.prosperity + ')</button>';
              }
              return '<button type="button" class="item-choice" data-buy-decor="' + d.id + '">🔒 ' + d.icon + ' ' + t(d.name) + ' · ' + costDesc + '</button>';
            }).join("") +
          '</div>' +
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

      // Yard placement & purchase events
      $("event-content").querySelectorAll("[data-select-decor]").forEach((btn) => {
        btn.onclick = () => { sfx("click"); selectedYardDecor = btn.dataset.selectDecor; renderHomeBody(); };
      });
      $("event-content").querySelectorAll("[data-buy-decor]").forEach((btn) => {
        btn.onclick = () => {
          const d = yardDecors.find((x) => x.id === btn.dataset.buyDecor);
          if (!d || journey.ownedDecors.includes(d.id)) return;
          const missing = d.costMat ? Object.entries(d.costMat).filter(([k, n]) => getResCount(k) < n) : [];
          if (missing.length || getStars() < d.costStars) {
            sfx("error");
            curDecorFb = { key: "还缺：{items}", params: { items: formatMissingItems(missing, d.costStars - getStars()) } };
            renderHomeBody();
            return;
          }
          sfx("victory");
          if (d.costMat) spendResCost(d.costMat);
          addStars(-d.costStars);
          journey.ownedDecors.push(d.id);
          selectedYardDecor = d.id;
          curDecorFb = { key: "已解锁庭院装饰「{name}」！点击空地即可摆放。", params: { name: d.name } };
          renderInventory(); board(); renderHomeBody(); saveGame();
        };
      });
      $("event-content").querySelectorAll("[data-yard-cell]").forEach((btn) => {
        btn.onclick = () => {
          const idx = Number(btn.dataset.yardCell);
          if (journey.yardGrid[idx]) {
            sfx("click");
            selectedYardDecor = journey.yardGrid[idx];
            journey.yardGrid[idx] = null;
          } else if (selectedYardDecor && journey.ownedDecors.includes(selectedYardDecor)) {
            sfx("assemble");
            journey.yardGrid[idx] = selectedYardDecor;
          } else {
            return;
          }
          board(); renderHomeBody(); saveGame();
        };
      });
      $("yard-ad-gift")?.addEventListener("click", async () => {
        if (adBoxClaimed) return;
        const res = await sdk?.requestRewardedAd?.();
        if (!res?.rewarded) return;
        adBoxClaimed = true;
        const locked = yardDecors.filter((d) => !journey.ownedDecors.includes(d.id));
        if (locked.length) {
          const pick = locked[Math.floor(Math.random() * locked.length)];
          journey.ownedDecors.push(pick.id);
          selectedYardDecor = pick.id;
          curDecorFb = { key: "🎁 广告礼盒开出庭院装饰「{name}」！", params: { name: pick.name } };
        } else {
          addStars(3);
          curDecorFb = { key: "🎁 装饰全收集！礼盒转为 +3 星币。" };
        }
        sfx("victory"); sdk?.happytime?.();
        board(); renderHomeBody(); saveGame();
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
      $("event-content").querySelectorAll("[data-fertilize-plot]").forEach(btn => btn.onclick = () => {
        if (!journey.garden.flowers) return;
        const pid = Number(btn.dataset.fertilizePlot);
        const plot = journey.garden.plots.find(p => p.id === pid);
        if (!plot) return;
        sfx("assemble");
        journey.garden.flowers--;
        plot.plantedAt -= 180000;
        curOrchardFb = { key: "施入芬芳花肥，成熟周期缩短 3 分钟！" };
        board(); saveGame(); renderHomeBody();
      });
      $("event-content").querySelectorAll("[data-harvest-plot]").forEach(btn => btn.onclick = () => {
        const pid = Number(btn.dataset.harvestPlot);
        const plot = journey.garden.plots.find(p => p.id === pid);
        if (!plot || !orchardPlotStatus(plot).mature) return;
        sfx("victory"); sdk?.happytime?.();
        plot.plantedAt = Date.now();
        journey.garden.fruits += 1;
        journey.garden.saplings += 1;
        journey.energy = J.normalizeEnergy(journey.energy);
        const gain = Math.min(3, J.CAP - journey.energy.value);
        if (gain > 0) journey.energy = J.addEnergy(journey.energy, gain);
        else addStars(2);
        curOrchardFb = gain > 0
          ? { key: "果实大丰收！体力 +{gain}、果实 ×1、树苗 ×1，果树开启下一轮生长。", params: { gain } }
          : { key: "果实大丰收（体力已满转为 +2 星）！收获果实 ×1、树苗 ×1。" };
        tickJourney(); board(); saveGame(); renderHomeBody();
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
      $("finish-event").textContent = t("返回浮岛");
    };
    setActiveEventRefresh(renderHomeBody);
    renderHomeBody();
  }

  window.HOME_SYSTEM = Object.freeze({
    ORCHARD_CYCLE_MS,
    getYardProsperity,
    orchardPlotStatus,
    renderHomePreviewSvg,
    renderMissingSourceChips,
    bindLocateButtons,
    showHome
  });
})();
