/* Modular HUD panels, tactical cards bar, threat meter, inventory/codex, island breach crisis & tile upgrade bar. */
(() => {
  let lastThreatRenderSig = "";
  let lastCardsRenderSig = "";

  function energyPanel(ctx, adStatusKey = null) {
    const { $, t, sfx, sdk, J, getJourney, getStars, addStars, saveGame, tickJourney } = ctx;
    const journey = getJourney();
    journey.energy = J.normalizeEnergy(journey.energy);
    const energy = journey.energy;
    const stars = getStars();
    const amount = Math.min(5, J.CAP - energy.value);
    const adRoom = energy.value < J.CAP;
    const fruitGain = Math.min(2, J.CAP - energy.value);

    $("energy-content").innerHTML =
      '<div class="energy-total">⚡ <b>' + energy.value + '</b><span>/ ' + J.CAP + '</span></div>' +
      '<p>' + t("每天首次进入补满30体力。未满时每5分钟恢复1点，离线也会恢复。") + '</p>' +
      '<p id="recovery-clock"></p>' +
      '<section class="supply-option"><b>' + t("🎬 补给空投") + '</b><small>' + t("观看一段短视频，立即补充 5 点体力（不会超过上限 30）。") + '</small><button id="watch-ad-energy" class="item-choice" ' + (!adRoom ? "disabled" : "") + '>' + (adRoom ? t("🎬 观看广告领取 5 体力") : t("体力已满")) + '</button><small id="ad-energy-status">' + (adStatusKey ? t(adStatusKey) : "") + '</small></section>' +
      '<section class="supply-option"><b>' + t("🍎 秋季果实补给") + '</b><small>' + t("库存果实 ×{fruits}，食用 1 颗可恢复 2 点体力。", { fruits: journey.garden.fruits }) + '</small><button id="eat-fruit-energy" class="item-choice" ' + (!journey.garden.fruits || !fruitGain ? "disabled" : "") + '>' + (!journey.garden.fruits ? t("暂无果实（秋季森林可采摘）") : !fruitGain ? t("体力已满") : t("吃 1 颗果实 · +{gain} 体力", { gain: fruitGain })) + '</button></section>' +
      '<section class="supply-option"><b>' + t("✦ 星币兑换") + '</b><small>' + t("沿用背包中的星星余额，目前有 {stars}。每1星币兑换1体力。", { stars }) + '</small><button id="buy-energy" class="item-choice" ' + (!amount || stars < amount ? "disabled" : "") + '>' + (amount ? t("用 {amount} 星币换 {amount} 体力", { amount }) : t("体力已满")) + '</button></section>' +
      [{ id: "walk-5", goal: 5, reward: 3 }, { id: "walk-10", goal: 10, reward: 5 }].map((task) => {
        const claimed = energy.claimed.includes(task.id);
        const ready = energy.rolls >= task.goal;
        const room = J.CAP - energy.value >= task.reward;
        const btnText = claimed ? t("今日已领取") : !ready ? t("继续探索") : !room ? t("体力空位不足，稍后领取") : t("领取 {reward} 体力", { reward: task.reward });
        return '<section class="supply-option"><b>' + t("每日探索 {goal} 次", { goal: task.goal }) + ' <span>' + Math.min(energy.rolls, task.goal) + '/' + task.goal + '</span></b><small>' + t("奖励 {reward} 体力；每日限领一次。", { reward: task.reward }) + '</small><button class="item-choice" data-energy-task="' + task.id + '" ' + (claimed || !ready || !room ? "disabled" : "") + '>' + btnText + '</button></section>';
      }).join("");

    $("eat-fruit-energy").onclick = () => {
      journey.energy = J.normalizeEnergy(journey.energy);
      const gain = Math.min(2, J.CAP - journey.energy.value);
      if (!journey.garden.fruits || !gain) return;
      sfx("assemble");
      journey.garden.fruits--;
      journey.energy = J.addEnergy(journey.energy, gain);
      saveGame(); energyPanel(ctx); tickJourney();
    };

    $("watch-ad-energy").onclick = async () => {
      const btn = $("watch-ad-energy");
      const statusEl = $("ad-energy-status");
      if (!btn || journey.energy.value >= J.CAP) return;
      btn.disabled = true;
      if (statusEl) statusEl.textContent = t("广告加载中…");
      const result = await sdk?.requestRewardedAd?.();
      if (result?.rewarded) {
        journey.energy = J.addEnergy(journey.energy, 5);
        sfx("victory");
        sdk?.happytime?.();
        saveGame();
        energyPanel(ctx, "已领取 +5 体力！");
        tickJourney();
      } else {
        btn.disabled = journey.energy.value >= J.CAP;
        if (statusEl) statusEl.textContent = t("广告未完成，暂未获得体力。");
      }
    };

    $("buy-energy").onclick = () => {
      journey.energy = J.normalizeEnergy(journey.energy);
      const gain = Math.min(5, J.CAP - journey.energy.value);
      if (!gain || getStars() < gain) return;
      sfx("assemble");
      addStars(-gain);
      journey.energy = J.addEnergy(journey.energy, gain);
      saveGame(); energyPanel(ctx); tickJourney();
    };

    document.querySelectorAll("[data-energy-task]").forEach((button) => button.onclick = () => {
      journey.energy = J.normalizeEnergy(journey.energy);
      const task = button.dataset.energyTask === "walk-5" ? { goal: 5, reward: 3 } : { goal: 10, reward: 5 };
      const energyState = journey.energy;
      if (energyState.rolls < task.goal || energyState.claimed.includes(button.dataset.energyTask) || J.CAP - energyState.value < task.reward) return;
      sfx("victory");
      energyState.claimed.push(button.dataset.energyTask);
      journey.energy = J.addEnergy(energyState, task.reward);
      saveGame(); energyPanel(ctx); tickJourney();
    });
    tickJourney();
  }

  function getFeatureLocks(journey, previewMode = false) {
    const highest = Math.max(1, journey?.highestFloor || 1);
    const hasConquered = Object.keys(journey?.conqueredPlanets || {}).length > 0;
    const wins = journey?.threat?.wins || 0;
    const all = !!previewMode || hasConquered;
    return {
      base: all || highest >= 3 || (journey?.homeLevel || 0) >= 1,
      cards: all || wins >= 1 || highest >= 6,
      greenhouse: all || wins >= 1 || highest >= 6,
      explore: all || wins >= 1 || highest >= 6,
      arcade: all || highest >= 8,
      plaza: all || highest >= 10 || (journey?.homeLevel || 0) >= 2,
      codex: all || highest >= 10 || (journey?.homeLevel || 0) >= 2
    };
  }

  function renderProfileAccountBadge(ctx) {
    const { t, sdk, getJourney } = ctx;
    const box = document.querySelector(".player-details");
    if (!box) return;
    const j = getJourney();
    const u = sdk?.getUser?.();
    const canLogin = !!sdk?.isAccountAvailable?.();
    const lvl = (j?.threat?.wins || 0) + 1;
    const avatarHtml = u?.profilePictureUrl ? '<img class="profile-cloud-avatar" src="' + u.profilePictureUrl + '" alt="">' : "";
    const statusText = u
      ? "☁️ " + t("云存档已同步")
      : canLogin
        ? '<button type="button" id="profile-cloud-login" class="item-choice profile-login-btn">☁️ ' + t("登录同步云存档") + '</button>'
        : "💾 " + t("本机存档自动保存");
    box.innerHTML =
      '<small>' + t("岛屿探险员") + '</small>' +
      '<b class="profile-cloud-name">' + avatarHtml + (u?.username ? u.username : t("小修")) + ' · Lv.' + lvl + '</b>' +
      '<span>' + statusText + '</span>';
    document.getElementById("profile-cloud-login")?.addEventListener("click", async () => {
      ctx.sfx("click");
      await sdk?.promptAccountLogin?.();
      renderProfileAccountBadge(ctx);
    });
  }

  function renderGuide(ctx) {
    const { $, t, getJourney, getShipUnlocked, getBattleCount } = ctx;
    renderProfileAccountBadge(ctx);
    const el = $("guide-progress");
    if (!el) return;
    const j = getJourney();
    const highest = j?.highestFloor || 1;
    const craftedGear = (getShipUnlocked?.()?.size || 3) > 3;
    const steps = [
      { done: highest >= 3, title: "逐层攀登浮空岛", detail: "点击底部「攀登」推进云层，探索森林、海岸与遗迹收集材料。" },
      { done: highest >= 3 && (craftedGear || (j?.homeLevel || 0) > 0), title: "解锁基地与混搭工坊", detail: "第 3 关起开放星际基地与制造工坊，打造或混搭专属武器与外挂。" },
      { done: getBattleCount() > 0, title: "拖拽改装迎战首领", detail: "在停机坪按五行克制拖装武器，战损后用材料或广告修复再战。" },
      { done: (j?.threat?.wins || 0) > 0, title: "夺回装备 · 征服星系", detail: "击退每 5 层首领夺回被缴获装备，攻克顶层解锁全新星球！" }
    ];
    el.innerHTML = steps.map((x, i) => '<div class="guide-step ' + (x.done ? "is-done" : "") + '"><span>' + (x.done ? "✓" : (i + 1)) + '</span><div><b>' + t(x.title) + '</b><small>' + t(x.detail) + '</small></div></div>').join("");
  }

  function renderCodex(ctx) {
    const { $, t, sfx, D, C, getJourney, getBag, getDiscoveries, getShipUnlocked, getCodexTab, setCodexTab, formatCost } = ctx;
    const tabs = $("codex-tabs");
    const body = $("codex-content");
    const count = $("codex-count");
    if (!tabs || !body) return;
    const journey = getJourney();
    const bag = getBag();
    const discoveries = getDiscoveries();
    const shipUnlocked = getShipUnlocked();
    const recipeCatalog = C.RECIPE_CATALOG;
    const shipModules = C.SHIP_MODULES;
    const codexTab = getCodexTab();
    const parts = D.items.flatMap((x) => x.parts);
    const partCount = parts.filter((p) => bag.some((q) => q.id === p.id)).length;
    const mashupEggs = window.MASHUP_DATA?.easterEggs || [];
    const conqueredCount = Object.keys(journey.conqueredPlanets || {}).length;
    const unlockedCount = Math.max(1, (journey.unlockedPlanets || [1]).length);
    const title = { works: "作品配方", parts: "零件收藏", modules: "飞船模块", badges: "彩蛋勋章", planets: "星球图鉴" };
    const counts = {
      works: discoveries.size + "/" + recipeCatalog.length,
      parts: partCount + "/" + parts.length,
      modules: shipUnlocked.size + "/" + shipModules.length,
      badges: journey.mashupBadges.length + "/" + mashupEggs.length,
      planets: conqueredCount + "/" + Math.max(4, unlockedCount)
    };
    if (count) count.textContent = Object.values(counts).join(" · ");
    tabs.innerHTML = Object.keys(title).map((k) => '<button class="codex-tab ' + (codexTab === k ? "is-active" : "") + '" data-codex-tab="' + k + '">' + t(title[k]) + ' <small>' + counts[k] + '</small></button>').join("");
    tabs.querySelectorAll("[data-codex-tab]").forEach((btn) => btn.onclick = () => {
      ctx.sfx("click");
      setCodexTab(btn.dataset.codexTab);
      renderCodex(ctx);
    });
    if (codexTab === "planets") {
      const unlockedSet = new Set(journey.unlockedPlanets || [1]);
      const maxP = Math.max(4, ...unlockedSet);
      const list = [];
      for (let pid = 1; pid <= maxP; pid++) {
        const pSpec = C.getPlanetSpec ? C.getPlanetSpec(pid) : { id: pid, name: "漂流樱云母星", floors: 15, emoji: "🌸", bonusDesc: "" };
        const pName = pSpec.nameParams ? t(pSpec.name, pSpec.nameParams) : t(pSpec.name);
        const done = !!journey.conqueredPlanets?.[pid];
        const openP = unlockedSet.has(pid) || done;
        const cur = journey.planetProgress?.[pid]?.highestFloor || 1;
        list.push('<article class="codex-item ' + (done ? "is-found" : "") + '"><span class="codex-art">' + (openP ? pSpec.emoji : "🔒") + '</span><div><b>' + pName + ' (' + Math.min(cur, pSpec.floors) + '/' + pSpec.floors + ')</b><small>' + t(pSpec.bonusDesc || "") + '</small></div>' + (openP ? '<button type="button" class="item-choice" data-codex-planet="' + pid + '">' + t(pid === (journey.activePlanetId || 1) ? "当前" : "启航") + '</button>' : '<em>' + t("未解锁") + '</em>') + '</article>');
      }
      body.innerHTML = list.join("");
      body.querySelectorAll("[data-codex-planet]").forEach((b) => {
        b.onclick = () => {
          ctx.sfx("click");
          ctx.switchPlanet?.(Number(b.dataset.codexPlanet));
        };
      });
    } else if (codexTab === "works") {
      body.innerHTML = recipeCatalog.map((x) => {
        const yes = discoveries.has(x.id);
        return '<article class="codex-item ' + (yes ? "is-found" : "") + '"><span class="codex-art">' + (yes ? x.emoji : "🔒") + '</span><div><b>' + t(x.name) + '</b><small>' + (yes ? t(x.desc) : t("尚未发现 · 到工坊尝试零件配方")) + '</small></div><em>' + t(yes ? "已发现" : "未发现") + '</em></article>';
      }).join("");
    } else if (codexTab === "parts") {
      body.innerHTML = parts.map((p) => {
        const yes = bag.some((q) => q.id === p.id);
        const source = p.id.startsWith("radio") ? "收音机物品关" : "台灯物品关";
        return '<article class="codex-item ' + (yes ? "is-found" : "") + '"><span class="codex-art">' + (yes ? p.emoji : "🔒") + '</span><div><b>' + (yes ? t(p.name) : t("未收集零件")) + '</b><small>' + (yes ? t("已收入零件背包") : t("获取线索：{source} · 拆解收集", { source: t(source) })) + '</small></div><em>' + t(yes ? "已收集" : "未收集") + '</em></article>';
      }).join("");
    } else if (codexTab === "badges") {
      body.innerHTML = mashupEggs.map((e) => {
        const yes = journey.mashupBadges.includes(e.id);
        const bItem = window.MASHUP_DATA?.baseItems?.find((x) => x.id === e.itemId);
        const aPart = window.MASHUP_DATA?.attrParts?.find((x) => x.id === e.partId);
        const combo = bItem && aPart ? (bItem.emoji + " " + t(bItem.name) + " + " + aPart.emoji + " " + t(aPart.name)) : "";
        return '<article class="codex-item ' + (yes ? "is-found" : "") + '"><span class="codex-art">' + (yes ? e.emoji : "🔒") + '</span><div><b>' + t(yes ? e.badge : "神秘勋章") + '</b><small>' + (yes ? (t(e.name) + (combo ? " (" + combo + ")" : "") + " · " + t(e.desc)) : t("工坊混搭隐藏配方解锁")) + '</small></div><em>' + t(yes ? "已解锁" : "未解锁") + '</em></article>';
      }).join("");
    } else {
      body.innerHTML = shipModules.map((m) => {
        const yes = shipUnlocked.has(m.id);
        const stat = m.hp ? t("耐久 {hp} · 护甲 {armor}", { hp: m.hp, armor: m.armor }) : m.speed ? t("机动 {speed}", { speed: m.speed }) : t("火力 {damage}", { damage: m.damage });
        const cost = m.cost ? formatCost(m.cost) : t("初始模块");
        return '<article class="codex-item ' + (yes ? "is-found" : "") + '"><span class="codex-art">' + (yes ? m.emoji : "🔒") + '</span><div><b>' + t(m.name) + '</b><small>' + stat + ' · ' + (yes ? t("已解锁") : t("{cost} · 飞船工坊制作", { cost })) + '</small></div><em>' + t(yes ? "已解锁" : "未解锁") + '</em></article>';
      }).join("");
    }
  }

  function renderInventory(ctx) {
    const { $, t, C, getJourney, getMaterials, saveGame, syncHomeRipeBadge } = ctx;
    const journey = getJourney();
    const materials = getMaterials();
    const shipPartsMeta = C.SHIP_PARTS_META;
    const el = $("inventory");
    if (el) {
      const shipChips = Object.entries(shipPartsMeta).map(([k, meta]) =>
        journey.shipParts[k] ? '<span class="material-chip">' + meta.emoji + " " + t(meta.name) + ' × ' + journey.shipParts[k] + '</span>' : ""
      ).join("");
      const shieldChips = Object.values(window.BOSS_SPECIES?.SPECIES_SHIELDS || {}).map((s) => {
        const cnt = journey.speciesShields?.[s.id] || 0;
        const worn = journey.buffs?.activeSpeciesShield === s.id;
        return (cnt > 0 || worn) ? '<span class="material-chip">' + s.emoji + ' ' + t(s.name) + (worn ? ' ✓' : ' ×' + cnt) + '</span>' : "";
      }).join("");
      const mashupCount = Object.values(journey.mashupStock?.base || {}).reduce((a, b) => a + (Number(b) || 0), 0)
        + Object.values(journey.mashupStock?.attr || {}).reduce((a, b) => a + (Number(b) || 0), 0);
      const st = journey.starTech || { hpLv: 0, atkLv: 0 };
      const techLine = (st.hpLv || st.atkLv) ? '<div class="inventory-parts">⭐ ' + t("星核微调：+{hp} 耐久 · +{atk} 火力", { hp: (st.hpLv || 0) * 4, atk: (st.atkLv || 0) * 2 }) + '</div>' : "";
      el.innerHTML = Object.entries(materials).map(([n, v]) => '<span class="material-chip">' + t(n) + ' × ' + v + '</span>').join("") +
        shipChips +
        (shieldChips ? '<div class="inventory-parts">' + shieldChips + '</div>' : "") +
        '<div class="tool-inventory">🌀 ' + t("传送翼") + ' ×' + (journey.teleportTickets || 0) + '　🎲 ' + t("免费骰") + ' ×' + (journey.freeDiceRolls || 0) + (mashupCount ? '　🧪 ×' + mashupCount : '') + '</div>' +
        techLine;
    }
    saveGame();
    syncHomeRipeBadge();
  }

  function renderGoal(ctx) {
    const { $, t, C, getJourney, getShipUnlocked, getStars, getResName, getResCount } = ctx;
    const journey = getJourney();
    const homes = C.HOMES;
    const shipModules = C.SHIP_MODULES;
    const shipUnlocked = getShipUnlocked();
    const stars = getStars();
    const choices = [
      ...(journey.homeLevel < homes.length - 1 ? [{ id: "home", name: t("升级家园：{name}", { name: t(homes[journey.homeLevel + 1].name) }), cost: homes[journey.homeLevel + 1].cost, stars: homes[journey.homeLevel + 1].stars, where: "小修的家" }] : []),
      ...shipModules.filter((m) => m.cost && !shipUnlocked.has(m.id)).map((m) => ({ id: m.id, name: t("制作{name}", { name: t(m.name) }), cost: m.cost, stars: 0, where: "飞船工坊" }))
    ];
    const box = $("goal-progress");
    const select = $("goal-select");
    if (!box || !select) return;
    if (!choices.some((x) => x.id === journey.goalId)) journey.goalId = choices[0]?.id || "";
    const options = choices.map((x) => '<option value="' + x.id + '">' + x.name + '</option>').join("");
    if (select.innerHTML !== options) { select.innerHTML = options; select.value = journey.goalId; }
    if (select.value !== journey.goalId) select.value = journey.goalId;
    const goal = choices.find((x) => x.id === journey.goalId);
    const markup = goal
      ? '<b>' + goal.name + '</b><small>' + t("到{where}完成", { where: t(goal.where) }) + '</small><div class="goal-needs">' + Object.entries(goal.cost).map(([name, count]) => '<span class="' + (getResCount(name) >= count ? "enough" : "missing") + '">' + t(getResName(name)) + ' ' + getResCount(name) + '/' + count + '</span>').join("") + (goal.stars ? '<span class="' + (stars >= goal.stars ? "enough" : "missing") + '">' + t("星币") + ' ' + stars + '/' + goal.stars + '</span>' : "") + '</div>'
      : '<p>' + t("家园和飞船模块目标都已完成。") + '</p>';
    if (box.innerHTML !== markup) box.innerHTML = markup;
    select.disabled = !choices.length;
  }

  function renderThreatBar(ctx) {
    const {
      $, t, sfx, sdk, getJourney, getCurrentBoss, getActivePlanet, getNextBossFloorForPlanet,
      getPlayerCombatPower, getBossCombatPower, getIslandCurHp, getIslandMaxHp, getIsMoving, open
    } = ctx;
    const bar = $("threat-bar");
    if (!bar) return;
    const journey = getJourney();
    const th = journey.threat;
    const boss = getCurrentBoss();
    const planet = getActivePlanet ? getActivePlanet() : { id: 1, name: "漂流樱云母星", floors: 15, emoji: "🌸" };
    const highestFloor = Math.min(planet.floors, Math.max(1, journey.highestFloor || 1));
    const bossFloor = boss.bossFloor || (getNextBossFloorForPlanet ? getNextBossFloorForPlanet(planet.id) : Math.min(planet.floors, Math.ceil(highestFloor / 5) * 5));
    const myPwr = getPlayerCombatPower();
    const bossPwr = getBossCombatPower(boss);
    const curHp = getIslandCurHp();
    const maxHp = getIslandMaxHp();
    const hpPct = Math.max(0, Math.min(100, Math.round((curHp / maxHp) * 100)));
    const now = Date.now();
    const orchardCycle = window.HOME_SYSTEM?.ORCHARD_CYCLE_MS || (10 * 60 * 1000);
    const ripeCount = (journey.garden?.plots || []).filter((p) => now - p.plantedAt >= (p.cycleMs || orchardCycle)).length;
    const alienPartCount = (th.alienParts || []).length;
    const lang = window.I18N?.getLang?.() || "zh";
    const floorsToBoss = Math.max(0, bossFloor - highestFloor);
    const sig = `${lang}|${planet.id}|${th.wave}|${floorsToBoss}|${myPwr}|${bossPwr}|${curHp}|${maxHp}|${journey.homeLevel}|${highestFloor}|${bossFloor}|${ripeCount}|${alienPartCount}`;
    if (sig === lastThreatRenderSig) return;
    lastThreatRenderSig = sig;
    const ratio = Math.max(0.08, Math.min(1, (5 - floorsToBoss) / 5));
    const pct = Math.round(ratio * 100);
    const elemIcon = { bio: "🌱", thermal: "🔥", gravity: "🪨", magnetic: "🧲", cryo: "❄️" }[boss.type] || "🛸";
    const pwrCls = myPwr >= bossPwr ? "is-strong" : "is-warn";
    const hpCls = hpPct > 55 ? "is-ok" : hpPct > 25 ? "is-mid" : "is-low";
    const pName = planet.nameParams ? t(planet.name, planet.nameParams) : t(planet.name);
    const chLabel = '<span class="chapter-name">' + planet.emoji + " " + pName + '</span><span class="chapter-floor">' + highestFloor + "/" + planet.floors + '</span>';
    const diffIcon = boss.difficultyIcon || "🟢";
    bar.classList.toggle("is-alert", floorsToBoss === 0);
    bar.innerHTML =
      '<div class="threat-top">' +
        '<div class="threat-info">' +
          '<div class="threat-head"><span class="chapter-pill">' + chLabel + '</span><span>' + elemIcon + '</span><b>' + diffIcon + t(boss.name) + ' · F' + bossFloor + '</b>' + (alienPartCount > 0 ? '<span class="alien-loot-pill" title="' + t("外星舰已缴获配件强化中，击退可夺回") + '">🛸+' + alienPartCount + '</span>' : '') + '<span class="threat-pwr ' + pwrCls + '">⚔️' + myPwr + '/' + bossPwr + '</span><span class="threat-steps">' + (floorsToBoss === 0 ? t("🎯 首领关") : t("差{n}层", { n: floorsToBoss })) + '</span></div>' +
          '<div class="threat-meter"><span style="width:' + pct + '%"></span></div>' +
        '</div>' +
      '</div>' +
      '<button type="button" id="island-hp-row" class="island-hp-row" title="' + t("点击进入星际基地总控台") + '">' +
        '<span class="island-hp-label">🏛️ Lv.' + (journey.homeLevel || 0) + ' ' + curHp + '/' + maxHp + '</span>' +
        '<span class="island-hp-track"><span class="island-hp-fill ' + hpCls + '" style="width:' + hpPct + '%"></span></span>' +
        (ripeCount > 0 ? '<span class="island-ripe-pill">🍎 ' + ripeCount + '</span>' : '<span class="island-hp-fix">🔧</span>') +
      '</button>';
    $("island-hp-row").onclick = () => {
      if (sdk?.isPaused?.() || getIsMoving() || !$("event-card").hidden) return;
      sfx("click");
      open("家园");
    };
  }

  function renderRemotePicker(ctx) {
    const {
      $, t, sfx, sdk, getJourney, getIsMoving, getRemotePickerOpen, setRemotePickerOpen,
      getTeleportMode, setTeleportMode, getFloorSpec, getActivePlanet, climbFloor, saveGame, board
    } = ctx;
    const picker = $("remote-picker");
    if (!picker) return;
    const journey = getJourney();
    const isOpen = getRemotePickerOpen() || getTeleportMode();
    if (!isOpen || getIsMoving() || !$("event-card").hidden || journey.restUntil > Date.now()) {
      if (getRemotePickerOpen()) setRemotePickerOpen(false);
      picker.hidden = true;
      picker.innerHTML = "";
      return;
    }
    const planet = getActivePlanet ? getActivePlanet() : { id: 1, floors: 15 };
    const highest = Math.min(planet.floors, Math.max(1, journey.highestFloor || 1));
    const tickets = Math.max(0, journey.teleportTickets || 0);
    const floors = [];
    for (let f = 1; f <= highest; f++) {
      const sp = getFloorSpec ? getFloorSpec(f, planet.id) : { icon: "☁️" };
      const isComb = ctx.isCombatFloor ? ctx.isCombatFloor(sp) : !!(sp.isBoss || sp.kind === "敌机巡逻" || sp.kind === "精英护航");
      if (f === highest || isComb) floors.push({ f, sp });
    }
    const visibleFloors = floors.slice(-8);
    picker.hidden = false;
    picker.innerHTML =
      '<span>🌀 ' + t("传送翼·免体力双倍战利品") + ' (×' + tickets + ')</span>' +
      visibleFloors.map(({ f, sp }) =>
        '<button type="button" class="remote-die-btn" data-teleport-floor="' + f + '" ' + (tickets <= 0 ? "disabled" : "") + '>F' + f + ' ' + sp.icon + '</button>'
      ).join("") +
      '<button type="button" class="remote-die-btn is-ad-pill" id="ad-teleport-wing">🎬 ' + t("看广告领 +1 传送翼") + '</button>' +
      '<button type="button" class="remote-die-btn" id="close-remote-picker" aria-label="' + t("关闭") + '">×</button>';
    picker.querySelectorAll("[data-teleport-floor]").forEach((btn) => {
      btn.onclick = () => {
        const target = Number(btn.dataset.teleportFloor);
        setRemotePickerOpen(false);
        setTeleportMode(false);
        climbFloor(target, { useTeleport: true });
      };
    });
    $("ad-teleport-wing").onclick = async () => {
      const btn = $("ad-teleport-wing");
      if (btn) btn.disabled = true;
      const res = await sdk?.requestRewardedAd?.();
      if (res?.rewarded) {
        journey.teleportTickets = (journey.teleportTickets || 0) + 1;
        sfx("victory"); sdk?.happytime?.();
        saveGame();
        board();
      } else if (btn) {
        btn.disabled = false;
      }
    };
    $("close-remote-picker").onclick = () => {
      setRemotePickerOpen(false);
      setTeleportMode(false);
      renderRemotePicker(ctx);
    };
  }

  function playTacticalCard(ctx, cardId) {
    const { sfx, J, getJourney, setBoardMessage, tickJourney, saveGame } = ctx;
    const journey = getJourney();
    if (!journey.cards) journey.cards = {};
    if (cardId === "shield") {
      if (journey.buffs.glitchGuard || (journey.cards.shield || 0) <= 0) return false;
      sfx("shield");
      journey.cards.shield--;
      journey.buffs.glitchGuard = true;
      setBoardMessage("🛡️ 护盾卡已激活！下战开局 +15 护盾（围攻轰击减伤 70%）。");
    } else if (cardId === "overdrive") {
      const alreadyReady = (journey.buffs.overchargeAtk || 0) >= 5 && !!journey.buffs.firstStrikeCrit;
      if (alreadyReady || (journey.cards.overdrive || 0) <= 0) return false;
      sfx("assemble");
      journey.cards.overdrive--;
      journey.buffs.overchargeAtk = Math.max(journey.buffs.overchargeAtk || 0, 5);
      journey.buffs.firstStrikeCrit = true;
      setBoardMessage("⚡ 过载卡已激活！下战武器火力 +5 且首击 1.5 倍暴击！");
    } else if (cardId === "repair") {
      if ((journey.cards.repair || 0) <= 0) return false;
      journey.cards.repair--;
      sfx("victory");
      if ((journey.islandIntegrity || 0) < 100) {
        journey.islandIntegrity = Math.min(100, (journey.islandIntegrity || 0) + 20);
        window.ISLAND_MAP?.playEffect?.("upgrade-glow");
        setBoardMessage("🔧 急修卡生效！星际基地完好度恢复至 {pct}%。", { pct: journey.islandIntegrity });
      } else {
        journey.energy = J.addEnergy(journey.energy, 3);
        setBoardMessage("🔧 基地已满血！急修卡转为补充 +3 ⚡ 体力。");
      }
    } else {
      return false;
    }
    renderTacticalCards(ctx);
    renderThreatBar(ctx);
    tickJourney();
    saveGame();
    return true;
  }

  function locateResource(ctx, resKey) {
    const { C, getJourney, getActivePlanet, getFloorSpec, getResName, closeEventOverlay, setBoardMessage } = ctx;
    const src = C.RESOURCE_SOURCES?.[resKey];
    if (!src) return;
    const journey = getJourney();
    const planet = getActivePlanet ? getActivePlanet() : { id: 1, floors: 15 };
    const floors = [];
    for (let f = 1; f <= (planet.floors || 15); f++) {
      const sp = getFloorSpec ? getFloorSpec(f, planet.id) : null;
      if (sp && src.tileKinds?.includes(sp.kind)) floors.push(f);
    }
    if (!floors.length && src.exploreZone) {
      for (let f = 1; f <= (planet.floors || 15); f++) {
        const sp = getFloorSpec ? getFloorSpec(f, planet.id) : null;
        if (sp && sp.zone === src.exploreZone) floors.push(f);
      }
    }
    const highest = Math.min(planet.floors || 15, Math.max(1, journey.highestFloor || 1));
    const finalFloors = floors.length ? floors : [highest];
    const reachable = finalFloors.filter((f) => f <= highest);
    const focusTarget = reachable.length ? reachable[reachable.length - 1] : finalFloors[0];
    closeEventOverlay();
    window.ISLAND_MAP?.highlightTiles?.(finalFloors);
    window.ISLAND_MAP?.focusFloor?.(focusTarget);
    setBoardMessage("📍 已标出可获取「{item}」的楼层（{floors}）：{hint}", {
      item: getResName(resKey === "stars" ? "星币" : resKey),
      floors: finalFloors.slice(0, 5).map((n) => "F" + n).join("、"),
      hint: src.hint
    });
  }

  function renderTacticalCards(ctx) {
    const {
      $, t, sfx, sdk, getJourney, getIsMoving, getTeleportMode, setTeleportMode,
      getRemotePickerOpen, setRemotePickerOpen, open
    } = ctx;
    const host = $("tactical-cards");
    if (!host) return;
    const journey = getJourney();
    const blocked = sdk?.isPaused?.() || getIsMoving() || journey.restUntil > Date.now();
    const tickets = Math.max(0, journey.teleportTickets || 0);
    const shieldCount = Math.max(0, journey.cards?.shield || 0);
    const overdriveCount = Math.max(0, journey.cards?.overdrive || 0);
    const repairCount = Math.max(0, journey.cards?.repair || 0);
    const shieldActive = !!journey.buffs.glitchGuard;
    const overdriveActive = (journey.buffs.overchargeAtk || 0) >= 5 && !!journey.buffs.firstStrikeCrit;
    const teleportActive = !!(getTeleportMode() || getRemotePickerOpen());
    const highest = journey.highestFloor || 1;
    const lang = window.I18N?.getLang?.() || "zh";
    const locks = getFeatureLocks(journey, ctx.getPreviewMode?.());
    const homeBtn = $("tower-home-btn");
    if (homeBtn) homeBtn.classList.toggle("is-locked-nav", !locks.base);
    if (!locks.base) {
      host.hidden = true;
      lastCardsRenderSig = "locked|" + lang;
      renderRemotePicker(ctx);
      return;
    }
    host.hidden = false;
    const sig = `${lang}|${locks.cards ? 1 : 0}|${blocked ? 1 : 0}|${tickets}|${teleportActive ? 1 : 0}|${shieldCount}|${shieldActive ? 1 : 0}|${overdriveCount}|${overdriveActive ? 1 : 0}|${repairCount}|${journey.islandIntegrity}|${highest}|${journey.activePlanetId || 1}`;
    if (sig !== lastCardsRenderSig) {
      lastCardsRenderSig = sig;
      const cardsHtml = locks.cards
        ? '<button type="button" id="pill-teleport-wing" class="tactical-card-btn ' + (teleportActive ? "is-active" : "") + '" title="' + t("免体力直达前线或战斗层（战斗双倍战利品）") + '" ' + (blocked ? "disabled" : "") + '>' +
            '<span>🌀</span><span>' + t("传送翼") + '</span><em>×' + tickets + '</em>' +
          '</button>' +
          '<button type="button" id="pill-shield-card" class="tactical-card-btn ' + (shieldActive ? "is-active" : "") + '" title="' + t("下战开局 +15 护盾 · 围攻减伤 70% · 免疫故障") + '" ' + (blocked || shieldCount <= 0 || shieldActive ? "disabled" : "") + '>' +
            '<span>🛡️</span><span>' + t(shieldActive ? "护盾已开" : "护盾") + '</span><em>×' + shieldCount + '</em>' +
          '</button>' +
          '<button type="button" id="pill-overdrive-card" class="tactical-card-btn ' + (overdriveActive ? "is-active" : "") + '" title="' + t("下战火力 +5 且首击触发 1.5 倍暴击") + '" ' + (blocked || overdriveCount <= 0 || overdriveActive ? "disabled" : "") + '>' +
            '<span>⚡</span><span>' + t(overdriveActive ? "过载就绪" : "过载") + '</span><em>×' + overdriveCount + '</em>' +
          '</button>' +
          '<button type="button" id="pill-repair-card" class="tactical-card-btn" title="' + t("立刻恢复基地完好度 +20%（满血时改为 +3 体力）") + '" ' + (blocked || repairCount <= 0 ? "disabled" : "") + '>' +
            '<span>🔧</span><span>' + t("急修") + '</span><em>×' + repairCount + '</em>' +
          '</button>'
        : "";
      host.innerHTML =
        cardsHtml +
        '<button type="button" id="pill-home-shortcut" class="tactical-card-btn" title="' + t("进入独立星际基地、星球图鉴与工坊") + '" ' + (blocked ? "disabled" : "") + '>' +
          '<span>🏛️</span><span>' + t("基地") + '</span>' +
        '</button>';
      if (locks.cards) {
        $("pill-teleport-wing").onclick = () => {
          if (sdk?.isPaused?.() || getIsMoving() || !$("event-card").hidden || journey.restUntil > Date.now()) return;
          sfx("click");
          const nextOpen = !(getRemotePickerOpen() || getTeleportMode());
          setRemotePickerOpen(nextOpen);
          setTeleportMode(nextOpen && tickets > 0);
          renderRemotePicker(ctx);
        };
        $("pill-shield-card").onclick = () => {
          if (sdk?.isPaused?.() || getIsMoving() || !$("event-card").hidden || journey.restUntil > Date.now()) return;
          playTacticalCard(ctx, "shield");
        };
        $("pill-overdrive-card").onclick = () => {
          if (sdk?.isPaused?.() || getIsMoving() || !$("event-card").hidden || journey.restUntil > Date.now()) return;
          playTacticalCard(ctx, "overdrive");
        };
        $("pill-repair-card").onclick = () => {
          if (sdk?.isPaused?.() || getIsMoving() || !$("event-card").hidden || journey.restUntil > Date.now()) return;
          playTacticalCard(ctx, "repair");
        };
      }
      $("pill-home-shortcut").onclick = () => {
        if (sdk?.isPaused?.() || getIsMoving() || !$("event-card").hidden || journey.restUntil > Date.now()) return;
        sfx("click");
        open("家园");
      };
    }
    renderRemotePicker(ctx);
  }

  function showIslandCrash(ctx) {
    const {
      $, t, sfx, sdk, getJourney, getMaterials, getStars, addStars,
      getTileLevel, getWaveMaxSteps, getResName, grantAlienVictoryPart,
      renderInventory, board, tickJourney, saveGame, setActiveEventRefresh
    } = ctx;
    const journey = getJourney();
    const materials = getMaterials();
    const stars = getStars();
    const upgradedFloors = Object.keys(journey.floorLevels || {}).map(Number).filter((f) => f >= 1 && getTileLevel(f) > 1);
    const targetFloor = upgradedFloors.length ? upgradedFloors[Math.floor(Math.random() * upgradedFloors.length)] : 0;
    const oldHomeLv = journey.homeLevel || 0;
    const lostMats = {};
    Object.keys(materials).forEach((k) => {
      if (materials[k] > 0) lostMats[k] = Math.ceil(materials[k] * 0.3);
    });
    const lostStars = stars > 0 ? Math.min(30, Math.max(1, Math.floor(stars * 0.2))) : 0;

    let resolved = false;
    let rescueResult = null;
    const card = $("event-card");
    card.hidden = false;
    card.dataset.kind = "急救";
    card.classList.remove("is-fullscreen-3d", "is-workshop-3d");

    const finalizeRecovery = (rescued) => {
      resolved = true;
      journey.threat.alertActive = false;
      journey.threat.overdueRolls = 0;
      journey.buffs.bossShieldBreak = 0;
      journey.buffs.challengeShield = 0;
      journey.buffs.firstStrikeCrit = false;
      journey.buffs.starOvercharge = false;
      journey.buffs.overchargeAtk = 0;
      journey.buffs.fruitPower = false;
      if (rescued) {
        Object.entries(lostMats).forEach(([k, v]) => {
          const half = Math.floor(v / 2);
          if (half > 0) materials[k] = Math.max(0, materials[k] - half);
        });
        journey.islandIntegrity = 55;
        journey.threat.stepsLeft = getWaveMaxSteps(journey.threat.wave || 1);
        rescueResult = {
          rescued: true,
          titleKey: "🛡️ 紧急护盾抢救成功！",
          bodyKey: "成功保住家园等级与已建地块，仅损耗一半基础建材，浮岛恢复至 55% 完好度！"
        };
      } else {
        if (journey.homeLevel > 0) journey.homeLevel--;
        if (targetFloor > 0) journey.floorLevels[targetFloor] = Math.max(1, getTileLevel(targetFloor) - 1);
        Object.entries(lostMats).forEach(([k, v]) => {
          materials[k] = Math.max(0, materials[k] - v);
        });
        if (lostStars > 0) addStars(-lostStars);
        const alienGain = grantAlienVictoryPart();
        journey.islandIntegrity = 55;
        journey.threat.stepsLeft = getWaveMaxSteps(journey.threat.wave || 1);
        const lossDetails = [];
        if (oldHomeLv > 0) lossDetails.push(t("家园降级 Lv.{from}→Lv.{to}", { from: oldHomeLv, to: journey.homeLevel }));
        if (targetFloor > 0) lossDetails.push(t("第 {floor} 层降级", { floor: targetFloor }));
        const matStr = Object.entries(lostMats).filter(([, v]) => v > 0).map(([k, v]) => t("{item} ×{count}", { item: t(k), count: v })).join("、");
        if (matStr) lossDetails.push(t("被掠夺 {items}", { items: matStr }));
        if (lostStars > 0) lossDetails.push(t("星币 -{n}", { n: lostStars }));
        lossDetails.push(t("外星舰夺得「{part}」（{effect}）", { part: t(getResName(alienGain.partKey)), effect: t(alienGain.effect.label) }));
        rescueResult = {
          rescued: false,
          titleKey: "💥 浮岛失守，进入战后重建",
          bodyKey: lossDetails.join(" · ")
        };
      }
      renderInventory(); board(); tickJourney(); saveGame();
      renderCrash();
    };

    const renderCrash = () => {
      $("event-type").textContent = t("浮岛失守危机");
      if (!resolved) {
        $("event-title").textContent = "🚨 " + t("浮岛护盾归零，外星舰长驱直入！");
        $("event-description").textContent = t("长期放任围攻导致浮岛防线崩溃！可观看紧急补给广告保住家园等级，或承担降级与物资掠夺。");
        const previewItems = [
          oldHomeLv > 0 ? "<li>🏚️ " + t("家园建筑降级：Lv.{from} → Lv.{to}", { from: oldHomeLv, to: oldHomeLv - 1 }) + "</li>" : "",
          targetFloor > 0 ? "<li>⬇️ " + t("随机云层降级：第 {floor} 层降至 Lv.{to}", { floor: targetFloor, to: getTileLevel(targetFloor) - 1 }) + "</li>" : "",
          Object.values(lostMats).some((v) => v > 0) || lostStars > 0
            ? "<li>💰 " + t("被掠夺 30% 基础材料与 {stars} 星币", { stars: lostStars }) + "</li>" : "",
          "<li>🛸 " + t("外星舰夺取 1 件飞船配件自我强化，后续需击退夺回！") + "</li>"
        ].filter(Boolean).join("");
        $("event-content").innerHTML =
          '<div class="goal-card"><b>⚠️ ' + t("失守损失清算") + '</b><ul>' + previewItems + '</ul>' +
          '<small>' + t("已造好的武器、已购家具与图鉴均永久保留。") + '</small></div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px">' +
            '<button id="crash-ad-rescue" class="primary-button">🎬 ' + t("紧急护盾抢救（看广告免降级）") + '</button>' +
            '<button id="crash-accept-loss" class="item-choice">' + t("接受失守并重建 (55%血)") + '</button>' +
          '</div>';
        $("finish-event").hidden = true;
        $("crash-ad-rescue").onclick = async () => {
          const btn = $("crash-ad-rescue");
          btn.disabled = true;
          const res = await sdk?.requestRewardedAd?.();
          if (res?.rewarded) {
            sfx("victory"); sdk?.happytime?.();
            finalizeRecovery(true);
          } else {
            btn.disabled = false;
          }
        };
        $("crash-accept-loss").onclick = () => {
          sfx("error");
          finalizeRecovery(false);
        };
      } else {
        $("event-title").textContent = t(rescueResult.titleKey);
        $("event-description").textContent = rescueResult.rescued ? t(rescueResult.bodyKey) : rescueResult.bodyKey;
        $("event-content").innerHTML = '<div class="goal-card"><b>🛠️ ' + t("浮岛已重整（当前完好度 55%）") + '</b><p>' + t("请尽快补强船体或使用护盾卡迎战外星舰队！") + '</p></div>';
        $("finish-event").hidden = false;
        $("finish-event").disabled = false;
        $("finish-event").textContent = t("返回浮岛");
      }
    };
    setActiveEventRefresh(renderCrash);
    renderCrash();
  }

  function renderTileUpgradeBar(ctx, earnedStars = 0) {
    const { $, t, sfx, sdk, getActiveFloorNum, addStars, saveGame } = ctx;
    const card = $("event-card");
    const floorNum = getActiveFloorNum ? getActiveFloorNum() : 0;
    if (!card || card.hidden) return;
    card.querySelectorAll(".tile-upgrade-bar").forEach((el) => el.remove());
    if (floorNum < 1 || earnedStars <= 0) return;
    const k = card.dataset.kind;
    if (!k || k === "回退格" || k === "飞船工坊" || k === "家园" || k === "家园装扮" || k === "悠闲格" || k === "急救" || k === "幸运骰子") return;

    const bar = document.createElement("div");
    bar.className = "tile-upgrade-bar";
    let doubled = false;
    const rebuild = () => {
      bar.innerHTML = doubled
        ? '<span class="perk-chip">✨ ' + t("已领取本关 +{n}★ 双倍奖励！", { n: earnedStars }) + '</span>'
        : '<button type="button" id="event-double-stars" class="item-choice">🎬 ' + t("看广告本关 +{n}★ 翻倍", { n: earnedStars }) + '</button>';
      bar.querySelector("#event-double-stars")?.addEventListener("click", async () => {
        const btn = bar.querySelector("#event-double-stars");
        if (btn) btn.disabled = true;
        const res = await sdk?.requestRewardedAd?.();
        if (res?.rewarded && !doubled) {
          doubled = true;
          sfx("victory"); sdk?.happytime?.();
          addStars(earnedStars);
          saveGame();
        }
        rebuild();
      });
    };
    rebuild();
    const sheet = $("event-content").querySelector(".result3d-sheet");
    if (card.classList.contains("is-fullscreen-3d") && sheet) sheet.appendChild(bar);
    else card.insertBefore(bar, $("finish-event"));
  }

  function renderTileTip(ctx, floorNum) {
    const {
      $, t, sfx, C, getFloorSpec, getJourney,
      climbFloor, setTileTipIndex, getPreviewMode, enterPreviewTile, openBaseHub3D
    } = ctx;
    const f = Math.max(1, Number(floorNum) || 1);
    const tip = $("tile-tip");
    if (!tip) return;
    setTileTipIndex(f);
    const journey = getJourney();
    const highestFloor = journey.highestFloor || 1;
    const spec = getFloorSpec ? getFloorSpec(f) : { floor: f, kind: "森林关", skyName: "春日樱云", isBoss: f % 5 === 0 };
    const tickets = Math.max(0, journey.teleportTickets || 0);
    const bodyDesc = t(C.TILE_DESCRIPTIONS[spec.kind] || "");
    const isCombat = ctx.isCombatFloor ? ctx.isCombatFloor(spec) : !!(spec.isBoss || spec.kind === "敌机巡逻" || spec.kind === "精英护航");
    const isClearedOnce = !isCombat && !!(ctx.isFloorCleared ? ctx.isFloorCleared(f) : false);

    const isLocked = f > highestFloor;
    if (isLocked) {
      tip.innerHTML = '<button class="tile-tip-close" aria-label="' + t("关闭说明") + '">×</button>' +
        '<b>🔒 ' + t("第 {floor} 层 · 迷雾封锁", { floor: f }) + '</b>' +
        '<small style="display:block;margin-top:2px;color:#475569">☁️ ' + t(spec.skyName) + '</small>' +
        '<p>' + t("请先攻克前置楼层（当前最高第 {cur} 层），拨开云雾解锁此区域！", { cur: highestFloor }) + '</p>';
      tip.hidden = false;
      tip.querySelector(".tile-tip-close").onclick = () => { tip.hidden = true; setTileTipIndex(null); };
      return;
    }

    const actionBtns = [];
    if (isClearedOnce) {
      if (spec.kind === "森林关" || spec.kind === "探险格") {
        actionBtns.push(
          '<div class="tile-cleared-note">✅ <b>' + t("本关已通过") + '</b><small>' + t("如需继续采集材料，可前往星际基地「野外探险」出发。") + '</small></div>' +
          '<button type="button" class="primary-button" id="tip-go-base-explore">🧭 ' + t("前往基地探险") + '</button>'
        );
      } else if (spec.kind === "炮台岛") {
        actionBtns.push('<span class="tile-cleared-badge">✅ ' + t("本关已通过 · 主炮已完成轰炸支援") + '</span>');
      } else {
        actionBtns.push('<span class="tile-cleared-badge">✅ ' + t("本关已通过 · 奖励已领取") + '</span>');
      }
    } else if (f === highestFloor) {
      const flSp = (spec.combatMode === "skirmish" || spec.combatMode === "elite") ? C.getFloorEnemySpecies?.(spec.planetId, f) : null;
      actionBtns.push(
        '<button type="button" class="primary-button" id="tip-climb-floor">' +
          (spec.isBoss ? '⚔️ ' + t("挑战第 {floor} 层首领", { floor: f })
            : flSp ? '🚀 ' + t("攀登第 {floor} 层 · {icon}{label} · ⚡1", { floor: f, icon: flSp.elemIcon, label: t(spec.combatMode === "elite" ? "精英" : "巡逻") })
            : '🚀 ' + t("攀登第 {floor} 层 · ⚡1", { floor: f })) +
        '</button>'
      );
    } else if (isCombat) {
      actionBtns.push('<button type="button" class="item-choice" id="tip-climb-floor">⚔️ ' + t("重战第 {floor} 层 · ⚡1", { floor: f }) + '</button>');
    }
    if (!isClearedOnce && tickets > 0 && f <= highestFloor) {
      actionBtns.push(
        '<button type="button" class="item-choice" id="tip-teleport-floor">🌀 ' +
          t(isCombat ? "传送翼双倍直达第 {floor} 层" : "传送翼直达第 {floor} 层", { floor: f }) +
        '</button>'
      );
    }

    const bossTierObj = spec.bossTier && C.BOSS_TIERS?.[spec.bossTier] ? C.BOSS_TIERS[spec.bossTier] : null;
    const bossTag = spec.isBoss && bossTierObj
      ? ' <span class="boss-tier-pill is-' + bossTierObj.id + '">' + bossTierObj.icon + ' ' + t(bossTierObj.label) + '</span>'
      : '';
    const flSp = (spec.combatMode === "skirmish" || spec.combatMode === "elite") ? C.getFloorEnemySpecies?.(spec.planetId, f) : null;
    const spBadge = flSp ? ' · ' + flSp.elemIcon + t(flSp.elemName) + ' (⭐' + t("弱点：{weak}", { weak: t(C.ELEMENT_META?.[flSp.weak]?.name || "生物能") }) + ')' : '';

    tip.innerHTML = '<button class="tile-tip-close" aria-label="' + t("关闭说明") + '">×</button>' +
      '<b>' + spec.icon + ' ' + t("第 {floor} 层 · {kind}", { floor: f, kind: t(spec.kind) }) + '</b>' + bossTag +
      '<small style="display:block;margin-top:2px;color:#475569">☁️ ' + t(spec.skyName) + ' · ' + t("区域：{zone}", { zone: t(spec.zone || "森林") }) + spBadge + '</small>' +
      '<p>' + bodyDesc + '</p>' +
      '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">' + actionBtns.join("") + '</div>' +
      (getPreviewMode() ? '<button class="item-choice" data-preview-tile="' + (f - 1) + '">' + t("进入此格试玩") + '</button>' : "");
    tip.hidden = false;
    tip.querySelector(".tile-tip-close").onclick = () => { tip.hidden = true; setTileTipIndex(null); };
    $("tip-go-base-explore")?.addEventListener("click", () => {
      sfx("click");
      tip.hidden = true;
      setTileTipIndex(null);
      openBaseHub3D?.("explore");
    });
    $("tip-climb-floor")?.addEventListener("click", () => {
      sfx("click");
      tip.hidden = true;
      setTileTipIndex(null);
      climbFloor(f, { useTeleport: false });
    });
    $("tip-teleport-floor")?.addEventListener("click", () => {
      sfx("click");
      tip.hidden = true;
      setTileTipIndex(null);
      climbFloor(f, { useTeleport: true });
    });
    const enter = tip.querySelector("[data-preview-tile]");
    if (enter) enter.onclick = () => { tip.hidden = true; setTileTipIndex(null); enterPreviewTile(f - 1); };
  }

  function showPlanetConqueredModal(ctx, planet) {
    const { $, t, sfx, switchPlanet, openBaseHub3D, closeEventOverlay } = ctx;
    if (!planet) return;
    const nextId = (planet.id || 1) + 1;
    const nextP = ctx.C?.getPlanetSpec?.(nextId) || { id: nextId, name: "碧蓝潮汐星", emoji: "🌊", floors: 20 };
    const card = $("event-card");
    card.hidden = false;
    card.dataset.kind = "星球解放";
    card.classList.remove("is-fullscreen-3d", "is-workshop-3d");
    document.querySelectorAll(".replay-levels,.challenge-skip,.tile-upgrade-bar").forEach((el) => el.remove());

    const pName = planet.nameParams ? t(planet.name, planet.nameParams) : t(planet.name);
    const nextName = nextP.nameParams ? t(nextP.name, nextP.nameParams) : t(nextP.name);
    const renderModal = () => {
      $("event-type").textContent = t("星际拓荒里程碑");
      $("event-title").textContent = "🏆 " + t("成功解放「{planet}」！", { planet: pName });
      $("event-description").textContent = t("该星球已正式点亮并收入「星球帝国图鉴」，激活永久星系加成！");
      $("event-content").innerHTML =
        '<div class="goal-card planet-victory-card">' +
          '<div class="planet-orb-badge" style="background:' + (planet.color || "#38bdf8") + '">' + planet.emoji + '</div>' +
          '<div>' +
            '<b>' + pName + ' · ' + t("共 {n} 关全部攻克", { n: planet.floors }) + '</b>' +
            '<p>✨ ' + t("激活全星系加成：{bonus}", { bonus: t(planet.bonusDesc || "") }) + '</p>' +
            '<small>' + t("新航线解锁：{emoji} {nextName}（共 {floors} 关）", { emoji: nextP.emoji, nextName, floors: nextP.floors }) + '</small>' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px">' +
          '<button type="button" id="pv-next-planet" class="primary-button">🚀 ' + t("确定 · 前往「{name}」", { name: nextName }) + '</button>' +
          '<button type="button" id="pv-open-codex" class="item-choice">🌌 ' + t("去基地看星球图鉴") + '</button>' +
        '</div>';
      $("finish-event").hidden = false;
      $("finish-event").disabled = false;
      $("finish-event").textContent = t("留在当前星球");
      $("pv-next-planet").onclick = () => {
        sfx("victory");
        closeEventOverlay();
        switchPlanet(nextId);
      };
      $("pv-open-codex").onclick = () => {
        sfx("click");
        openBaseHub3D?.("codex");
      };
    };
    ctx.setActiveEventRefresh?.(renderModal);
    renderModal();
  }

  function openHiddenPavilion(ctx) {
    const {
      $, t, sfx, J, addStars, getJourney, getActivePlanet, getPlanetState, getResName,
      renderInventory, board, tickJourney, saveGame, closeEventOverlay
    } = ctx;
    const journey = getJourney();
    const p = getActivePlanet ? getActivePlanet() : { id: 1, name: "漂流樱云母星", floors: 15 };
    const st = getPlanetState ? getPlanetState(p.id) : journey;
    const card = $("event-card");
    card.hidden = false;
    card.dataset.kind = "秘境金亭";
    card.classList.remove("is-fullscreen-3d", "is-workshop-3d");
    document.querySelectorAll(".replay-levels,.challenge-skip,.tile-upgrade-bar").forEach((el) => el.remove());

    const renderModal = () => {
      const floorMax = p.floors || 15;
      const m1 = !!(journey.conqueredPlanets?.[p.id] || (st.highestFloor || 1) >= floorMax);
      const m2 = (journey.homeLevel || 0) >= 2;
      const baseUps = ctx.getTotalBaseUpgrades ? ctx.getTotalBaseUpgrades() : 0;
      const m3 = baseUps >= 3;
      const unlocked = m1 && m2 && m3;
      const todayKey = new Date().toISOString().slice(0, 10);
      journey.pavilionClaims = journey.pavilionClaims || {};
      const claimed = journey.pavilionClaims[p.id] === todayKey;

      $("event-type").textContent = t("隐藏星球奇观 · 秘境金亭");
      $("event-title").textContent = unlocked ? "🏯 " + t("云顶樱花金凉亭（已觉醒）") : "🌫️ " + t("沉睡的云顶樱花金凉亭");
      $("event-description").textContent = unlocked
        ? t("整座浮空山已重焕全部色彩！每天可在此领取秘境贡礼。")
        : t("达成以下全部 3 项星球复苏条件即可唤醒隐藏金凉亭，解锁每日秘境贡礼：");
      $("event-content").innerHTML =
        '<div class="home-ladder">' +
          `<div class="home-tier ${m1 ? "is-done" : "is-next"}"><span>${m1 ? "✅" : "⏳"} ${t("推进至第 {n} 层唤醒全山生机", { n: floorMax })}</span><span class="home-tier-badge">${Math.min(floorMax, st.highestFloor || 1)}/${floorMax}</span></div>` +
          `<div class="home-tier ${m2 ? "is-done" : "is-next"}"><span>${m2 ? "✅" : "⏳"} ${t("星际基地建造至 Lv.2 及以上")}</span><span class="home-tier-badge">Lv.${journey.homeLevel || 0}/2</span></div>` +
          `<div class="home-tier ${m3 ? "is-done" : "is-next"}"><span>${m3 ? "✅" : "⏳"} ${t("在基地累计升级设施或探险等级 3 次")}</span><span class="home-tier-badge">${Math.min(3, baseUps)}/3</span></div>` +
        '</div>' +
        '<div class="goal-card" style="margin-top:10px">' +
          `<b>🎁 ${t("每日秘境贡礼")}</b>` +
          `<p>+8 ★ · +6 ⚡ · +1 ${t(getResName("warpCoil"))}</p>` +
          (unlocked
            ? `<button type="button" id="claim-pavilion-btn" class="primary-button" ${claimed ? "disabled" : ""}>${claimed ? "✅ " + t("今日已领取秘境贡礼") : "✨ " + t("领取今日秘境贡礼")}</button>`
            : `<small>🔒 ${t("唤醒全部 3 项复苏条件后即可在此领取")}</small>`) +
        '</div>';
      $("finish-event").hidden = false;
      $("finish-event").disabled = false;
      $("finish-event").textContent = t("返回山岛");
      const claimBtn = $("claim-pavilion-btn");
      if (claimBtn && !claimed) {
        claimBtn.onclick = () => {
          journey.pavilionClaims[p.id] = todayKey;
          addStars(8);
          journey.energy = J.addEnergy(journey.energy, 6);
          journey.shipParts = journey.shipParts || { plasmaCore: 0, titaniumPlate: 0, warpCoil: 0, alloyBeam: 0 };
          journey.shipParts.warpCoil = (journey.shipParts.warpCoil || 0) + 1;
          sfx("victory");
          window.ISLAND_MAP?.playEffect?.("upgrade-glow");
          window.ISLAND_MAP?.playFloorBurst?.(7, "+8★ +6⚡", "#fde047");
          renderInventory();
          board();
          tickJourney();
          saveGame();
          renderModal();
        };
      }
    };
    ctx.setActiveEventRefresh?.(renderModal);
    renderModal();
  }

  window.HUD_PANELS = Object.freeze({
    energyPanel,
    getFeatureLocks,
    renderGuide,
    renderCodex,
    renderInventory,
    renderGoal,
    renderThreatBar,
    renderRemotePicker,
    renderTacticalCards,
    playTacticalCard,
    locateResource,
    showIslandCrash,
    renderTileUpgradeBar,
    renderTileTip,
    showPlanetConqueredModal,
    openHiddenPavilion
  });
})();
