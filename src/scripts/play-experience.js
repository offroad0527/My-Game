(() => {
  let context, storageKey;
  let data = { encounters: {}, lessons: {}, supplies: {} };
  const t = (...args) => context.t(...args);
  const save = () => { try { localStorage.setItem(storageKey, JSON.stringify(data)); } catch {} };
  const encounterKey = enemy => `${enemy.planetId || 1}:${enemy.bossFloor || 1}`;
  const record = enemy => data.encounters[encounterKey(enemy)] || {};
  const LESSONS = {
    homing: { title: "追踪攻击", text: "追踪弹会短暂跟随你转弯。先横向引开，再改变方向；红色锁定线表示你正在被追踪。" },
    shield: { title: "敌方能量屏障", text: "正面屏障会挡住直线子弹。绕到侧面攻击，或持续射击先打破屏障；追踪与弹跳武器也能绕过它。" },
    snare: { title: "禁锢与挣脱", text: "你被禁锢了，移动速度下降。点击挣脱按钮解除，也可以使用已就绪的大招或备用专用护盾。" },
    captured: { title: "敌人挂载了你的武器", text: "这是上次被缴获的装备。击败此首领即可夺回；再次失败不会继续缴获，也不会继续强化敌人。" }
  };

  function modal(title, copy, actions, visual = "") {
    document.getElementById('experience-modal')?.remove();
    const wrap = document.createElement('div'); wrap.id = 'experience-modal'; wrap.className = 'cg-modal-backdrop';
    const card = document.createElement('section'); card.className = 'cg-modal-card experience-reveal';
    card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true');
    const heading = document.createElement('h3'); heading.textContent = title;
    const content = document.createElement('p'); content.className = 'cg-modal-sub'; content.textContent = copy;
    card.append(heading);
    if (visual) { const art = document.createElement('div'); art.className = 'experience-reward-art'; art.innerHTML = visual; card.append(art); }
    card.append(content);
    const buttons = document.createElement('div'); buttons.className = 'experience-actions';
    actions.forEach(([label, action]) => { const button = document.createElement('button'); button.type = 'button'; button.className = 'item-choice'; button.textContent = t(label); button.onclick = () => { wrap.remove(); action?.(); }; buttons.append(button); });
    card.append(buttons); wrap.append(card); document.body.append(wrap); buttons.firstElementChild?.focus();
    wrap.addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); wrap.remove(); } });
  }

  function toast(message) {
    document.getElementById('experience-toast')?.remove();
    const element = document.createElement('div'); element.id = 'experience-toast'; element.className = 'experience-toast'; element.setAttribute('role', 'status'); element.textContent = message;
    document.body.append(element); setTimeout(() => element.remove(), 3200);
  }

  function defeat(ctx, enemy, canCapture = true) {
    const key = encounterKey(enemy), previous = record(enemy);
    const next = { ...previous, attempts: (previous.attempts || 0) + 1, penalized: true };
    const journey = ctx.getJourney();
    if (!previous.penalized && canCapture) {
      const weapon = ctx.getShipLoadout().武器;
      if (weapon && weapon !== 'weapon-basic') {
        next.captured = weapon;
        journey.threat.stolenWeapons = [...new Set([...(journey.threat.stolenWeapons || []), weapon])];
        journey.threat.recraftedWeapons = (journey.threat.recraftedWeapons || []).filter(id => id !== weapon);
        ctx.getShipLoadout().武器 = 'weapon-basic';
      }
      journey.islandIntegrity = Math.max(1, journey.islandIntegrity - 10);
    }
    data.encounters[key] = next; save();
    return next;
  }

  function victory(enemy) { data.encounters[encounterKey(enemy)] = { ...record(enemy), won: true }; save(); }

  function profile(enemy) {
    const entry = record(enemy);
    const stolen = context?.getJourney().threat?.stolenWeapons || [];
    const captured = !entry.won && stolen.includes(entry.captured) ? [entry.captured] : [];
    return { ...enemy, attack: enemy.attack * (captured.length ? 1.05 : 1), stolenWeapons: captured, alienParts: [] };
  }

  function supply(ctx) {
    const journey = ctx.getJourney();
    const key = `${journey.activePlanetId || 1}:${journey.highestFloor || 1}`;
    if ((data.supplies[key] || 0) >= 2) { toast(t("本关应急补给已领完，可用基础武器继续挑战。")); return; }
    data.supplies[key] = (data.supplies[key] || 0) + 1;
    const materials = ctx.getMaterials(); ['木料', '导线', '齿轮'].forEach(name => materials[name] += 2);
    ctx.addStars(2); save(); ctx.renderInventory(); ctx.saveGame();
    toast(t("应急补给：木料、导线、齿轮各 ×2，星币 +2；每关限领两次。"));
  }

  function assistance(ctx, enemy) {
    const entry = record(enemy);
    if ((entry.attempts || 0) < 3 || entry.aidUsed) return false;
    data.encounters[encounterKey(enemy)] = { ...entry, aidUsed: true };
    const journey = ctx.getJourney(); journey.shipDamaged = false;
    journey.buffs.challengeShield = (journey.buffs.challengeShield || 0) + 10;
    journey.energy = ctx.J.addEnergy(journey.energy, 1);
    save(); ctx.saveGame(); toast(t("重试援助已领取：修复战机、下战护盾 +10、体力 +1。")); return true;
  }

  function reveal(result, ctx, onWall, onHangar) {
    const permanent = result.isEasterEgg;
    if (permanent && !result.firstTime) { toast(t("彩蛋再次完成，额外奖励已收下！")); return; }
    const module = result.unlockedEquip;
    const name = permanent ? t(result.egg.name) : t("{adj}{item}", { adj: t(result.part.adj), item: t(result.item.name) });
    const slotName = module ? (module.slot === "武器" ? "主武器槽" : "外挂槽") : "";
    const text = permanent
      ? t(module ? "获得勋章「{badge}」！已永久收录至停机坪【{slot}】，点击「去停机坪装配」即可一键查看并换装。" : "获得勋章「{badge}」！配方已永久记录，奖励已领取，可在勋章墙查看收藏。", { badge: t(result.egg.badge), slot: t(slotName) })
      : t("临时副炮「{name}」已挂载，下场战斗自动助战一次。这不是永久装备，也不会占用主武器槽。", { name });
    const visual = module ? window.SHIP_VISUALS?.renderModuleIcon?.(module, 'lg') || module.emoji : result.item.emoji + result.part.emoji;
    const hangBtn = module ? ["去停机坪装配", () => onHangar?.(module)] : ["去停机坪查看", () => onHangar?.(null)];
    modal((permanent ? '🎉 ' + t("隐藏彩蛋首次解锁！") : '✨ ' + t("奇葩发明诞生！")) + ' · ' + name, text,
      [hangBtn, ["查看勋章墙", onWall], ["继续混搭", null]], visual);
  }

  function battleLessons({ container, canvas, state, enemy, onPause, onResume }) {
    let overlay = null;
    let nextLessonAt = 0;
    const seen = key => key === 'captured' ? record(enemy).intelSeen : data.lessons[key];
    const dispose = () => { overlay?.remove(); overlay = null; };
    function check() {
      if (overlay || state.elapsed < nextLessonAt) return;
      const shield = state.enemies.find(foe => foe.kind === 'shielder' && foe.wallHp > 0 && foe.y > 90);
      const missile = state.enemyBullets.find(bullet => bullet.homing) || state.enemyBoomerangs[0];
      let key, target;
      if (!seen('captured') && enemy.stolenWeapons?.length && state.boss) { key = 'captured'; target = state.boss; }
      else if (!seen('shield') && shield) { key = 'shield'; target = shield; }
      else if (!seen('homing') && missile) { key = 'homing'; target = missile; }
      else if (!seen('snare') && state.snare) { key = 'snare'; target = state.player; }
      if (!key) return;
      overlay = document.createElement('div'); overlay.className = 'combat-lesson';
      overlay.innerHTML = '<div class="combat-lesson-ring"></div><section role="dialog" aria-modal="true"><b></b><p></p><button type="button" class="primary-button"></button></section>';
      const rect = canvas.getBoundingClientRect();
      const ring = overlay.querySelector('.combat-lesson-ring'); ring.style.left = `${target.x / rect.width * 100}%`; ring.style.top = `${target.y / rect.height * 100}%`;
      overlay.querySelector('b').textContent = t(LESSONS[key].title);
      const names = key === 'captured' ? enemy.stolenWeapons.map(id => t(context.C.SHIP_MODULES.find(module => module.id === id)?.name || id)).join(', ') + ' · ' : '';
      overlay.querySelector('p').textContent = names + t(LESSONS[key].text);
      const button = overlay.querySelector('button'); button.textContent = t("明白了，继续战斗");
      const resume = () => { if (key === 'captured') data.encounters[encounterKey(enemy)] = { ...record(enemy), intelSeen: true }; else data.lessons[key] = true; save(); dispose(); nextLessonAt = state.elapsed + 4; state.player.invulnLeft = Math.max(state.player.invulnLeft || 0, 1.5); onResume(); };
      button.onclick = resume;
      overlay.addEventListener('keydown', event => { event.stopPropagation(); if (event.key === 'Escape') { event.preventDefault(); resume(); } });
      container.querySelector('.shooter-root').append(overlay); onPause(); button.focus();
    }
    return { check, dispose, get paused() { return !!overlay; } };
  }

  function bind(ctx, key) {
    context = ctx; storageKey = key;
    try { const saved = JSON.parse(localStorage.getItem(key) || '{}'); for (const field of ['encounters', 'lessons', 'supplies']) if (saved?.[field] && typeof saved[field] === 'object' && !Array.isArray(saved[field])) data[field] = saved[field]; } catch {}
    const journey = ctx.getJourney(), legacyParts = journey.threat.alienParts || [];
    legacyParts.forEach(part => { if (part in journey.shipParts) journey.shipParts[part]++; }); journey.threat.alienParts = [];
    const stolen = journey.threat.stolenWeapons || [];
    if (stolen.length) {
      const enemy = { planetId: journey.activePlanetId || 1, bossFloor: ctx.getNextBossFloorForPlanet(journey.activePlanetId || 1) };
      if (!record(enemy).penalized && !Object.values(data.encounters).some(entry => entry.captured === stolen[0])) data.encounters[encounterKey(enemy)] = { penalized: true, captured: stolen[0], attempts: 1 };
      const ownedCaptures = new Set(Object.values(data.encounters).filter(entry => !entry.won).map(entry => entry.captured));
      journey.threat.stolenWeapons = stolen.filter(id => ownedCaptures.has(id));
    }
    if (legacyParts.length || stolen.length > 1) { save(); ctx.saveGame(); } else save();
    document.querySelector('#review-combat-guide')?.addEventListener('click', () => modal(t("战斗机制手册"), Object.values(LESSONS).map(lesson => t(lesson.title) + '：' + t(lesson.text)).join('\n\n'), [["下场重新演示", () => { data.lessons = {}; Object.values(data.encounters).forEach(entry => { delete entry.intelSeen; }); save(); }], ["知道了", null]]));
    document.querySelector('#feedback-email-btn')?.addEventListener('click', () => {
      const email = "offroad0527@outlook.com";
      ctx.sfx?.("click");
      const showFallback = () => modal(t("意见反馈"), t("欢迎发送建议或 Bug 至反馈邮箱：{email}", { email }), [["知道了", null]]);
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(email).then(() => toast(t("已复制反馈邮箱：{email}", { email })), showFallback);
      } else {
        showFallback();
      }
    });
  }

  function launchFloor1Ambush({ container, ctx, onDone }) {
    const finishAll = (won = false) => {
      const journey = ctx.getJourney();
      journey.floor1AmbushDone = true;
      if (won) {
        ctx.addStars?.(2);
        window.MASHUP_DATA?.grantDrop?.(journey, "森林");
        window.MASHUP_DATA?.addWreckagePods?.(journey, 1);
        window.TUTORIAL_SPOTLIGHT?.advanceTo?.(2);
        toast(t("击退侦察无人机！额外获 +2 星、混搭材料 ×1 与战舰残骸 ×1。"));
      }
      ctx.renderInventory?.(); ctx.saveGame?.(); container.innerHTML = ""; onDone?.(won);
    };
    const card = document.getElementById("event-card");
    if (card) card.classList.remove("is-fullscreen-3d");
    const finishBtn = document.getElementById("finish-event");
    if (finishBtn) finishBtn.hidden = true;
    container.innerHTML =
      '<div class="result3d-backdrop"><div class="result3d-sheet">' +
        '<div class="forest-season-badge">⚠️ ' + t("撤离警报") + '</div>' +
        '<h3>' + t("外星侦察无人机群偷袭林地边缘！") + '</h3>' +
        '<p>' + t("已为你装上临时过载火力，升空 10 秒爽快清场，立即掉下首份混搭材料与残骸舱！") + '</p>' +
        '<div class="experience-actions" style="justify-content:center">' +
          '<button type="button" id="ambush-launch" class="primary-button">🚀 ' + t("升空迎击（10 秒爽射体验）") + '</button>' +
          '<button type="button" id="ambush-skip" class="hud3d-ghost-btn">' + t("直接回岛") + '</button>' +
        '</div>' +
      '</div></div>';
    container.querySelector("#ambush-skip").onclick = () => finishAll(false);
    container.querySelector("#ambush-launch").onclick = () => {
      const ready = window.BATTLE_SCENE ? Promise.resolve() : (window.__SUBSCENES_READY__ || Promise.resolve());
      ready.then(() => {
        if (!window.BATTLE_SCENE) { finishAll(false); return; }
        if (card) card.classList.add("is-fullscreen-3d");
        let won = false;
        window.BATTLE_SCENE.mount({
          container,
          modules: ctx.C.SHIP_MODULES,
          loadout: ctx.getShipLoadout(),
          unlocked: [...ctx.getShipUnlocked()],
          battleNumber: 0,
          buffs: { overchargeAtk: 6 },
          enemyConfig: { name: "先遣侦察无人机群", type: "pulse", weak: "pulse", hp: 24, shield: 0, attack: 3, combatMode: "skirmish", isIntroMicro: true, rewardStars: 2, planetId: 1, bossFloor: 1 },
          homePerks: ctx.getHomePerks?.(),
          shipDamaged: false,
          onResult: (res) => { won = !!res?.won; },
          onExit: () => { if (card) card.classList.remove("is-fullscreen-3d"); finishAll(won); }
        });
      });
    };
  }

  function reset() { document.getElementById('experience-modal')?.remove(); try { localStorage.removeItem(storageKey); } catch {} }
  function mapHint() { if (!context || data.lessons.mapPan) return; data.lessons.mapPan = true; save(); toast(t("上下拖动浏览浮岛，点关卡查看详情；电脑也可用方向键浏览。")); }
  window.PLAY_EXPERIENCE = Object.freeze({ bind, reset, profile, record, defeat, victory, supply, assistance, reveal, toast, battleLessons, mapHint, launchFloor1Ambush });
})();
