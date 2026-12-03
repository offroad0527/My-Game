/* 四季森林交互式画布探索：战前5格背包博弈 + 真实四季轮换 + 移动采集/虫群/头顶体温与冰封惩罚。 */
(() => {
  const t = (...args) => (window.t ? window.t(...args) : args[0]);
  const sfx = (name) => window.AUDIO_MANAGER?.play(name);

  const W = 420;
  const H = 300;

  const seasons = [
    {
      name: '春季',
      title: '春季 · 落花浅绿林',
      icon: '🌱',
      item: '树苗',
      verb: '采集树苗',
      background: 'spring',
      intro: '春季护林不可砍伐大树！操控小修走到发光嫩芽旁采集树苗，带回后可种在家园里。'
    },
    {
      name: '夏季',
      title: '夏季 · 烈日繁花林',
      icon: '🌼',
      item: '花卉',
      verb: '采摘花卉',
      background: 'summer',
      intro: '夏季嗡嗡虫群会追逐小修，被碰到会眩晕并震落 1 朵花卉！携带防虫喷雾可开启绿色护盾免疫。'
    },
    {
      name: '秋季',
      title: '秋季 · 飘叶金黄林',
      icon: '🍎',
      item: '果实',
      verb: '摇树收果',
      background: 'autumn',
      intro: '金秋微风舒适无害！走到果树下点击摇晃果树，拾取掉落的果实（可在补给站恢复体力）。'
    },
    {
      name: '冬季',
      title: '冬季 · 飘雪冰蓝林',
      icon: '🪵',
      item: '木料',
      verb: '挥斧砍树',
      background: 'winter',
      intro: '唯一可砍伐木料的季节！头顶体温会持续下降，携带保温毯可减缓 60% 体温流失；归零冻成冰块将失去未带出木料！'
    }
  ];

  function mount({ container, run, save, onResult, onEscape }) {
    const season = seasons[run.season];
    let closed = false;
    let raf = 0;
    let hintState = null;
    let unsubLang = null;

    const slots = () => 5 - run.gear.length;
    const persist = () => save();
    const close = () => {
      closed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      unsubLang?.();
      unsubLang = null;
    };
    const complete = (success, reasonKey, timeout = false) => {
      if (closed) return;
      close();
      onResult({ success, reason: reasonKey, season: run.season, loot: success ? run.loot : 0, timeout });
    };

    function setHint(key, params) {
      hintState = key ? { key, params } : null;
      const hint = container.querySelector('#forest-hint');
      if (hint) hint.textContent = hintState ? t(hintState.key, hintState.params) : '';
    }

    function prepare() {
      container.innerHTML =
        '<div class="forest-intro season-' + season.background + '">' +
          '<div class="forest-season-badge">' + season.icon + ' ' + t(season.title) + '</div>' +
          '<p>' + t(season.intro) + '</p>' +
          '<p>' + t('副本背包共5格，每件携带物品和每份材料各占1格。保温毯与喷雾为本次借用，不消耗原有背包物品。') + '</p>' +
          '<div class="forest-gear">' +
            '<label><input type="checkbox" value="blanket" ' + (run.gear.includes('blanket') ? 'checked' : '') + '> 🧣 ' + t('保温毯（冬季体温下降减缓 60%）') + '</label>' +
            '<label><input type="checkbox" value="spray" ' + (run.gear.includes('spray') ? 'checked' : '') + '> 🧴 ' + t('防虫喷雾（夏季免疫虫群）') + '</label>' +
          '</div>' +
          '<p id="forest-slots"></p>' +
          '<button id="forest-start" class="primary-button">' + t('带上物品，进入森林') + '</button> ' +
          '<button id="forest-cancel" class="item-choice">' + t('暂不探索') + '</button>' +
        '</div>';

      const update = () => {
        run.gear = [...container.querySelectorAll('.forest-gear input:checked')].map((input) => input.value);
        container.querySelector('#forest-slots').textContent = t('携带 {used}/5 格；剩余 {free} 格可装材料。', {
          used: run.gear.length,
          free: slots()
        });
        persist();
      };
      container.querySelectorAll('.forest-gear input').forEach((input) => { input.onchange = update; });
      update();
      container.querySelector('#forest-cancel').onclick = () => { sfx('click'); close(); onEscape(); };
      container.querySelector('#forest-start').onclick = () => {
        sfx('click');
        run.phase = 'active';
        run.warmth = 100;
        run.frozen = false;
        persist();
        show();
      };
    }

    const keysDown = new Set();
    function onKeyDown(e) {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
        keysDown.add(e.code);
      }
    }
    function onKeyUp(e) {
      keysDown.delete(e.code);
    }

    function show() {
      const hasBlanket = run.gear.includes('blanket');
      const hasSpray = run.gear.includes('spray');
      if (typeof run.warmth !== 'number') run.warmth = 100;

      container.innerHTML =
        '<div class="forest-canvas-wrap ' + season.background + '" data-season="' + run.season + '">' +
          '<div class="forest-canvas-hud">' +
            '<b>' + season.icon + ' ' + t(season.title) + '</b>' +
            '<span id="forest-bag"></span>' +
          '</div>' +
          '<canvas class="forest-canvas" width="' + W + '" height="' + H + '" aria-label="' + t('四季森林交互画布') + '"></canvas>' +
        '</div>' +
        '<div class="forest-hud">' +
          '<b id="forest-status"></b>' +
          '<div id="forest-slot-icons" class="forest-slot-icons" aria-label="' + t('副本背包') + '"></div>' +
        '</div>' +
        '<p id="forest-hint">' + t('点击林地移动小修，靠近或点击发光资源点采集；也可以用方向键移动。') + '</p>' +
        '<div class="forest-actions">' +
          '<button id="forest-leave" class="primary-button">' + t(run.season === 3 ? '安全撤离' : '返回浮岛') + '</button>' +
        '</div>';

      const wrap = container.querySelector('.forest-canvas-wrap');
      const canvas = container.querySelector('.forest-canvas');
      const ctx = canvas.getContext('2d');
      let dpr = Math.min(window.devicePixelRatio || 1, 2);

      function resizeCanvas() {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
      }
      resizeCanvas();

      const player = {
        x: 210, y: 238, tx: 210, ty: 238, facing: 1, walkT: 0,
        actionUntil: 0, stunUntil: 0, targetNodeId: null, targetDropId: null
      };

      const bigTrees = [
        { id: 't1', x: 76, y: 128, shakeUntil: 0, hits: 0 },
        { id: 't2', x: 214, y: 112, shakeUntil: 0, hits: 0 },
        { id: 't3', x: 344, y: 132, shakeUntil: 0, hits: 0 },
        { id: 't4', x: 112, y: 224, shakeUntil: 0, hits: 0 },
        { id: 't5', x: 326, y: 226, shakeUntil: 0, hits: 0 }
      ];

      let nodes = [];
      function spawnNodes() {
        const spots = [
          [78, 178], [156, 152], [268, 156], [352, 182], [164, 248], [268, 248]
        ];
        if (run.season === 0 || run.season === 1) {
          nodes = spots.map(([x, y], i) => ({ id: i, x, y, collected: false }));
        } else {
          nodes = [];
        }
      }
      spawnNodes();

      let drops = [];
      const swarms = run.season === 1
        ? [
            { x: 96, y: 140, vx: 1.25, vy: 0.9, cooldownUntil: 0 },
            { x: 320, y: 210, vx: -1.35, vy: -0.8, cooldownUntil: 0 }
          ]
        : [];

      const ambient = Array.from({ length: 24 }, (_, i) => ({
        x: (i * 37) % W,
        y: (i * 53) % H,
        vx: run.season === 3 ? -0.4 + Math.random() * 0.8 : -0.6 + Math.random() * 0.4,
        vy: run.season === 3 ? 0.9 + Math.random() * 0.8 : 0.45 + Math.random() * 0.6,
        r: 2.5 + Math.random() * 2.5,
        phase: Math.random() * Math.PI * 2
      }));

      const particles = [];
      const popups = [];
      let freezeTimer = 0;

      function emitBurst(x, y, color, count = 12) {
        for (let i = 0; i < count; i++) {
          const a = Math.random() * Math.PI * 2;
          const spd = 1 + Math.random() * 2.3;
          particles.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 0.8, r: 2.5, color, life: 1 });
        }
      }

      function addPopup(x, y, text, color = '#fffce0') {
        popups.push({ x, y, text, color, life: 1 });
      }

      function updateHudDom() {
        if (closed) return;
        const bagEl = container.querySelector('#forest-bag');
        const statusEl = container.querySelector('#forest-status');
        const iconsEl = container.querySelector('#forest-slot-icons');
        if (bagEl) {
          bagEl.textContent = t('背包 {used}/5 · {item} ×{loot}', {
            used: run.gear.length + run.loot,
            item: t(season.item),
            loot: run.loot
          });
        }
        if (statusEl) {
          statusEl.textContent = run.season === 3
            ? t('已砍木料 {loot}/{max} · 体温 {warmth}%', { loot: run.loot, max: slots(), warmth: Math.max(0, Math.ceil(run.warmth)) })
            : t('已收集 {item} {loot}/{max} · 走近发光点自动/点击采集', { item: t(season.item), loot: run.loot, max: slots() });
        }
        if (iconsEl) {
          const itemIcon = ['🌱', '🌼', '🍎', '🪵'][run.season];
          const items = run.gear.map((g) => (g === 'blanket' ? '🧣' : '🧴')).concat(Array(run.loot).fill(itemIcon));
          iconsEl.innerHTML = Array.from({ length: 5 }, (_, idx) => '<span>' + (items[idx] || '·') + '</span>').join('');
        }
        wrap.dataset.warmth = String(Math.max(0, Math.round(run.warmth)));
        wrap.dataset.loot = String(run.loot);
      }

      function interactWithNode(node) {
        if (node.collected || closed) return;
        if (run.loot >= slots()) {
          sfx('error');
          setHint('背包已满，请点击返回浮岛带走收获！');
          addPopup(node.x, node.y - 16, t('背包已满'), '#ffb499');
          return;
        }
        node.collected = true;
        run.loot++;
        player.actionUntil = performance.now() + 260;
        sfx('assemble');
        emitBurst(node.x, node.y, run.season === 0 ? '#78e08f' : '#ffe066', 14);
        addPopup(node.x, node.y - 14, '+1 ' + season.icon, '#d4ffbe');
        setHint(run.season === 0 ? '成功采集嫩树苗！可带回家园种植。' : '采到一朵漂亮花卉！小心躲避虫群。');
        if (nodes.every((n) => n.collected) && run.loot < slots()) {
          setTimeout(() => { if (!closed) spawnNodes(); }, 650);
        }
        persist();
        updateHudDom();
      }

      function interactWithTree(tree, now) {
        if (closed) return;
        if (run.season === 0) {
          tree.shakeUntil = now + 300;
          sfx('error');
          setHint('春季护林不可砍伐大树！请采集旁边的发光嫩芽。');
          addPopup(tree.x, tree.y - 26, '🚫🌲', '#ffb499');
          return;
        }
        if (run.season === 2) {
          tree.shakeUntil = now + 360;
          player.actionUntil = now + 260;
          sfx('click');
          emitBurst(tree.x, tree.y - 24, '#f5a642', 10);
          if (drops.filter((d) => !d.picked).length < 4) {
            drops.push({
              id: Date.now() + Math.random(),
              x: Math.max(30, Math.min(W - 30, tree.x + (Math.random() - 0.5) * 56)),
              y: Math.min(H - 22, tree.y + 32 + Math.random() * 14),
              picked: false,
              bounce: 1
            });
          }
          setHint('树枝一晃！快去拾取掉落的金秋果实。');
          return;
        }
        if (run.season === 3) {
          if (run.loot >= slots()) {
            sfx('error');
            setHint('背包已满，请立刻点击「安全撤离」带回木料！');
            return;
          }
          tree.shakeUntil = now + 260;
          player.actionUntil = now + 240;
          tree.hits++;
          sfx('dismantle');
          emitBurst(tree.x, tree.y + 6, '#e3b878', 10);
          if (tree.hits >= 3) {
            tree.hits = 0;
            run.loot++;
            sfx('assemble');
            addPopup(tree.x, tree.y - 24, '+1 🪵', '#ffe8a8');
            setHint(run.loot >= slots() ? '背包已满，快点击「安全撤离」！' : '砍下 1 份木料！注意头顶体温，可随时安全撤离。');
          } else {
            setHint('挥斧砍伐中（{hits}/3）…', { hits: tree.hits });
          }
          persist();
          updateHudDom();
        }
      }

      function drawSeasonBackdrop(now, time) {
        const palettes = {
          spring: ['#bde9f5', '#9ed98c', '#74b86a'],
          summer: ['#ffeaa6', '#a8d96e', '#76b554'],
          autumn: ['#f7d098', '#d99e57', '#b3743b'],
          winter: ['#b8d8f2', '#e4f1fa', '#cfe4f2']
        }[season.background];

        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, palettes[0]);
        bg.addColorStop(0.28, palettes[1]);
        bg.addColorStop(1, palettes[2]);
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Summer sun rays
        if (run.season === 1) {
          ctx.fillStyle = 'rgba(255, 240, 150, 0.22)';
          ctx.beginPath(); ctx.arc(370, 34, 34 + Math.sin(time * 2) * 3, 0, Math.PI * 2); ctx.fill();
        }

        // Soft path clearings
        ctx.fillStyle = run.season === 3 ? 'rgba(255, 255, 255, 0.35)' : 'rgba(255, 246, 210, 0.22)';
        ctx.beginPath(); ctx.ellipse(210, 200, 148, 72, 0, 0, Math.PI * 2); ctx.fill();
      }

      function drawTrees(now) {
        for (const tr of bigTrees) {
          const sx = now < tr.shakeUntil ? Math.sin(now * 0.08) * 4 : 0;
          ctx.save();
          ctx.translate(tr.x + sx, tr.y);
          // Shadow
          ctx.fillStyle = 'rgba(22, 36, 28, 0.22)';
          ctx.beginPath(); ctx.ellipse(0, 22, 22, 7, 0, 0, Math.PI * 2); ctx.fill();
          // Trunk
          ctx.fillStyle = '#7d5638';
          ctx.fillRect(-5, -2, 10, 24);
          if (run.season === 3) {
            // Snowy pine
            ctx.fillStyle = '#316e5e';
            ctx.beginPath(); ctx.moveTo(0, -44); ctx.lineTo(22, 4); ctx.lineTo(-22, 4); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#eef8ff';
            ctx.beginPath(); ctx.moveTo(0, -44); ctx.lineTo(11, -21); ctx.lineTo(-11, -21); ctx.closePath(); ctx.fill();
            if (tr.hits > 0) {
              ctx.fillStyle = 'rgba(20, 32, 46, 0.75)';
              ctx.fillRect(-16, -54, 32, 6);
              ctx.fillStyle = '#ffd166';
              ctx.fillRect(-15, -53, (30 * tr.hits) / 3, 4);
            }
          } else {
            const crown = run.season === 0 ? '#57b572' : run.season === 1 ? '#459e56' : '#e08b3b';
            ctx.fillStyle = crown;
            ctx.beginPath(); ctx.arc(0, -20, 22, 0, Math.PI * 2); ctx.fill();
            if (run.season === 2) {
              ctx.fillStyle = '#ff4f45';
              ctx.beginPath(); ctx.arc(-8, -22, 3.5, 0, Math.PI * 2); ctx.arc(9, -15, 3.5, 0, Math.PI * 2); ctx.fill();
            } else if (run.season === 0) {
              ctx.fillStyle = '#ffc9dd';
              ctx.beginPath(); ctx.arc(-7, -24, 3, 0, Math.PI * 2); ctx.arc(8, -18, 3, 0, Math.PI * 2); ctx.fill();
            }
          }
          ctx.restore();
        }
      }

      function drawNodesAndDrops(time) {
        for (const n of nodes) {
          if (n.collected) continue;
          ctx.save();
          ctx.strokeStyle = 'rgba(255, 250, 175, ' + (0.45 + Math.sin(time * 6 + n.id) * 0.35) + ')';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(n.x, n.y + 6, 15, 6, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.font = '22px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(run.season === 0 ? '🌱' : (n.id % 2 ? '🌼' : '🌺'), n.x, n.y - 3 + Math.sin(time * 4 + n.id) * 2);
          ctx.restore();
        }
        for (const d of drops) {
          if (d.picked) continue;
          ctx.save();
          ctx.strokeStyle = 'rgba(255, 232, 130, 0.7)';
          ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.ellipse(d.x, d.y + 6, 12, 5, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.font = '20px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🍎', d.x, d.y - d.bounce * 8);
          ctx.restore();
        }
      }

      function drawSwarms(time) {
        for (const s of swarms) {
          ctx.save();
          ctx.translate(s.x, s.y);
          ctx.fillStyle = 'rgba(65, 50, 20, 0.18)';
          ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill();
          ctx.font = '18px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🐝', Math.sin(time * 12) * 5, Math.cos(time * 10) * 4);
          ctx.fillText('🐛', -Math.cos(time * 9) * 6, 5);
          ctx.restore();
        }
      }

      function drawExplorer(now, time) {
        const stunned = now < player.stunUntil;
        const moving = Math.hypot(player.tx - player.x, player.ty - player.y) > 4;
        const hop = stunned ? 0 : Math.abs(Math.sin(player.walkT * 10)) * (moving ? 5 : 1);

        ctx.save();
        ctx.translate(player.x, player.y - hop);

        // Summer Bug Spray Green Protective Aura
        if (run.season === 1 && hasSpray) {
          ctx.strokeStyle = 'rgba(72, 224, 124, ' + (0.65 + Math.sin(time * 5) * 0.25) + ')';
          ctx.fillStyle = 'rgba(92, 235, 142, 0.16)';
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(0, -4, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }

        // Shadow
        ctx.fillStyle = 'rgba(22, 34, 28, 0.25)';
        ctx.beginPath(); ctx.ellipse(0, 13 + hop, 13, 5, 0, 0, Math.PI * 2); ctx.fill();

        // Body
        ctx.fillStyle = '#4c997b';
        ctx.beginPath(); ctx.roundRect(-9, -8, 18, 18, 7); ctx.fill();
        if (run.season === 3 && hasBlanket) {
          // Red Thermal Scarf
          ctx.fillStyle = '#e04f44';
          ctx.fillRect(-10, -8, 20, 5);
        }
        // Head & helmet
        ctx.fillStyle = '#f2c19c';
        ctx.beginPath(); ctx.arc(0, -14, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e8cc72';
        ctx.beginPath(); ctx.arc(0, -16, 10, Math.PI, 0); ctx.fill();

        // Winter Axe swing
        if (run.season === 3 && now < player.actionUntil) {
          ctx.save();
          ctx.translate(player.facing * 9, -2);
          ctx.rotate(player.facing * 0.8);
          ctx.fillStyle = '#c4d4e0';
          ctx.fillRect(0, -14, 4, 14);
          ctx.fillRect(0, -14, 10, 6);
          ctx.restore();
        }

        // Frozen Ice Block state!
        if (run.frozen) {
          ctx.fillStyle = 'rgba(138, 226, 255, 0.62)';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.roundRect(-18, -28, 36, 44, 6); ctx.fill(); ctx.stroke();
          ctx.font = '14px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('🧊', 0, -34);
        }

        // Winter Overhead Warmth Bar
        if (run.season === 3 && !run.frozen) {
          const pct = Math.max(0, Math.min(1, run.warmth / 100));
          ctx.fillStyle = 'rgba(16, 34, 52, 0.82)';
          ctx.beginPath(); ctx.roundRect(-24, -38, 48, 8, 4); ctx.fill();
          ctx.fillStyle = pct > 0.5 ? '#ff9f43' : pct > 0.25 ? '#48dbfb' : '#ff4757';
          ctx.beginPath(); ctx.roundRect(-22, -36, 44 * pct, 4, 2); ctx.fill();
          ctx.font = '700 9px sans-serif';
          ctx.fillStyle = '#18344c';
          ctx.textAlign = 'center';
          ctx.fillText(t('体温 {pct}%', { pct: Math.ceil(run.warmth) }), 0, -42);
        }

        // Dizzy stars if stunned
        if (stunned) {
          ctx.font = '13px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('💫', Math.cos(time * 10) * 12, -29);
        }

        ctx.restore();
      }

      let lastMs = performance.now();
      let lastHudMs = 0;

      function tick(now) {
        if (closed || !canvas.isConnected) return;
        raf = requestAnimationFrame(tick);
        const dt = Math.min(80, now - lastMs);
        lastMs = now;
        if (window.SDK_MANAGER?.isPaused?.()) return;

        // Frozen end transition
        if (run.frozen) {
          freezeTimer -= dt;
          if (freezeTimer <= 0) {
            sfx('error');
            complete(false, '体温耗尽，小修冻成冰块被救回；本次木料未带出', true);
            return;
          }
        } else {
          // Winter warmth drain (Blanket reduces drain by 60%!)
          if (run.season === 3) {
            const drainPerSec = hasBlanket ? 1.28 : 3.2;
            run.warmth = Math.max(0, run.warmth - (drainPerSec * dt) / 1000);
            if (run.warmth <= 0) {
              run.frozen = true;
              freezeTimer = 850;
              sfx('error');
              setHint('体温归零！小修被冻成冰块了…');
            }
          }

          // Keyboard movement
          let kx = 0, ky = 0;
          if (keysDown.has('ArrowLeft') || keysDown.has('KeyA')) kx -= 1;
          if (keysDown.has('ArrowRight') || keysDown.has('KeyD')) kx += 1;
          if (keysDown.has('ArrowUp') || keysDown.has('KeyW')) ky -= 1;
          if (keysDown.has('ArrowDown') || keysDown.has('KeyS')) ky += 1;
          if (kx || ky) {
            player.targetNodeId = null;
            player.targetDropId = null;
            player.tx = Math.max(22, Math.min(W - 22, player.x + kx * 18));
            player.ty = Math.max(82, Math.min(H - 18, player.y + ky * 18));
          }

          // Walk Tinker
          if (now >= player.stunUntil) {
            const dx = player.tx - player.x;
            const dy = player.ty - player.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 3) {
              const step = Math.min(dist, 3.0 * (dt / 16.67));
              player.x += (dx / dist) * step;
              player.y += (dy / dist) * step;
              player.facing = dx >= 0 ? 1 : -1;
              player.walkT += dt * 0.015;
            } else {
              if (player.targetNodeId !== null) {
                const n = nodes.find((x) => x.id === player.targetNodeId);
                player.targetNodeId = null;
                if (n && !n.collected) interactWithNode(n);
              }
              if (player.targetDropId !== null) {
                const tr = bigTrees.find((x) => x.id === player.targetDropId);
                player.targetDropId = null;
                if (tr) interactWithTree(tr, now);
              }
            }
          }

          // Auto-collect nearby nodes / autumn drops when walking over them
          for (const n of nodes) {
            if (!n.collected && Math.hypot(n.x - player.x, n.y - player.y) < 22) {
              interactWithNode(n);
            }
          }
          for (const d of drops) {
            if (!d.picked) {
              d.bounce = Math.max(0, d.bounce - dt * 0.003);
              if (Math.hypot(d.x - player.x, d.y - player.y) < 24) {
                if (run.loot < slots()) {
                  d.picked = true;
                  run.loot++;
                  sfx('assemble');
                  addPopup(d.x, d.y - 12, '+1 🍎', '#ffe8a8');
                  persist();
                  updateHudDom();
                } else {
                  setHint('背包已满，返回浮岛带走果实！');
                }
              }
            }
          }

          // Summer bug swarm chase & penalty
          if (run.season === 1) {
            for (const s of swarms) {
              const dx = player.x - s.x;
              const dy = player.y - s.y;
              const d = Math.max(1, Math.hypot(dx, dy));
              s.x += (dx / d) * 1.15 * (dt / 16.67) + Math.sin(now * 0.004) * 0.4;
              s.y += (dy / d) * 1.15 * (dt / 16.67) + Math.cos(now * 0.004) * 0.4;
              if (d < 24 && now >= s.cooldownUntil) {
                s.cooldownUntil = now + 2600;
                if (hasSpray) {
                  sfx('click');
                  emitBurst(s.x, s.y, '#64f08c', 8);
                  addPopup(player.x, player.y - 26, '🛡️', '#8ef5a8');
                  setHint('防虫喷雾挡住了嗡嗡虫群！');
                } else {
                  sfx('error');
                  player.stunUntil = now + 900;
                  if (run.loot > 0) run.loot = Math.max(0, run.loot - 1);
                  persist();
                  updateHudDom();
                  addPopup(player.x, player.y - 26, '-1 🌼', '#ff7961');
                  setHint('哎呀！被虫群蛰到眩晕并震落了 1 朵花卉！');
                }
              }
            }
          }
        }

        // Ambient particles (petals / leaves / snow)
        for (const a of ambient) {
          a.x = (a.x + a.vx + W) % W;
          a.y = (a.y + a.vy + H) % H;
        }
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.x += p.vx; p.y += p.vy; p.vy += 0.08; p.life -= 0.035;
          if (p.life <= 0) particles.splice(i, 1);
        }
        for (let i = popups.length - 1; i >= 0; i--) {
          const pop = popups[i];
          pop.y -= 0.65; pop.life -= 0.018;
          if (pop.life <= 0) popups.splice(i, 1);
        }

        // Draw frame
        const time = now / 1000;
        ctx.save();
        ctx.scale(dpr, dpr);
        drawSeasonBackdrop(now, time);
        drawTrees(now);
        drawNodesAndDrops(time);
        if (run.season === 1) drawSwarms(time);
        drawExplorer(now, time);

        // Ambient seasonal particles
        ctx.fillStyle = run.season === 0 ? '#ffc4dc' : run.season === 1 ? 'rgba(255,244,168,0.65)' : run.season === 2 ? '#e67e22' : '#ffffff';
        for (const a of ambient) {
          ctx.beginPath();
          if (run.season === 3) ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
          else ctx.ellipse(a.x, a.y, a.r * 1.4, a.r * 0.8, a.phase + time, 0, Math.PI * 2);
          ctx.fill();
        }

        for (const p of particles) {
          ctx.save(); ctx.globalAlpha = p.life; ctx.fillStyle = p.color;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
        for (const pop of popups) {
          ctx.save(); ctx.globalAlpha = pop.life;
          ctx.font = '800 12px sans-serif'; ctx.textAlign = 'center';
          ctx.strokeStyle = 'rgba(20,30,42,0.75)'; ctx.lineWidth = 3;
          ctx.strokeText(pop.text, pop.x, pop.y);
          ctx.fillStyle = pop.color; ctx.fillText(pop.text, pop.x, pop.y);
          ctx.restore();
        }
        ctx.restore();

        if (now - lastHudMs > 300) {
          lastHudMs = now;
          updateHudDom();
        }
      }

      canvas.addEventListener('pointerdown', (e) => {
        if (closed || run.frozen || window.SDK_MANAGER?.isPaused?.()) return;
        const rect = canvas.getBoundingClientRect();
        const cx = ((e.clientX - rect.left) / rect.width) * W;
        const cy = ((e.clientY - rect.top) / rect.height) * H;

        // Check resource node click
        const node = nodes.find((n) => !n.collected && Math.hypot(n.x - cx, n.y - cy) < 26);
        if (node) {
          player.tx = node.x; player.ty = node.y;
          player.targetNodeId = node.id; player.targetDropId = null;
          return;
        }

        // Check tree click (Spring warning, Autumn shake, Winter chop!)
        const tree = bigTrees.find((tr) => Math.hypot(tr.x - cx, tr.y - cy) < 32);
        if (tree) {
          if (Math.hypot(tree.x - player.x, (tree.y + 22) - player.y) < 38) {
            interactWithTree(tree, performance.now());
          } else {
            player.tx = tree.x;
            player.ty = Math.min(H - 18, tree.y + 26);
            player.targetDropId = tree.id;
            player.targetNodeId = null;
          }
          return;
        }

        player.targetNodeId = null;
        player.targetDropId = null;
        player.tx = Math.max(20, Math.min(W - 20, cx));
        player.ty = Math.max(76, Math.min(H - 16, cy));
      });

      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);

      container.querySelector('#forest-leave').onclick = () => {
        if (run.frozen || window.SDK_MANAGER?.isPaused?.()) return;
        if (run.season === 3 && run.loot === 0) {
          sfx('error');
          complete(false, '冬季未完成砍伐，已撤离；本次收获未带回');
        } else {
          sfx(run.loot > 0 ? 'victory' : 'click');
          complete(true, '已安全返回');
        }
      };

      updateHudDom();
      raf = requestAnimationFrame(tick);
    }

    unsubLang = window.I18N?.onLangChange(() => {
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
