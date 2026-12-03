(() => {
  const t = (...args) => (window.t ? window.t(...args) : args[0]);
  const sfx = (name) => window.AUDIO_MANAGER?.play(name);
  const seasons = [
    { name: '春季', icon: '🌱', item: '树苗', verb: '收集树苗', background: 'spring' },
    { name: '夏季', icon: '🌼', item: '花卉', verb: '采摘花卉', background: 'summer' },
    { name: '秋季', icon: '🍎', item: '果实', verb: '采摘果实', background: 'autumn' },
    { name: '冬季', icon: '🪵', item: '木料', verb: '挥斧砍树', background: 'winter' }
  ];

  function mount({ container, run, save, onResult, onEscape }) {
    const season = seasons[run.season];
    let timer = 0;
    let closed = false;
    let hintState = null;
    let bugFlash = false;
    let unsubscribeLang = null;

    const slots = () => 5 - run.gear.length;
    const persist = () => save();
    const close = () => {
      closed = true;
      clearInterval(timer);
      unsubscribeLang?.();
      unsubscribeLang = null;
    };
    const complete = (success, reasonKey) => {
      if (closed) return;
      close();
      onResult({ success, reason: reasonKey, season: run.season, loot: success ? run.loot : 0 });
    };

    const seasonIntroKeys = [
      '春季保护幼树，不能砍伐；收集树苗带回家种植。',
      '夏季有虫害，不带喷雾时虫子每10秒会吃掉1朵已采花卉。',
      '秋季天气舒适，可安心采摘果实。',
      '冬季需要在冻僵前砍到3份木料，未完成会自动撤离并丢失本次收获。'
    ];

    function setHint(key, params) {
      hintState = key ? { key, params } : null;
      const hint = container.querySelector('#forest-hint');
      if (hint) hint.textContent = hintState ? t(hintState.key, hintState.params) : '';
    }

    function prepare() {
      container.innerHTML =
        '<div class="forest-intro"><b>' + season.icon + ' ' + t('{season}的森林', { season: t(season.name) }) + '</b><p>' + t(seasonIntroKeys[run.season]) + '</p><p>' + t('副本背包共5格，每件携带物品和每份材料各占1格。保温毯与喷雾为本次借用，不消耗原有背包物品。') + '</p><div class="forest-gear"><label><input type="checkbox" value="blanket" ' + (run.gear.includes('blanket') ? 'checked' : '') + '> 🧣 ' + t('保温毯（冬季多30秒）') + '</label><label><input type="checkbox" value="spray" ' + (run.gear.includes('spray') ? 'checked' : '') + '> 🧴 ' + t('防虫喷雾（抵御夏季虫害）') + '</label></div><p id="forest-slots"></p><button id="forest-start" class="primary-button">' + t('带上物品，进入森林') + '</button> <button id="forest-cancel" class="item-choice">' + t('暂不探索') + '</button></div>';

      const update = () => {
        run.gear = [...container.querySelectorAll('.forest-gear input:checked')].map((input) => input.value);
        container.querySelector('#forest-slots').textContent = t('携带 {used}/5 格；剩余 {free} 格可装材料。', { used: run.gear.length, free: slots() });
        persist();
      };
      container.querySelectorAll('.forest-gear input').forEach((input) => { input.onchange = update; });
      update();
      container.querySelector('#forest-cancel').onclick = () => { sfx('click'); close(); onEscape(); };
      container.querySelector('#forest-start').onclick = () => {
        sfx('click');
        run.phase = 'active';
        run.deadline = run.season === 3 ? Date.now() + (run.gear.includes('blanket') ? 90000 : 50000) : 0;
        run.nextBug = Date.now() + 10000;
        persist();
        show();
      };
    }

    function show() {
      const tree = run.season === 0 ? '🌳' : run.season === 1 ? '🌼' : run.season === 2 ? '🍎' : '🌲';
      const leaveText = run.season === 3 ? t('安全撤离') : t('返回浮岛');
      container.innerHTML =
        '<div class="forest-scene ' + season.background + (bugFlash ? ' is-bugged' : '') + '"><div class="forest-sky">' + season.icon + ' ' + t(season.name) + (run.season === 1 ? (run.gear.includes('spray') ? '　🛡️ 🧴' : '　🦋 🐛') : '') + '</div><div class="forest-art"><button class="forest-tree" aria-label="' + t(season.verb) + '">' + tree + '</button><span class="forest-player">' + (run.season === 3 ? '<span id="cold-bar" class="cold-bar"></span>' : '') + '🧑‍🚀<i class="forest-axe">🪓</i></span><button class="forest-tree" aria-label="' + t(season.verb) + '">' + tree + '</button></div><div class="forest-ground"></div></div><div class="forest-hud"><b id="forest-status"></b><span id="forest-bag"></span><div id="forest-slot-icons" class="forest-slot-icons" aria-label="' + t('副本背包') + '"></div></div><p id="forest-hint"></p><div class="forest-actions"><button id="forest-gather" class="primary-button">' + t(season.verb) + '</button><button id="forest-leave" class="item-choice">' + leaveText + '</button></div>';

      container.querySelector('#forest-gather').onclick = () => {
        if (closed || window.SDK_MANAGER?.isPaused?.() || !advance()) return;
        if (run.loot >= slots()) {
          sfx('error');
          setHint('背包已满，返回浮岛带走收获。');
          return;
        }
        if (run.season === 3) {
          sfx('dismantle');
          const player = container.querySelector('.forest-player');
          player.classList.remove('is-chopping');
          void player.offsetWidth;
          player.classList.add('is-chopping');
          run.hits++;
          if (run.hits === 3) {
            run.hits = 0;
            run.loot++;
            sfx('assemble');
          }
          if (run.loot >= 3) {
            sfx('victory');
            persist();
            complete(true, '冬季砍伐完成');
            return;
          }
        } else {
          sfx('click');
          run.loot++;
        }
        persist();
        updateView();
      };

      container.querySelector('#forest-leave').onclick = () => {
        if (window.SDK_MANAGER?.isPaused?.()) return;
        if (run.season === 3 && run.loot === 0) {
          sfx('error');
          complete(false, '冬季未完成砍伐，已撤离；本次收获未带回');
        } else {
          sfx(run.loot > 0 ? 'victory' : 'click');
          complete(true, '已安全返回');
        }
      };

      container.querySelectorAll('.forest-tree').forEach((treeButton) => {
        treeButton.onclick = () => container.querySelector('#forest-gather').click();
      });

      updateView();
      clearInterval(timer);
      if (!closed) {
        timer = setInterval(() => {
          if (window.SDK_MANAGER?.isPaused?.()) return;
          if (advance()) updateView();
        }, 1000);
      }
    }

    function advance() {
      if (window.SDK_MANAGER?.isPaused?.()) return true;
      if (run.season === 3 && Date.now() >= run.deadline) {
        sfx('error');
        close();
        onResult({ success: false, reason: '体温耗尽，小修冻僵后被救回；本次收获未带回', season: run.season, loot: 0, timeout: true });
        return false;
      }
      if (run.season === 1 && !run.gear.includes('spray') && Date.now() >= run.nextBug) {
        sfx('error');
        const attacks = Math.floor((Date.now() - run.nextBug) / 10000) + 1;
        run.loot = Math.max(0, run.loot - attacks);
        run.nextBug += attacks * 10000;
        bugFlash = true;
        const sceneEl = container.querySelector('.forest-scene');
        if (sceneEl) {
          sceneEl.classList.remove('is-bugged');
          void sceneEl.offsetWidth;
          sceneEl.classList.add('is-bugged');
        }
        persist();
        setHint('虫子来了！没有喷雾，采到的花可能被吃掉。');
      }
      return true;
    }

    function updateView() {
      if (!advance()) return;
      const count = container.querySelector('#forest-bag');
      const status = container.querySelector('#forest-status');
      if (!count || !status) return;
      count.textContent = t('背包 {used}/5 · {item} ×{loot}', {
        used: run.gear.length + run.loot,
        item: t(season.item),
        loot: run.loot
      });
      const itemIcon = ['🌱', '🌼', '🍎', '🪵'][run.season];
      const items = run.gear.map((item) => (item === 'blanket' ? '🧣' : '🧴')).concat(Array(run.loot).fill(itemIcon));
      container.querySelector('#forest-slot-icons').innerHTML = Array.from({ length: 5 }, (_, index) => '<span>' + (items[index] || '·') + '</span>').join('');
      status.textContent = run.season === 3
        ? t('目标：木料 {loot}/3 · 每份挥斧3次', { loot: run.loot })
        : t('收集 {item} · 安全返回后带回家', { item: t(season.item) });
      if (run.season === 3) {
        const remaining = Math.max(0, run.deadline - Date.now());
        const total = run.gear.includes('blanket') ? 90000 : 50000;
        const bar = container.querySelector('#cold-bar');
        bar.textContent = t('体温 {sec}秒', { sec: Math.ceil(remaining / 1000) });
        bar.style.setProperty('--warmth', Math.max(0, (remaining / total) * 100) + '%');
        setHint('本份木料：挥斧 {hits}/3；超时将自动撤离。', { hits: run.hits });
      } else if (run.season === 1 && run.gear.includes('spray')) {
        setHint('防虫喷雾正在保护花卉。');
      } else if (hintState) {
        setHint(hintState.key, hintState.params);
      }
      container.querySelector('#forest-gather').disabled = run.loot >= slots();
    }

    unsubscribeLang = window.I18N?.onLangChange(() => {
      if (closed) return;
      if (run.phase === 'active') show();
      else prepare();
    });

    if (run.phase === 'active') show();
    else prepare();

    return { dispose: close };
  }

  window.FOREST_EXPLORATION = { seasons, mount };
})();
