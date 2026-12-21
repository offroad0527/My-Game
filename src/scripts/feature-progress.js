(() => {
  const FEATURES = {
    base: { name: "基地与制造工坊", rule: "到达第 3 关开放", tip: "打开制造工坊，把材料做成船体、引擎或武器；也可以尝试奇妙混搭。", target: '[data-base-tab="forge"]', tab: null },
    explore: { name: "野外探险", rule: "击败第 5 关首领后开放", tip: "选择森林、海岸或遗迹收集不同材料。出发前查看体力消耗与撤离条件。", target: '[data-base-explore]', tab: "explore" },
    greenhouse: { name: "温室舱", rule: "击败第 5 关首领后开放", tip: "种下森林带回的树苗，收获果实补充体力或为下一场战斗提供增益。", target: '.base3d-drawer', tab: "greenhouse" },
    cards: { name: "策略卡", rule: "击败第 5 关首领后开放", tip: "策略卡提供护盾、过载等帮助，传送翼可直达已解锁楼层。使用前查看效果与数量。", target: '#tactical-cards', tab: null },
    arcade: { name: "幸运骰子角", rule: "到达第 8 关开放", tip: "在这里体验幸运骰玩法。先查看玩法和奖励，再决定是否投入星币。", target: '#event-content', tab: "arcade" },
    plaza: { name: "装扮广场", rule: "到达第 10 关开放", tip: "打造家具并摆进庭院，拖动调整位置，也可以旋转或收回。繁荣度还能强化家园。", target: '#d3-shelf', tab: "plaza" },
    codex: { name: "星球图鉴", rule: "到达第 10 关开放", tip: "查看星球探索与收藏进度，选择下一个目标，按自己的节奏继续冒险。", target: '.base3d-drawer', tab: "codex" }
  };
  let context = null;
  let storageKey = null;
  let progress = {};
  let panel = null;
  let panelState = null;
  let pendingEntry = null;
  let mapSuppressed = false;
  let wasOnMap = true;
  const tr = (...args) => context.t(...args);

  function getLocks(journey, previewMode = false) {
    const highest = Math.max(1, journey?.planetProgress?.[1]?.highestFloor || journey?.highestFloor || 1);
    const all = !!previewMode || Object.keys(journey?.conqueredPlanets || {}).length > 0;
    const bossCleared = all || (journey?.planetProgress?.[1]?.clearedBossFloors || []).includes(5) || (journey?.threat?.wins || 0) >= 1;
    return { base: all || highest >= 3, cards: bossCleared, greenhouse: bossCleared, explore: bossCleared, arcade: all || highest >= 8, plaza: all || highest >= 10, codex: all || highest >= 10 };
  }

  function requireFeature(ctx, feature) {
    if (getLocks(ctx.getJourney(), ctx.getPreviewMode?.())[feature]) return true;
    ctx.sfx?.("click");
    ctx.setBoardMessage?.("🔒 {feature}：{rule}", { feature: ctx.t(FEATURES[feature].name), rule: ctx.t(FEATURES[feature].rule) });
    return false;
  }

  function persist() {
    try { localStorage.setItem(storageKey, JSON.stringify(progress)); } catch {}
  }

  function closePanel() {
    panel?.remove(); panel = null; panelState = null;
    document.querySelectorAll('.feature-guide-focus').forEach(element => element.classList.remove('feature-guide-focus'));
  }

  function decorate(root = document) {
    root.querySelectorAll('[data-base-tab], [data-fac]').forEach(element => {
      const feature = element.dataset.baseTab || element.dataset.fac;
      const isNew = FEATURES[feature] && getLocks(context.getJourney())[feature] && !progress[feature]?.introduced;
      element.classList.toggle('feature-is-new', !!isNew);
    });
  }

  function showPanel(feature, mode) {
    closePanel();
    panelState = { feature, mode };
    panel = document.createElement('section');
    panel.className = 'feature-progress-card';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', tr(mode === 'notice' ? "新功能已解锁" : mode === 'complete' ? "自由探索已开启" : "首次使用指南"));
    const title = document.createElement('b');
    const copy = document.createElement('p');
    const actions = document.createElement('div');
    const primary = document.createElement('button');
    const later = document.createElement('button');
    primary.type = later.type = 'button';
    primary.className = 'primary-button'; later.className = 'item-choice';
    title.textContent = mode === 'complete' ? tr("自由探索已开启") : tr(mode === 'notice' ? "新功能已解锁" : "首次使用指南") + ' · ' + tr(FEATURES[feature].name);
    copy.textContent = mode === 'complete' ? tr("基地的全部基础功能已开放！现在你可以自由探索、混搭装备，按自己的节奏挑战新的星球。") : tr(FEATURES[feature].tip);
    primary.textContent = tr(mode === 'notice' ? "去看看" : "知道了");
    later.textContent = tr("稍后");
    primary.onclick = () => {
      if (mode === 'complete') { progress.complete = true; persist(); closePanel(); return; }
      progress[feature] = { ...progress[feature], announced: true, ...(mode === 'guide' ? { introduced: true } : {}) };
      persist(); closePanel(); mapSuppressed = true;
      if (mode === 'notice') {
        if (feature === 'cards') enter(feature);
        else if (feature === 'arcade') context.openHomeDiceArcade();
        else if (feature === 'plaza') context.openHomeDecor3D(true);
        else context.openBaseHub3D(FEATURES[feature].tab);
      } else decorate();
    };
    later.onclick = () => {
      if (mode === 'notice') { progress[feature] = { ...progress[feature], announced: true }; persist(); }
      pendingEntry = null; mapSuppressed = true; closePanel();
    };
    actions.append(primary);
    if (mode !== 'complete') actions.append(later);
    panel.append(title, copy, actions); document.body.appendChild(panel);
  }

  function enter(feature) {
    if (!context || context.getPreviewMode?.() || !FEATURES[feature] || !getLocks(context.getJourney())[feature]) return;
    if (panelState?.feature === feature && panelState.mode === 'guide') return;
    if (panelState?.mode === 'guide') closePanel();
    pendingEntry = feature;
  }

  function tick() {
    if (!context || context.getPreviewMode?.() || document.hidden || window.SDK_MANAGER?.isPaused?.() || context.getIsMoving?.()) return;
    const onMap = document.querySelector('#event-card')?.hidden !== false;
    if (!onMap && wasOnMap) { mapSuppressed = false; if (panelState?.mode !== 'guide') closePanel(); }
    if (onMap && !wasOnMap) { pendingEntry = null; closePanel(); }
    wasOnMap = onMap;
    decorate();
    if (document.querySelector('#welcome-gift-modal, #reset-confirm-modal, dialog[open]') || window.TUTORIAL_SPOTLIGHT?.isActive?.()) return;
    if (onMap) window.PLAY_EXPERIENCE?.mapHint();
    if (panel) {
      if (panelState.mode === 'guide') document.querySelector(FEATURES[panelState.feature].target)?.classList.add('feature-guide-focus');
      return;
    }
    if (pendingEntry) {
      const feature = pendingEntry; pendingEntry = null;
      if (!progress[feature]?.introduced) { showPanel(feature, 'guide'); return; }
    }
    if (!onMap || mapSuppressed) return;
    const locks = getLocks(context.getJourney());
    const feature = Object.keys(FEATURES).find(key => locks[key] && !progress[key]?.announced && !progress[key]?.introduced);
    if (feature) showPanel(feature, 'notice');
    else if (!progress.complete && Object.keys(FEATURES).every(key => locks[key] && (progress[key]?.announced || progress[key]?.introduced))) showPanel(null, 'complete');
  }

  function bind(ctx, key) {
    context = ctx; storageKey = key;
    try { const saved = JSON.parse(localStorage.getItem(key) || '{}'); progress = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}; } catch { progress = {}; }
    window.onLanguageChange?.(() => { if (panelState) showPanel(panelState.feature, panelState.mode); });
  }

  function reset() { closePanel(); try { localStorage.removeItem(storageKey); } catch {} }
  function leave() { pendingEntry = null; closePanel(); }
  window.FEATURE_PROGRESS = Object.freeze({ getLocks, require: requireFeature, enter, leave, tick, bind, reset });
})();
