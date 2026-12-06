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

  function renderGuide(ctx) {
    const { $, t, getGuideState, getBattleCount } = ctx;
    const el = $("guide-progress");
    if (!el) return;
    const gs = getGuideState();
    const steps = [
      { done: gs.regions.size >= 3, title: "探索森林、海岸和遗迹", detail: "落到森林关体验四季，冬季可得木料；海岸和遗迹可用右侧🌿采集。" },
      { done: gs.craftedTool, title: "在工坊制作工具", detail: "放大镜用于找不同；维修包用于故障格。材料够时再制作。" },
      { done: gs.usedTool, title: "遇到合适关卡时试用工具", detail: "使用是可选的；也可以把工具留到之后。" },
      { done: getBattleCount() > 0, title: "配置飞船并迎战", detail: "船体、引擎、武器影响战斗；可以直接出击，也可先收集材料改装。" }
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
    const title = { works: "作品配方", parts: "零件收藏", modules: "飞船模块", badges: "彩蛋勋章" };
    const counts = {
      works: discoveries.size + "/" + recipeCatalog.length,
      parts: partCount + "/" + parts.length,
      modules: shipUnlocked.size + "/" + shipModules.length,
      badges: journey.mashupBadges.length + "/" + mashupEggs.length
    };
    if (count) count.textContent = Object.values(counts).join(" · ");
    tabs.innerHTML = Object.keys(title).map((k) => '<button class="codex-tab ' + (codexTab === k ? "is-active" : "") + '" data-codex-tab="' + k + '">' + t(title[k]) + ' <small>' + counts[k] + '</small></button>').join("");
    tabs.querySelectorAll("[data-codex-tab]").forEach((btn) => btn.onclick = () => {
      sfx("click");
      setCodexTab(btn.dataset.codexTab);
      renderCodex(ctx);
    });
    if (codexTab === "works") {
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
        return '<article class="codex-item ' + (yes ? "is-found" : "") + '"><span class="codex-art">' + (yes ? e.emoji : "🔒") + '</span><div><b>' + t(yes ? e.badge : "神秘勋章") + '</b><small>' + (yes ? t(e.name) + " · " + t(e.desc) : t("工坊混搭隐藏配方解锁")) + '</small></div><em>' + t(yes ? "已解锁" : "未解锁") + '</em></article>';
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
    const { $, t, C, getJourney, getMaterials, getTools, getBag, saveGame, syncHomeRipeBadge } = ctx;
    const journey = getJourney();
    const materials = getMaterials();
    const tools = getTools();
    const bag = getBag();
    const shipPartsMeta = C.SHIP_PARTS_META;
    const el = $("inventory");
    if (el) {
      const shipChips = Object.entries(shipPartsMeta).map(([k, meta]) =>
        journey.shipParts[k] ? '<span class="material-chip">' + meta.emoji + " " + t(meta.name) + ' × ' + journey.shipParts[k] + '</span>' : ""
      ).join("");
      el.innerHTML = Object.entries(materials).map(([n, v]) => '<span class="material-chip">' + t(n) + ' × ' + v + '</span>').join("") +
        shipChips +
        '<div class="tool-inventory">🔍 ' + t("放大镜") + ' ×' + tools.magnifier + '　🧰 ' + t("维修包") + ' ×' + tools.repairKit + '</div>' +
        '<div class="inventory-parts">' + t("零件：") + (bag.map((p) => p.emoji + t(p.name)).join(t("、")) || t("尚未收集")) + '</div>';
    }
    saveGame();
    syncHomeRipeBadge();
    renderCodex(ctx);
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
      $, t, sfx, sdk, getJourney, getCurrentBoss, getCurrentChapter, getActiveTileCount,
      getPlayerCombatPower, getBossCombatPower, getIslandCurHp, getIslandMaxHp, getIsMoving, open
    } = ctx;
    const bar = $("threat-bar");
    if (!bar) return;
    const journey = getJourney();
    const th = journey.threat;
    const boss = getCurrentBoss();
    const ch = getCurrentChapter();
    const activeLen = getActiveTileCount();
    const totalTiles = ctx.getKinds().length;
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
    const sig = `${lang}|${th.wave}|${th.stepsLeft}|${th.maxSteps}|${th.alertActive ? 1 : 0}|${myPwr}|${bossPwr}|${curHp}|${maxHp}|${journey.homeLevel}|${activeLen}|${ripeCount}|${alienPartCount}`;
    if (sig === lastThreatRenderSig) return;
    lastThreatRenderSig = sig;
    const ratio = th.alertActive ? 1 : Math.max(0, Math.min(1, (th.maxSteps - th.stepsLeft) / Math.max(1, th.maxSteps)));
    const pct = Math.round(ratio * 100);
    const elemIcon = { bio: "🌱", thermal: "🔥", gravity: "🪨", magnetic: "🧲", cryo: "❄️" }[boss.type] || "🛸";
    const pwrCls = myPwr >= bossPwr ? "is-strong" : "is-warn";
    const hpCls = hpPct > 55 ? "is-ok" : hpPct > 25 ? "is-mid" : "is-low";
    const chLabel = th.wave > 4
      ? t("无尽·第{wave}波", { wave: th.wave })
      : t("第{ch}章 {active}/{total}格", { ch: ch.id, active: activeLen, total: totalTiles });
    bar.classList.toggle("is-alert", !!th.alertActive);
    bar.innerHTML =
      '<div class="threat-top">' +
        '<div class="threat-info">' +
          '<div class="threat-head"><span class="chapter-pill">' + chLabel + '</span><span>' + elemIcon + '</span><b>' + t(boss.name) + '</b>' + (alienPartCount > 0 ? '<span class="alien-loot-pill" title="' + t("外星舰已缴获配件强化中，击退可夺回") + '">🛸+' + alienPartCount + '</span>' : '') + '<span class="threat-pwr ' + pwrCls + '">⚔️' + myPwr + '/' + bossPwr + '</span><span class="threat-steps">' + (th.alertActive ? t("🚨 围攻!") : t("剩{steps}步", { steps: th.stepsLeft })) + '</span></div>' +
          '<div class="threat-meter"><span style="width:' + pct + '%"></span></div>' +
        '</div>' +
        '<button type="button" id="threat-fight-btn" class="threat-fight-btn">⚔️ ' + t(th.alertActive ? "迎战" : "出击") + '</button>' +
      '</div>' +
      '<button type="button" id="island-hp-row" class="island-hp-row" title="' + t("点击前往家园修补或升级浮岛") + '">' +
        '<span class="island-hp-label">🏝️ Lv.' + (journey.homeLevel || 0) + ' ' + curHp + '/' + maxHp + '</span>' +
        '<span class="island-hp-track"><span class="island-hp-fill ' + hpCls + '" style="width:' + hpPct + '%"></span></span>' +
        (ripeCount > 0 ? '<span class="island-ripe-pill">🍎 ' + ripeCount + '</span>' : '<span class="island-hp-fix">🔧</span>') +
      '</button>';
    $("threat-fight-btn").onclick = () => {
      if (sdk?.isPaused?.() || getIsMoving() || !$("event-card").hidden) return;
      sfx("click");
      open("飞船工坊");
    };
    $("island-hp-row").onclick = () => {
      if (sdk?.isPaused?.() || getIsMoving() || !$("event-card").hidden) return;
      sfx("click");
      open("家园");
    };
  }

  function renderRemotePicker(ctx) {
    const { $, t, getJourney, getIsMoving, getRemotePickerOpen, setRemotePickerOpen, playTacticalMove } = ctx;
    const picker = $("remote-picker");
    if (!picker) return;
    const journey = getJourney();
    if (!getRemotePickerOpen() || getIsMoving() || !$("event-card").hidden || journey.restUntil > Date.now() || (journey.cards.remote || 0) <= 0) {
      setRemotePickerOpen(false);
      picker.hidden = true;
      picker.innerHTML = "";
      return;
    }
    picker.hidden = false;
    picker.innerHTML = '<span>🎲 ' + t("自选步数") + '</span>' +
      [1, 2, 3, 4, 5, 6].map((n) => '<button type="button" class="remote-die-btn" data-remote-step="' + n + '">' + n + '</button>').join("") +
      '<button type="button" class="remote-die-btn" id="close-remote-picker" aria-label="' + t("关闭") + '">×</button>';
    picker.querySelectorAll("[data-remote-step]").forEach((btn) => {
      btn.onclick = () => {
        const steps = Number(btn.dataset.remoteStep);
        setRemotePickerOpen(false);
        renderRemotePicker(ctx);
        playTacticalMove("remote", steps);
      };
    });
    $("close-remote-picker").onclick = () => { setRemotePickerOpen(false); renderRemotePicker(ctx); };
  }

  function renderTacticalCards(ctx) {
    const {
      $, t, sfx, sdk, C, getJourney, getUnlockStage, getIsMoving,
      getRemotePickerOpen, setRemotePickerOpen, playTacticalMove, playShieldCard
    } = ctx;
    const host = $("tactical-cards");
    if (!host) return;
    const journey = getJourney();
    const tacticalCards = C.TACTICAL_CARDS;
    const unlocked = getUnlockStage() >= 2;
    const blocked = sdk?.isPaused?.() || getIsMoving() || journey.restUntil > Date.now();
    const lang = window.I18N?.getLang?.() || "zh";
    const sig = `${lang}|${unlocked ? 1 : 0}|${blocked ? 1 : 0}|${journey.buffs.glitchGuard ? 1 : 0}|` + tacticalCards.map((c) => journey.cards?.[c.id] || 0).join(",");
    if (sig !== lastCardsRenderSig) {
      lastCardsRenderSig = sig;
      if (!unlocked) {
        host.innerHTML = '<span class="tactical-unlock-hint">🔒 ' + t("击退第 1 波后解锁「策略控步手牌」") + '</span>';
        setRemotePickerOpen(false);
        renderRemotePicker(ctx);
        return;
      }
      host.innerHTML = tacticalCards.map((card) => {
        const count = journey.cards?.[card.id] || 0;
        const isShieldActive = card.id === "shield" && journey.buffs.glitchGuard;
        const label = isShieldActive ? t("护盾已开启") : t(card.name);
        const dis = blocked || count <= 0 || (card.id === "shield" && journey.buffs.glitchGuard);
        return '<button type="button" class="tactical-card-btn ' + (isShieldActive ? "is-active" : "") + '" data-tactical="' + card.id + '" title="' + t(card.desc) + '" ' + (dis ? "disabled" : "") + '>' +
          '<span>' + card.icon + '</span><span>' + label + '</span><em>×' + count + '</em>' +
        '</button>';
      }).join("");
      host.querySelectorAll("[data-tactical]").forEach((btn) => {
        btn.onclick = () => {
          if (sdk?.isPaused?.() || getIsMoving() || !$("event-card").hidden || journey.restUntil > Date.now()) return;
          const cid = btn.dataset.tactical;
          if ((journey.cards?.[cid] || 0) <= 0) return;
          if (cid === "step1") playTacticalMove("step1", 1);
          else if (cid === "dash3") playTacticalMove("dash3", 3);
          else if (cid === "remote") { sfx("click"); setRemotePickerOpen(!getRemotePickerOpen()); renderRemotePicker(ctx); }
          else if (cid === "shield") playShieldCard();
        };
      });
    }
    renderRemotePicker(ctx);
  }

  function showIslandCrash(ctx) {
    const {
      $, t, sfx, sdk, getJourney, getMaterials, getStars, addStars, getActiveTileCount,
      getTileLevel, getWaveMaxSteps, getResName, grantAlienVictoryPart,
      renderInventory, board, tickJourney, saveGame, setActiveEventRefresh
    } = ctx;
    const journey = getJourney();
    const materials = getMaterials();
    const stars = getStars();
    const activeLen = getActiveTileCount();
    const upgradedTiles = [];
    for (let i = 0; i < activeLen; i++) {
      if (getTileLevel(i) > 1) upgradedTiles.push(i);
    }
    const targetTile = upgradedTiles.length ? upgradedTiles[Math.floor(Math.random() * upgradedTiles.length)] : -1;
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
        if (targetTile >= 0) journey.tileLevels[targetTile] = Math.max(1, getTileLevel(targetTile) - 1);
        Object.entries(lostMats).forEach(([k, v]) => {
          materials[k] = Math.max(0, materials[k] - v);
        });
        if (lostStars > 0) addStars(-lostStars);
        const alienGain = grantAlienVictoryPart();
        journey.islandIntegrity = 55;
        journey.threat.stepsLeft = getWaveMaxSteps(journey.threat.wave || 1);
        const lossDetails = [];
        if (oldHomeLv > 0) lossDetails.push(t("家园降级 Lv.{from}→Lv.{to}", { from: oldHomeLv, to: journey.homeLevel }));
        if (targetTile >= 0) lossDetails.push(t("第 {tile} 格降级", { tile: targetTile + 1 }));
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
          targetTile >= 0 ? "<li>⬇️ " + t("随机地块降级：第 {tile} 格降至 Lv.{to}", { tile: targetTile + 1, to: getTileLevel(targetTile) - 1 }) + "</li>" : "",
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
    const {
      $, t, sfx, sdk, getPos, getJourney, getActiveTileCount, getTileLevel,
      getTileNextUpgrade, formatTileUpgradeCost, canAffordTileUpgrade, upgradeTileAt, addStars, saveGame
    } = ctx;
    const card = $("event-card");
    const pos = getPos();
    if (!card || card.hidden) return;
    const k = card.dataset.kind;
    if (!k || k === "回退格" || k === "飞船工坊" || k === "家园" || k === "家园装扮" || k === "悠闲格" || k === "急救" || pos >= getActiveTileCount()) return;
    card.querySelectorAll(".tile-upgrade-bar").forEach((el) => el.remove());

    const journey = getJourney();
    const bar = document.createElement("div");
    bar.className = "tile-upgrade-bar";
    let doubled = false;
    let upgradedThisVisit = false;

    const rebuild = () => {
      const curLv = getTileLevel(pos);
      const tileBonusStars = curLv >= 3 ? 2 : curLv === 2 ? 1 : 0;
      const u = getTileNextUpgrade(pos);
      const homeLocked = u && (journey.homeLevel || 0) < (u.reqHomeLevel || 0);
      const canUp = u && !upgradedThisVisit && canAffordTileUpgrade(u);
      const upCostText = u ? formatTileUpgradeCost(u) : "";
      let actionMarkup = '<span class="perk-chip">👑 ' + t("黄金地标已满级 (过路+2★)") + '</span>';
      if (upgradedThisVisit) {
        actionMarkup = '<span class="perk-chip">✅ ' + t("本次踩格已升级（下圈再访可继续）") + '</span>';
      } else if (u && homeLocked) {
        actionMarkup = '<button type="button" class="item-choice" disabled>🔒 ' + t("需家园 Lv.{req} 解锁升至 Lv.{lv}（{cost}）", { req: u.reqHomeLevel, lv: u.targetLv, cost: upCostText }) + '</button>';
      } else if (u) {
        actionMarkup = '<button type="button" id="event-upgrade-tile" class="item-choice" ' + (canUp ? '' : 'disabled') + '>⬆️ ' + t("升级至 Lv.{lv}（{cost} · 过路收+{rent}★）", { lv: u.targetLv, cost: upCostText, rent: u.rent }) + '</button>';
      }
      bar.innerHTML =
        '<span>🏗️ <b>' + t("第 {tile} 格 · Lv.{lv}/3", { tile: pos + 1, lv: curLv }) + '</b>' + (tileBonusStars ? ' · +' + tileBonusStars + '★' : '') + '</span>' +
        actionMarkup +
        (earnedStars > 0 && !doubled
          ? '<button type="button" id="event-double-stars" class="item-choice">🎬 ' + t("看广告本关 +{n}★ 翻倍", { n: earnedStars }) + '</button>'
          : '');

      bar.querySelector("#event-upgrade-tile")?.addEventListener("click", () => {
        if (upgradedThisVisit) return;
        if (upgradeTileAt(pos)) {
          upgradedThisVisit = true;
          rebuild();
        }
      });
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
    if (card.classList.contains("is-fullscreen-3d") && sheet) {
      sheet.appendChild(bar);
    } else {
      card.insertBefore(bar, $("finish-event"));
    }
  }

  function renderTileTip(ctx, index) {
    const {
      $, t, C, getKinds, getPos, getJourney, getActiveTileCount, getTileLevel,
      getTileNextUpgrade, formatTileUpgradeCost, canAffordTileUpgrade, upgradeTileAt,
      setTileTipIndex, getPreviewMode, enterPreviewTile
    } = ctx;
    const kinds = getKinds();
    const kind = kinds[index];
    const tip = $("tile-tip");
    if (!kind || !tip) return;
    setTileTipIndex(index);
    const journey = getJourney();
    const pos = getPos();
    const isLocked = index >= getActiveTileCount();
    const reqCh = index < 12 ? 2 : index < 14 ? 3 : 4;
    const tLv = getTileLevel(index);
    const up = !isLocked && kind !== "回退格" ? getTileNextUpgrade(index) : null;
    const upCostText = up ? formatTileUpgradeCost(up) : "";
    const homeLocked = up && (journey.homeLevel || 0) < (up.reqHomeLevel || 0);
    const canUp = up && index === pos && canAffordTileUpgrade(up);
    const bodyDesc = isLocked
      ? t("🔒 未解锁区域：击退波次推进至第 {ch} 章后开放此格！", { ch: reqCh })
      : t(C.TILE_DESCRIPTIONS[kind]);
    let tipUpHtml = "";
    if (up) {
      if (homeLocked) {
        tipUpHtml = '<button class="item-choice" disabled>🔒 ' + t("需家园 Lv.{req} 解锁升至 Lv.{lv}", { req: up.reqHomeLevel, lv: up.targetLv }) + '</button>';
      } else if (index !== pos) {
        tipUpHtml = '<small style="display:block;margin-top:4px;color:#8a6b2e">' + t("踩中此格可升级至 Lv.{lv}（{cost}）", { lv: up.targetLv, cost: upCostText }) + '</small>';
      } else {
        tipUpHtml = '<button class="item-choice" data-tip-upgrade="' + index + '" ' + (canUp ? '' : 'disabled') + '>⬆️ ' + t("升级至 Lv.{lv}（{cost} · 过路+{rent}★）", { lv: up.targetLv, cost: upCostText, rent: up.rent }) + '</button>';
      }
    }
    tip.innerHTML = '<button class="tile-tip-close" aria-label="' + t("关闭说明") + '">×</button>' +
      '<b>' + t("第 {tile} 格 · {kind}", { tile: index + 1, kind: t(kind) }) + (!isLocked ? ' · Lv.' + tLv + '/3' : '') + '</b>' +
      '<p>' + bodyDesc + '</p>' +
      tipUpHtml +
      (getPreviewMode() ? '<button class="item-choice" data-preview-tile="' + index + '">' + t("进入此格试玩") + '</button>' : "");
    tip.hidden = false;
    tip.querySelector(".tile-tip-close").onclick = () => { tip.hidden = true; setTileTipIndex(null); };
    const upBtn = tip.querySelector("[data-tip-upgrade]");
    if (upBtn) upBtn.onclick = () => {
      if (upgradeTileAt(index)) {
        renderTileTip(ctx, index);
        window.ISLAND_MAP?.playEffect?.("upgrade-glow");
      }
    };
    const enter = tip.querySelector("[data-preview-tile]");
    if (enter) enter.onclick = () => { tip.hidden = true; setTileTipIndex(null); enterPreviewTile(index); };
  }

  window.HUD_PANELS = Object.freeze({
    energyPanel,
    renderGuide,
    renderCodex,
    renderInventory,
    renderGoal,
    renderThreatBar,
    renderRemotePicker,
    renderTacticalCards,
    showIslandCrash,
    renderTileUpgradeBar,
    renderTileTip
  });
})();
