/* 挑战关独立视觉引擎：双图实景找不同 & 异形多格工具箱收纳 */
(() => {
  const t = (...args) => (window.t ? window.t(...args) : args[0]);
  const sfx = (name) => window.AUDIO_MANAGER?.play(name);

  /* ===================== 1. 双图实景找不同 ===================== */
  const DIFF_THEMES = [
    {
      id: "workshop",
      title: "深夜工坊工作台",
      bg: "./assets/diff-scenes/workshop.webp",
      grad: ["#2c1d12", "#69452a", "#d9a05b"],
      items: [
        { id: "clock", x: 112, y: 94, r: 34, draw: drawWallClock, argsA: [3, 0, "#fef3c7"], argsB: [9, 25, "#fde68a"] },
        { id: "lamp", x: 518, y: 142, r: 36, draw: drawDeskLamp, argsA: ["#fde047"], argsB: ["#a78bfa"] },
        { id: "wrench", x: 242, y: 312, r: 34, draw: drawWrench, argsA: [true], argsB: [false] },
        { id: "cat", x: 405, y: 215, r: 36, draw: drawMiniCat, argsA: ["#fb923c", true], argsB: ["#fb923c", false] },
        { id: "flask", x: 318, y: 278, r: 32, draw: drawFlask, argsA: ["#38bdf8"], argsB: ["#f43f5e"] },
        { id: "gear", x: 142, y: 256, r: 34, draw: drawGearBadge, argsA: ["#94a3b8", 6], argsB: ["#f97316", 6] },
        { id: "cup", x: 472, y: 318, r: 30, draw: drawCup, argsA: [true], argsB: [false] }
      ]
    },
    {
      id: "cottage",
      title: "浮岛花园庭院",
      bg: "./assets/diff-scenes/cottage.webp",
      grad: ["#38bdf8", "#86efac", "#5c9e64"],
      items: [
        { id: "sun", x: 530, y: 72, r: 36, draw: drawSunBadge, argsA: ["#fde047", true], argsB: ["#fb923c", false] },
        { id: "can", x: 162, y: 302, r: 36, draw: drawWaterCan, argsA: ["#38bdf8"], argsB: ["#f43f5e"] },
        { id: "cat", x: 358, y: 290, r: 36, draw: drawMiniCat, argsA: ["#f59e0b", true], argsB: ["#f59e0b", false] },
        { id: "flower", x: 248, y: 328, r: 32, draw: drawFlower, argsA: ["#fb7185"], argsB: ["#fde047"] },
        { id: "bird", x: 145, y: 108, r: 32, draw: drawButterfly, argsA: ["#a855f7", true], argsB: ["#a855f7", false] },
        { id: "bucket", x: 492, y: 286, r: 32, draw: drawFlask, argsA: ["#22c55e"], argsB: ["#3b82f6"] },
        { id: "gear", x: 298, y: 172, r: 32, draw: drawGearBadge, argsA: ["#eab308", 6], argsB: ["#94a3b8", 6] }
      ]
    },
    {
      id: "hangar",
      title: "飞船检修机库",
      bg: "./assets/diff-scenes/hangar.webp",
      grad: ["#0f172a", "#1e3a5f", "#38bdf8"],
      items: [
        { id: "core", x: 320, y: 196, r: 36, draw: drawFlask, argsA: ["#38bdf8"], argsB: ["#f43f5e"] },
        { id: "beacon", x: 112, y: 86, r: 34, draw: drawDeskLamp, argsA: ["#22d3ee"], argsB: ["#f97316"] },
        { id: "wrench", x: 478, y: 292, r: 34, draw: drawWrench, argsA: [true], argsB: [false] },
        { id: "gear", x: 178, y: 274, r: 34, draw: drawGearBadge, argsA: ["#f59e0b", 8], argsB: ["#38bdf8", 8] },
        { id: "clock", x: 525, y: 104, r: 34, draw: drawWallClock, argsA: [12, 10, "#bae6fd"], argsB: [6, 40, "#bae6fd"] },
        { id: "cat", x: 118, y: 332, r: 34, draw: drawMiniCat, argsA: ["#cbd5e1", true], argsB: ["#cbd5e1", false] },
        { id: "cup", x: 382, y: 318, r: 30, draw: drawCup, argsA: [true], argsB: [false] }
      ]
    },
    {
      id: "observatory",
      title: "星空观星阁",
      bg: "./assets/diff-scenes/observatory.webp",
      grad: ["#111827", "#312e81", "#6366f1"],
      items: [
        { id: "planet", x: 196, y: 98, r: 36, draw: drawSunBadge, argsA: ["#a855f7", true], argsB: ["#38bdf8", false] },
        { id: "cat", x: 468, y: 306, r: 36, draw: drawMiniCat, argsA: ["#fb923c", true], argsB: ["#fb923c", false] },
        { id: "lamp", x: 120, y: 272, r: 34, draw: drawDeskLamp, argsA: ["#fde047"], argsB: ["#f43f5e"] },
        { id: "cup", x: 312, y: 314, r: 30, draw: drawCup, argsA: [true], argsB: [false] },
        { id: "clock", x: 492, y: 108, r: 34, draw: drawWallClock, argsA: [2, 15, "#e0e7ff"], argsB: [8, 45, "#e0e7ff"] },
        { id: "flower", x: 222, y: 320, r: 32, draw: drawFlower, argsA: ["#fde047"], argsB: ["#f472b6"] },
        { id: "flask", x: 388, y: 232, r: 32, draw: drawFlask, argsA: ["#22d3ee"], argsB: ["#a855f7"] }
      ]
    }
  ];

  function drawShadowBox(ctx, x, y, fn) {
    ctx.save();
    ctx.translate(x, y);
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
    fn();
    ctx.restore();
  }
  function drawWallClock(ctx, x, y, hr, min, faceCol) {
    drawShadowBox(ctx, x, y, () => {
      ctx.fillStyle = "#5c3d28";
      ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = faceCol;
      ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 3; ctx.lineCap = "round";
      const ha = (hr / 12) * Math.PI * 2 - Math.PI / 2;
      const ma = (min / 60) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ha) * 10, Math.sin(ha) * 10); ctx.stroke();
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ma) * 15, Math.sin(ma) * 15); ctx.stroke();
    });
  }
  function drawDeskLamp(ctx, x, y, glowCol) {
    drawShadowBox(ctx, x, y, () => {
      ctx.fillStyle = glowCol;
      ctx.globalAlpha = 0.28;
      ctx.beginPath(); ctx.arc(0, 4, 28, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#475569";
      ctx.fillRect(-10, 16, 20, 5);
      ctx.fillRect(-2, -4, 4, 22);
      ctx.fillStyle = glowCol;
      ctx.beginPath(); ctx.moveTo(-16, -2); ctx.lineTo(16, -2); ctx.lineTo(10, -18); ctx.lineTo(-10, -18); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 2; ctx.stroke();
    });
  }
  function drawWrench(ctx, x, y, visible) {
    if (!visible) return;
    drawShadowBox(ctx, x, y, () => {
      ctx.rotate(-0.45);
      ctx.fillStyle = "#cbd5e1";
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 2;
      ctx.fillRect(-20, -4, 34, 8);
      ctx.strokeRect(-20, -4, 34, 8);
      ctx.beginPath(); ctx.arc(16, 0, 9, 0.5, Math.PI * 2 - 0.5); ctx.lineTo(14, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    });
  }
  function drawMiniCat(ctx, x, y, col, visible) {
    if (!visible) return;
    drawShadowBox(ctx, x, y, () => {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(0, 6, 15, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-4, -8, 10, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-13, -12); ctx.lineTo(-10, -23); ctx.lineTo(-4, -15); ctx.fill();
      ctx.beginPath(); ctx.moveTo(4, -12); ctx.lineTo(2, -23); ctx.lineTo(-3, -15); ctx.fill();
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(-8, -10, 2.5, 2.5); ctx.fillRect(-2, -10, 2.5, 2.5);
      ctx.fillStyle = "#fca5a5";
      ctx.beginPath(); ctx.arc(-4.5, -6, 2, 0, Math.PI * 2); ctx.fill();
    });
  }
  function drawFlask(ctx, x, y, liquidCol) {
    drawShadowBox(ctx, x, y, () => {
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(-5, -20, 10, 10);
      ctx.beginPath(); ctx.moveTo(-5, -10); ctx.lineTo(-16, 14); ctx.lineTo(16, 14); ctx.lineTo(5, -10); ctx.closePath();
      ctx.fillStyle = "rgba(241,245,249,0.86)"; ctx.fill();
      ctx.strokeStyle = "#334155"; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-14, 12); ctx.lineTo(14, 12); ctx.lineTo(10, 0); ctx.closePath();
      ctx.fillStyle = liquidCol; ctx.fill();
    });
  }
  function drawGearBadge(ctx, x, y, col, teeth) {
    drawShadowBox(ctx, x, y, () => {
      ctx.fillStyle = col;
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 2;
      for (let i = 0; i < teeth; i++) {
        ctx.save();
        ctx.rotate((i / teeth) * Math.PI * 2);
        ctx.fillRect(-4, -22, 8, 8);
        ctx.restore();
      }
      ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#1e293b";
      ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
    });
  }
  function drawCup(ctx, x, y, visible) {
    if (!visible) return;
    drawShadowBox(ctx, x, y, () => {
      ctx.fillStyle = "#fffbeb";
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(-11, -9, 22, 20, [2, 2, 8, 8]); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(13, 0, 5, -Math.PI / 2, Math.PI / 2); ctx.stroke();
      ctx.fillStyle = "#92400e";
      ctx.fillRect(-8, -7, 16, 4);
    });
  }
  function drawSunBadge(ctx, x, y, col, rays) {
    drawShadowBox(ctx, x, y, () => {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
      if (rays) {
        ctx.strokeStyle = "#fef08a"; ctx.lineWidth = 3;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          ctx.beginPath(); ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 18); ctx.lineTo(Math.cos(a) * 25, Math.sin(a) * 25); ctx.stroke();
        }
      }
    });
  }
  function drawWaterCan(ctx, x, y, col) {
    drawShadowBox(ctx, x, y, () => {
      ctx.fillStyle = col;
      ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 2;
      ctx.fillRect(-12, -8, 22, 20); ctx.strokeRect(-12, -8, 22, 20);
      ctx.beginPath(); ctx.moveTo(10, 4); ctx.lineTo(24, -10); ctx.lineTo(27, -6); ctx.lineTo(10, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(-10, -2, 8, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
    });
  }
  function drawFlower(ctx, x, y, petalCol) {
    drawShadowBox(ctx, x, y, () => {
      ctx.strokeStyle = "#15803d"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, 18); ctx.stroke();
      ctx.fillStyle = petalCol;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        ctx.beginPath(); ctx.arc(Math.cos(a) * 9, Math.sin(a) * 9 - 2, 7, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = "#fef08a";
      ctx.beginPath(); ctx.arc(0, -2, 6, 0, Math.PI * 2); ctx.fill();
    });
  }
  function drawButterfly(ctx, x, y, col, visible) {
    if (!visible) return;
    drawShadowBox(ctx, x, y, () => {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(-8, -3, 9, 6, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(8, -3, 9, 6, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(-1.5, -10, 3, 18);
    });
  }

  function mountSpotDiff({ container, level = 1, getStars, getMagnifiers, onUseMagnifier, onWin, onFail }) {
    const theme = DIFF_THEMES[(level - 1) % DIFF_THEMES.length];
    const diffCount = Math.min(theme.items.length, 4 + Math.min(3, level));
    const activeItems = [...theme.items].sort(() => Math.random() - 0.5);
    const diffTargets = new Set(activeItems.slice(0, diffCount).map(it => it.id));
    const foundIds = new Set();
    let mistakes = 0;
    const maxMistakes = 6;
    let missMark = null;
    let ended = false;
    let magPulseId = null;

    const bgImg = new Image();
    let imgReady = false;
    bgImg.onload = () => { imgReady = true; redrawBoth(); };
    bgImg.src = theme.bg;

    const magBtnLabel = () => {
      const mc = getMagnifiers ? getMagnifiers() : 0;
      return "🔍 " + (mc > 0 ? t("使用放大镜（剩余 {count}）", { count: mc }) : t("2★ 揭示一处差异"));
    };
    const canUseHint = () => {
      const mc = getMagnifiers ? getMagnifiers() : 0;
      const sc = getStars ? getStars() : 0;
      return mc > 0 || sc >= 2;
    };

    function renderUI() {
      container.innerHTML =
        '<div class="goal-card"><b>🔍 ' + t(theme.title) + '</b><p>' + t("对比上下/左右两幅画面，直接点击图片中的 {diffs} 处不同（最多容错 {max} 次）。", { diffs: diffCount, max: maxMistakes }) + '</p></div>' +
        '<div class="diff-toolbar">' +
          '<button id="diff-use-mag" class="item-choice" ' + (!canUseHint() || ended ? "disabled" : "") + '>' + magBtnLabel() + '</button>' +
          '<span id="diff-progress-badge" class="perk-chip">' + t("已找出 {found}/{total} · 失误 {err}/{max}", { found: foundIds.size, total: diffCount, err: mistakes, max: maxMistakes }) + '</span>' +
        '</div>' +
        '<div class="diff-photo-grid">' +
          '<div class="diff-photo-card"><span>A · ' + t("原图对照") + '</span><canvas id="diff-canvas-a" width="640" height="400"></canvas></div>' +
          '<div class="diff-photo-card"><span>B · ' + t("异常画面") + '</span><canvas id="diff-canvas-b" width="640" height="400"></canvas></div>' +
        '</div>' +
        '<p id="diff-status" class="progress-copy"></p>';

      const cA = container.querySelector("#diff-canvas-a");
      const cB = container.querySelector("#diff-canvas-b");
      const handleTap = (canvas, ev) => {
        if (ended) return;
        const rect = canvas.getBoundingClientRect();
        const x = ((ev.clientX - rect.left) / rect.width) * 640;
        const y = ((ev.clientY - rect.top) / rect.height) * 400;
        const hit = activeItems.find(it => diffTargets.has(it.id) && !foundIds.has(it.id) && Math.hypot(it.x - x, it.y - y) <= (it.r + 12));
        if (hit) {
          sfx("assemble");
          foundIds.add(hit.id);
          magPulseId = null;
          updateBadge();
          container.querySelector("#diff-status").textContent = t("眼力真准！找出差异（{found}/{total}）。", { found: foundIds.size, total: diffCount });
          redrawBoth();
          if (foundIds.size >= diffCount) {
            ended = true;
            onWin?.(2 + Math.min(3, Math.floor(level / 2)));
          }
        } else {
          sfx("error");
          mistakes++;
          missMark = { x, y };
          updateBadge();
          redrawBoth();
          setTimeout(() => { missMark = null; redrawBoth(); }, 450);
          if (mistakes >= maxMistakes) {
            ended = true;
            container.querySelector("#diff-status").textContent = t("失误次数已达上限，点击右上重试本关或用星跳过。");
            onFail?.();
          } else {
            container.querySelector("#diff-status").textContent = t("这里两张图一模一样，再仔细对照（还剩 {left} 次容错）。", { left: maxMistakes - mistakes });
          }
        }
      };
      [cA, cB].forEach(cv => cv.addEventListener("pointerup", (ev) => handleTap(cv, ev)));
      container.querySelector("#diff-use-mag")?.addEventListener("click", () => {
        if (ended || !canUseHint()) return;
        const nextTarget = activeItems.find(it => diffTargets.has(it.id) && !foundIds.has(it.id));
        if (!nextTarget) return;
        if (!onUseMagnifier?.()) return;
        sfx("assemble");
        magPulseId = nextTarget.id;
        foundIds.add(nextTarget.id);
        updateBadge();
        container.querySelector("#diff-status").textContent = t("已圈出差异处（{found}/{total}）！", { found: foundIds.size, total: diffCount });
        const magBtn = container.querySelector("#diff-use-mag");
        if (magBtn) {
          magBtn.textContent = magBtnLabel();
          magBtn.disabled = !canUseHint();
        }
        redrawBoth();
        if (foundIds.size >= diffCount) {
          ended = true;
          onWin?.(2 + Math.min(3, Math.floor(level / 2)));
        }
      });
      redrawBoth();
    }

    function updateBadge() {
      const b = container.querySelector("#diff-progress-badge");
      if (b) b.textContent = t("已找出 {found}/{total} · 失误 {err}/{max}", { found: foundIds.size, total: diffCount, err: mistakes, max: maxMistakes });
    }

    function drawFrame(canvas, isDiffSide) {
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, 640, 400);
      if (imgReady) {
        ctx.drawImage(bgImg, 0, 0, 640, 400);
      } else {
        const g = ctx.createLinearGradient(0, 0, 0, 400);
        g.addColorStop(0, theme.grad[0]); g.addColorStop(0.6, theme.grad[1]); g.addColorStop(1, theme.grad[2]);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 640, 400);
      }
      activeItems.forEach(it => {
        const useB = isDiffSide && diffTargets.has(it.id);
        it.draw(ctx, it.x, it.y, ...(useB ? it.argsB : it.argsA));
        if (foundIds.has(it.id)) {
          ctx.save();
          ctx.strokeStyle = it.id === magPulseId ? "#facc15" : "#22c55e";
          ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
      });
      if (missMark) {
        ctx.save();
        ctx.strokeStyle = "#f43f5e";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(missMark.x - 12, missMark.y - 12); ctx.lineTo(missMark.x + 12, missMark.y + 12);
        ctx.moveTo(missMark.x + 12, missMark.y - 12); ctx.lineTo(missMark.x - 12, missMark.y + 12);
        ctx.stroke();
        ctx.restore();
      }
    }

    function redrawBoth() {
      drawFrame(container.querySelector("#diff-canvas-a"), false);
      drawFrame(container.querySelector("#diff-canvas-b"), true);
    }

    renderUI();
    return { refreshLang: renderUI };
  }

  /* ===================== 2. 异形多格工具箱收纳 ===================== */
  const PIECE_SHAPES = {
    S1: { name: "能量螺丝", emoji: "🔩", color: "#94a3b8", cells: [[0, 0]] },
    I2: { name: "电池组", emoji: "🔋", color: "#22c55e", synergy: "power", cells: [[0, 0], [0, 1]] },
    I3: { name: "伸缩天线", emoji: "📡", color: "#38bdf8", synergy: "core", cells: [[0, 0], [0, 1], [0, 2]] },
    O4: { name: "反应堆核", emoji: "⚛️", color: "#a855f7", synergy: "core", cells: [[0, 0], [0, 1], [1, 0], [1, 1]] },
    L3: { name: "机械臂", emoji: "🦾", color: "#f59e0b", cells: [[0, 0], [1, 0], [1, 1]] },
    L4: { name: "曲柄支架", emoji: "📐", color: "#f97316", cells: [[0, 0], [1, 0], [2, 0], [2, 1]] },
    T4: { name: "散热阀", emoji: "⚙️", color: "#ec4899", cells: [[0, 0], [0, 1], [0, 2], [1, 1]] },
    Z4: { name: "弯导线", emoji: "⚡", color: "#eab308", cells: [[0, 0], [0, 1], [1, 1], [1, 2]] }
  };

  // 每关由已知无重叠满填划分构造，100% 保证可严丝合缝放满
  const PACKING_LEVELS = [
    {
      rows: 4, cols: 4, blocked: [0, 3],
      pieces: ["O4", "I2", "L4", "L3", "S1"]
    },
    {
      rows: 4, cols: 5, blocked: [0, 4, 17],
      pieces: ["I3", "L4", "T4", "I2", "L3", "S1"]
    },
    {
      rows: 5, cols: 5, blocked: [0, 4, 12, 20, 24],
      pieces: ["I3", "O4", "L3", "I2", "Z4", "L3", "S1"]
    },
    {
      rows: 5, cols: 6, blocked: [0, 5, 14, 15, 24, 29],
      pieces: ["I3", "O4", "I2", "Z4", "Z4", "Z4", "L3"]
    }
  ];

  function rotateShape(cells, rot) {
    let cur = cells.map(([r, c]) => [r, c]);
    for (let step = 0; step < (rot % 4); step++) {
      cur = cur.map(([r, c]) => [c, -r]);
    }
    const minR = Math.min(...cur.map(x => x[0]));
    const minC = Math.min(...cur.map(x => x[1]));
    return cur.map(([r, c]) => [r - minR, c - minC]);
  }

  function mountPackingPuzzle({ container, level = 1, onWin }) {
    const cfg = PACKING_LEVELS[(level - 1) % PACKING_LEVELS.length];
    const totalOpen = cfg.rows * cfg.cols - cfg.blocked.length;
    const blockedSet = new Set(cfg.blocked);
    const pieces = cfg.pieces.map((shapeKey, idx) => ({
      uid: idx,
      shapeKey,
      ...PIECE_SHAPES[shapeKey],
      rot: 0,
      placedCells: null
    }));
    const boardOwner = new Map(); // cellIdx -> pieceUid
    let selectedUid = pieces[0].uid;
    let statusState = { key: "选一个零件点空格放入；点已放零件可拎起调整。", params: null };
    let completed = false;

    function getAbsoluteCells(piece, anchorIdx) {
      const ar = Math.floor(anchorIdx / cfg.cols);
      const ac = anchorIdx % cfg.cols;
      const shape = rotateShape(piece.cells, piece.rot);
      const result = [];
      for (const [dr, dc] of shape) {
        const nr = ar + dr, nc = ac + dc;
        if (nr < 0 || nr >= cfg.rows || nc < 0 || nc >= cfg.cols) return null;
        const idx = nr * cfg.cols + nc;
        if (blockedSet.has(idx) || boardOwner.has(idx)) return null;
        result.push(idx);
      }
      return result;
    }

    function checkSynergy() {
      const powerPieces = pieces.filter(p => p.synergy === "power" && p.placedCells);
      const corePieces = pieces.filter(p => p.synergy === "core" && p.placedCells);
      for (const pp of powerPieces) {
        for (const c1 of pp.placedCells) {
          const r1 = Math.floor(c1 / cfg.cols), k1 = c1 % cfg.cols;
          for (const cp of corePieces) {
            for (const c2 of cp.placedCells) {
              const r2 = Math.floor(c2 / cfg.cols), k2 = c2 % cfg.cols;
              if (Math.abs(r1 - r2) + Math.abs(k1 - k2) === 1) return true;
            }
          }
        }
      }
      return false;
    }

    function renderMiniShape(piece) {
      const shape = rotateShape(piece.cells, piece.rot);
      const maxR = Math.max(...shape.map(x => x[0])) + 1;
      const maxC = Math.max(...shape.map(x => x[1])) + 1;
      const set = new Set(shape.map(([r, c]) => `${r},${c}`));
      let html = '<span class="pack-mini" style="grid-template-columns:repeat(' + maxC + ',8px)">';
      for (let r = 0; r < maxR; r++) {
        for (let c = 0; c < maxC; c++) {
          html += '<i style="background:' + (set.has(`${r},${c}`) ? piece.color : "transparent") + '"></i>';
        }
      }
      return html + '</span>';
    }

    function render() {
      const synergy = checkSynergy();
      const placedCount = pieces.filter(p => p.placedCells).length;
      const gridCells = Array.from({ length: cfg.rows * cfg.cols }, (_, idx) => {
        if (blockedSet.has(idx)) return '<span class="pack-cell blocked">×</span>';
        const uid = boardOwner.get(idx);
        const owner = uid !== undefined ? pieces[uid] : null;
        return '<button class="pack-cell ' + (owner ? "packed" : "") + '" data-cell="' + idx + '" style="' + (owner ? ("background:" + owner.color + "33;border-color:" + owner.color) : "") + '" ' + (completed ? "disabled" : "") + '>' + (owner ? owner.emoji : "") + '</button>';
      }).join("");

      const trayHtml = pieces.filter(p => !p.placedCells).map(p =>
        '<button class="tray-part poly-part ' + (selectedUid === p.uid ? "is-selected" : "") + '" data-piece="' + p.uid + '" ' + (completed ? "disabled" : "") + '>' +
          renderMiniShape(p) +
          '<div><b>' + p.emoji + ' ' + t(p.name) + '</b><small>' + (p.synergy === "power" ? t("邻接核心触发联动") : p.synergy === "core" ? t("能源核心") : t("点击选定/再点旋转")) + '</small></div>' +
        '</button>'
      ).join("");

      container.innerHTML =
        '<div class="goal-card"><b>🧰 ' + t("异形工具箱整理 ({rows}×{cols})", { rows: cfg.rows, cols: cfg.cols }) + '</b><p>' + t("将所有异形配件旋转拼接并塞满空格。点已放配件可拎起重摆！") + '</p>' +
        '<div class="diff-toolbar">' +
          '<button id="poly-rotate" class="item-choice" ' + (completed ? "disabled" : "") + '>↻ ' + t("旋转 90°") + '</button>' +
          '<button id="poly-clear" class="item-choice" ' + (completed || !boardOwner.size ? "disabled" : "") + '>🧹 ' + t("清空重摆") + '</button>' +
          (synergy ? '<span class="perk-chip">✨ ' + t("能量相邻联动达成！额外 +1 策略卡") + '</span>' : "") +
        '</div></div>' +
        '<div class="pack-grid poly-grid" style="grid-template-columns:repeat(' + cfg.cols + ',1fr)">' + gridCells + '</div>' +
        '<div class="part-tray">' + (trayHtml || '<p class="progress-copy">' + t("全部配件已装入！") + '</p>') + '</div>' +
        '<p id="pack-status" class="progress-copy">' + t("已放 {placed}/{total} · 格数 {cells}/{open}", { placed: placedCount, total: pieces.length, cells: boardOwner.size, open: totalOpen }) + (statusState ? " · " + t(statusState.key, statusState.params || {}) : "") + '</p>';

      container.querySelector("#poly-rotate")?.addEventListener("click", () => {
        if (completed) return;
        const p = pieces.find(x => x.uid === selectedUid && !x.placedCells);
        if (!p) return;
        sfx("click");
        p.rot = (p.rot + 1) % 4;
        render();
      });
      container.querySelector("#poly-clear")?.addEventListener("click", () => {
        if (completed) return;
        sfx("click");
        boardOwner.clear();
        pieces.forEach(p => { p.placedCells = null; });
        selectedUid = pieces[0].uid;
        statusState = { key: "已清空工具箱，可重新摆拼。" };
        render();
      });
      container.querySelectorAll("[data-piece]").forEach(btn => btn.onclick = () => {
        if (completed) return;
        const uid = Number(btn.dataset.piece);
        sfx("click");
        if (selectedUid === uid) {
          pieces[uid].rot = (pieces[uid].rot + 1) % 4;
        } else {
          selectedUid = uid;
        }
        render();
      });
      container.querySelectorAll("[data-cell]").forEach(btn => btn.onclick = () => {
        if (completed) return;
        const idx = Number(btn.dataset.cell);
        if (boardOwner.has(idx)) {
          // Pick already-placed piece back up to adjust freely!
          const uid = boardOwner.get(idx);
          const owned = pieces[uid];
          sfx("unlatch");
          owned.placedCells.forEach(c => boardOwner.delete(c));
          owned.placedCells = null;
          selectedUid = uid;
          statusState = { key: "已拎起「{name}」，可旋转后重放。", params: { name: t(owned.name) } };
          render();
          return;
        }
        const piece = pieces.find(x => x.uid === selectedUid && !x.placedCells) || pieces.find(x => !x.placedCells);
        if (!piece) return;
        const cells = getAbsoluteCells(piece, idx);
        if (!cells) {
          sfx("error");
          statusState = { key: "这里放不下，请点「旋转 90°」或换一个位置。" };
          render();
          return;
        }
        sfx("assemble");
        cells.forEach(c => boardOwner.set(c, piece.uid));
        piece.placedCells = cells;
        const nextFree = pieces.find(x => !x.placedCells);
        selectedUid = nextFree ? nextFree.uid : null;
        statusState = { key: "已稳稳装入「{name}」！", params: { name: t(piece.name) } };
        render();
        if (boardOwner.size === totalOpen) {
          completed = true;
          onWin?.({ reward: 3 + Math.floor(level / 2), synergyBonus: checkSynergy() });
        }
      });
    }

    render();
    return { refreshLang: render };
  }

  /* ===================== 3. 同色不交叉配电箱（Flow Free 连线） ===================== */
  const FLOW_COLORS = [
    { id: "red", icon: "⚡", color: "#fb7185", glow: "rgba(251,113,133,0.5)", label: "主供电" },
    { id: "blue", icon: "🔋", color: "#38bdf8", glow: "rgba(56,189,248,0.5)", label: "护盾总线" },
    { id: "amber", icon: "🔥", color: "#fbbf24", glow: "rgba(251,191,36,0.5)", label: "热能稳压" },
    { id: "purple", icon: "🧲", color: "#c084fc", glow: "rgba(192,132,252,0.5)", label: "引力稳频" },
    { id: "green", icon: "🌿", color: "#4ade80", glow: "rgba(74,222,128,0.5)", label: "生机回路" }
  ];

  // 4 套经过完全不交叉与满格划分验证的电路棋盘（前期 5x5 四色，后期 6x6 五色）
  const FLOW_PUZZLES = [
    {
      size: 5,
      paths: {
        red: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [1, 4], [2, 4], [3, 4]],
        blue: [[1, 0], [2, 0], [3, 0], [4, 0], [4, 1], [4, 2], [4, 3], [4, 4]],
        amber: [[1, 3], [1, 2], [1, 1], [2, 1], [3, 1], [3, 2]],
        purple: [[2, 2], [2, 3], [3, 3]]
      }
    },
    {
      size: 5,
      paths: {
        red: [[0, 2], [0, 1], [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [4, 1], [4, 2]],
        blue: [[0, 3], [0, 4], [1, 4], [2, 4], [3, 4], [4, 4], [4, 3]],
        amber: [[2, 2], [1, 2], [1, 3], [2, 3], [3, 3]],
        purple: [[1, 1], [2, 1], [3, 1], [3, 2]]
      }
    },
    {
      size: 6,
      paths: {
        red: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [1, 5], [2, 5]],
        blue: [[1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [5, 1], [5, 2], [5, 3], [5, 4], [5, 5]],
        amber: [[1, 1], [1, 2], [1, 3], [1, 4], [2, 4], [3, 4]],
        purple: [[2, 2], [2, 1], [3, 1], [4, 1], [4, 2], [4, 3], [4, 4], [4, 5], [3, 5]],
        green: [[2, 3], [3, 3], [3, 2]]
      }
    },
    {
      size: 6,
      paths: {
        red: [[0, 3], [0, 2], [0, 1], [0, 0], [1, 0], [2, 0], [3, 0]],
        blue: [[0, 4], [0, 5], [1, 5], [2, 5], [3, 5], [4, 5], [5, 5], [5, 4]],
        amber: [[4, 0], [5, 0], [5, 1], [5, 2], [5, 3], [4, 3], [4, 4]],
        purple: [[1, 1], [1, 2], [1, 3], [1, 4], [2, 4], [3, 4]],
        green: [[2, 1], [3, 1], [4, 1], [4, 2], [3, 2], [2, 2], [2, 3], [3, 3]]
      }
    }
  ];

  function mountFaultWiring({
    container,
    level = 1,
    repairKitCount = 0,
    getStars,
    hasShield = false,
    hasFlame = false,
    onFixed,
    onBypass,
    onUseShield,
    onUseFlame,
    onUseRepairKit
  }) {
    const pool = level >= 3 ? [2, 3, 0, 1] : [0, 1, 2, 3];
    const puzzleIdx = pool[(Math.max(1, level) - 1) % pool.length];
    const puzzle = FLOW_PUZZLES[puzzleIdx];
    const N = puzzle.size;
    const colorIds = Object.keys(puzzle.paths);
    const channels = colorIds.map((id) => FLOW_COLORS.find((c) => c.id === id));
    const endpoints = {}; // colorId -> [start, end]
    const endpointMap = new Map(); // "r,c" -> colorId
    colorIds.forEach((cid) => {
      const sol = puzzle.paths[cid];
      const a = sol[0], b = sol[sol.length - 1];
      endpoints[cid] = [a, b];
      endpointMap.set(`${a[0]},${a[1]}`, cid);
      endpointMap.set(`${b[0]},${b[1]}`, cid);
    });

    const userPaths = {}; // colorId -> [[r,c], ...]
    colorIds.forEach((cid) => { userPaths[cid] = []; });
    const sparks = [];
    let resolved = false;
    let activeColor = null;
    let statusState = { key: "按住色块沿格子拖动连线（线路绝对不能交叉或重叠！）" };
    let raf = 0;
    let hintUsed = false;

    const CELL = N === 5 ? 58 : 49;
    const PAD = 18;
    const W = PAD * 2 + N * CELL;
    const H = PAD * 2 + N * CELL;

    const keyOf = (r, c) => `${r},${c}`;
    const sameCell = (a, b) => a && b && a[0] === b[0] && a[1] === b[1];

    const isColorComplete = (cid) => {
      const path = userPaths[cid];
      if (!path || path.length < 2) return false;
      const [a, b] = endpoints[cid];
      return (sameCell(path[0], a) && sameCell(path[path.length - 1], b)) ||
        (sameCell(path[0], b) && sameCell(path[path.length - 1], a));
    };

    const getCellOwner = (r, c) => {
      const k = keyOf(r, c);
      if (endpointMap.has(k)) return { type: "endpoint", colorId: endpointMap.get(k) };
      for (const cid of colorIds) {
        if (userPaths[cid].some(([pr, pc]) => pr === r && pc === c)) {
          return { type: "wire", colorId: cid };
        }
      }
      return null;
    };

    const cellCenter = (r, c) => ({
      x: PAD + c * CELL + CELL / 2,
      y: PAD + r * CELL + CELL / 2
    });

    const spawnSparks = (r, c, color, count = 12) => {
      const pt = cellCenter(r, c);
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const spd = 1.1 + Math.random() * 2.2;
        sparks.push({ x: pt.x, y: pt.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, life: 1, color });
      }
    };

    const canRepairNow = () => repairKitCount > 0 || (getStars ? getStars() >= 2 : false);
    const repairLabel = () => "🧰 " + (repairKitCount > 0 ? t("使用维修包（剩余 {count}）", { count: repairKitCount }) : t("2★ 应急一键抢修"));

    function updateDOM() {
      const doneCount = colorIds.filter(isColorComplete).length;
      const voltPct = resolved ? 100 : Math.round((doneCount / colorIds.length) * 100);
      const pctEl = container.querySelector("#fault-volt-pct");
      const fillEl = container.querySelector("#fault-volt-fill");
      const msgEl = container.querySelector("#fault-hint-msg");
      if (pctEl) pctEl.textContent = `${voltPct}%`;
      if (fillEl) fillEl.style.width = `${voltPct}%`;
      if (msgEl) msgEl.textContent = t(statusState.key, statusState.params);
      container.querySelectorAll(".fault-action-btn").forEach((b) => {
        b.disabled = resolved || (b.id === "use-repair-kit" && !canRepairNow()) || (b.id === "flow-ad-hint" && hintUsed);
      });
    }

    function checkWin() {
      if (colorIds.every(isColorComplete)) {
        resolved = true;
        activeColor = null;
        sfx("victory");
        statusState = { key: "⚡ 回路零交叉满载通电！浮岛 +10%，外星舰已被能量冲击逼退 1 步！" };
        updateDOM();
        onFixed?.();
      } else {
        updateDOM();
      }
    }

    container.innerHTML =
      '<div class="fault-wire-wrap">' +
        '<div class="fault-voltage-head"><span>⚡ ' + t("不交叉连线配电箱 ({n}×{n})", { n: N }) + '</span><b id="fault-volt-pct">0%</b></div>' +
        '<div class="fault-voltage-bar"><span id="fault-volt-fill" style="width:0%"></span></div>' +
        '<canvas id="fault-wire-canvas" class="fault-wire-canvas flow-canvas" width="' + W + '" height="' + H + '"></canvas>' +
        '<p id="fault-hint-msg" class="fault-hint-line">' + t(statusState.key) + '</p>' +
        '<div class="diff-toolbar" style="justify-content:center;margin-top:8px">' +
          '<button id="flow-clear-btn" class="item-choice fault-action-btn">🧹 ' + t("清空重连") + '</button>' +
          '<button id="flow-ad-hint" class="item-choice fault-action-btn">🎬 ' + t("看广告提示一条线") + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="diff-toolbar">' +
        (hasShield ? '<button id="use-shield-guard" class="item-choice fault-action-btn">🛡️ ' + t("护盾卡免疫故障 (+10%护岛 退敌1步)") + '</button>' : '') +
        (hasFlame ? '<button id="use-flame-fan" class="item-choice fault-action-btn">🔥 ' + t("喷火扇烧穿故障 (+10%护岛 退敌1步)") + '</button>' : '') +
        '<button id="use-repair-kit" class="item-choice fault-action-btn" ' + (canRepairNow() ? '' : 'disabled') + '>' + repairLabel() + '</button>' +
        '<button id="bypass" class="item-choice fault-action-btn">' + t("绕过：拿零件（外星舰提前逼近 1 步）") + '</button>' +
      '</div>';

    const canvas = container.querySelector("#fault-wire-canvas");
    const ctx = canvas.getContext("2d");

    const pointToGrid = (e) => {
      const rect = canvas.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / Math.max(1, rect.width)) * W;
      const py = ((e.clientY - rect.top) / Math.max(1, rect.height)) * H;
      const c = Math.floor((px - PAD) / CELL);
      const r = Math.floor((py - PAD) / CELL);
      if (r < 0 || r >= N || c < 0 || c >= N) return null;
      return [r, c];
    };

    const advanceFlowTo = (r, c) => {
      if (!activeColor || resolved) return;
      const path = userPaths[activeColor];
      if (!path.length) return;
      const tip = path[path.length - 1];
      if (tip[0] === r && tip[1] === c) return;

      // Smooth backtracking when dragging back onto previous cell
      if (path.length >= 2 && sameCell(path[path.length - 2], [r, c])) {
        path.pop();
        sfx("click");
        updateDOM();
        return;
      }

      // Only allow 1-step orthogonal step
      if (Math.abs(tip[0] - r) + Math.abs(tip[1] - c) !== 1) return;

      // Once active path has reached its target endpoint, stop extending further
      if (isColorComplete(activeColor)) return;

      const owner = getCellOwner(r, c);
      if (owner && owner.colorId !== activeColor) {
        sfx("error");
        spawnSparks(r, c, "#f43f5e", 10);
        statusState = { key: "线路不能交叉！请绕开其他颜色或清空重连。" };
        updateDOM();
        return;
      }
      if (owner && owner.colorId === activeColor && owner.type === "wire") {
        // Trim own loop back to touched cell
        const idx = path.findIndex((cell) => sameCell(cell, [r, c]));
        if (idx >= 0) path.splice(idx + 1);
        updateDOM();
        return;
      }

      path.push([r, c]);
      const chMeta = FLOW_COLORS.find((x) => x.id === activeColor);
      if (isColorComplete(activeColor)) {
        sfx("assemble");
        spawnSparks(r, c, chMeta.color, 16);
        statusState = { key: "已接通「{label}」！继续连接其余颜色。", params: { label: t(chMeta.label) } };
        checkWin();
      } else {
        sfx("click");
        updateDOM();
      }
    };

    canvas.addEventListener("pointerdown", (e) => {
      if (resolved) return;
      const cell = pointToGrid(e);
      if (!cell) return;
      const [r, c] = cell;
      const k = keyOf(r, c);
      if (endpointMap.has(k)) {
        activeColor = endpointMap.get(k);
        userPaths[activeColor] = [[r, c]];
        canvas.setPointerCapture?.(e.pointerId);
        sfx("click");
        updateDOM();
        return;
      }
      // Continue dragging from tail of an unfinished wire if touched
      for (const cid of colorIds) {
        const path = userPaths[cid];
        const idx = path.findIndex((p) => p[0] === r && p[1] === c);
        if (idx >= 0) {
          activeColor = cid;
          path.splice(idx + 1);
          canvas.setPointerCapture?.(e.pointerId);
          sfx("click");
          updateDOM();
          return;
        }
      }
    });

    canvas.addEventListener("pointermove", (e) => {
      if (!activeColor || resolved) return;
      const cell = pointToGrid(e);
      if (cell) advanceFlowTo(cell[0], cell[1]);
    });

    const endDrag = () => { activeColor = null; };
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);

    container.querySelector("#flow-clear-btn")?.addEventListener("click", () => {
      if (resolved) return;
      sfx("click");
      colorIds.forEach((cid) => { userPaths[cid] = []; });
      statusState = { key: "已清空配电线，请重新连接不交叉电路。" };
      updateDOM();
    });

    container.querySelector("#flow-ad-hint")?.addEventListener("click", async () => {
      if (resolved || hintUsed) return;
      const btn = container.querySelector("#flow-ad-hint");
      if (btn) btn.disabled = true;
      const res = await window.SDK_MANAGER?.requestRewardedAd?.();
      if (!res?.rewarded) {
        statusState = { key: "广告未完成，暂未获得提示线。" };
        updateDOM();
        return;
      }
      hintUsed = true;
      const targetCid = colorIds.find((cid) => !isColorComplete(cid)) || colorIds[0];
      const solPath = puzzle.paths[targetCid];
      const solSet = new Set(solPath.map(([r, c]) => keyOf(r, c)));
      // Clear any other partial wire colliding with this exact solution route
      colorIds.forEach((cid) => {
        if (cid !== targetCid && userPaths[cid].some(([r, c]) => solSet.has(keyOf(r, c)))) {
          userPaths[cid] = [];
        }
      });
      userPaths[targetCid] = solPath.map(([r, c]) => [r, c]);
      const chMeta = FLOW_COLORS.find((x) => x.id === targetCid);
      spawnSparks(solPath[solPath.length - 1][0], solPath[solPath.length - 1][1], chMeta.color, 18);
      sfx("victory");
      statusState = { key: "✨ 提示已自动连通「{label}」！", params: { label: t(chMeta.label) } };
      checkWin();
    });

    const forceResolveAll = (msg) => {
      colorIds.forEach((cid) => { userPaths[cid] = puzzle.paths[cid].map(([r, c]) => [r, c]); });
      resolved = true;
      if (msg) statusState = msg;
      updateDOM();
    };
    container.querySelector("#use-shield-guard")?.addEventListener("click", () => {
      if (!resolved) forceResolveAll(onUseShield?.());
    });
    container.querySelector("#use-flame-fan")?.addEventListener("click", () => {
      if (!resolved) forceResolveAll(onUseFlame?.());
    });
    container.querySelector("#use-repair-kit")?.addEventListener("click", () => {
      if (!resolved && canRepairNow()) forceResolveAll(onUseRepairKit?.());
    });
    container.querySelector("#bypass")?.addEventListener("click", () => {
      if (resolved) return;
      resolved = true;
      const msg = onBypass?.();
      if (msg) statusState = msg;
      updateDOM();
    });

    const drawFrame = (now) => {
      if (!canvas.isConnected) return;
      raf = requestAnimationFrame(drawFrame);
      const tSec = now * 0.001;
      ctx.clearRect(0, 0, W, H);

      // Draw grid cells
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          const x = PAD + c * CELL, y = PAD + r * CELL;
          const owner = getCellOwner(r, c);
          ctx.fillStyle = owner ? "rgba(30, 58, 95, 0.55)" : "rgba(15, 30, 54, 0.8)";
          ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.roundRect(x + 2, y + 2, CELL - 4, CELL - 4, 8);
          ctx.fill();
          ctx.stroke();
        }
      }

      // Draw orthogonal flow pipes
      for (const cid of colorIds) {
        const path = userPaths[cid];
        if (!path || path.length < 2) continue;
        const meta = FLOW_COLORS.find((x) => x.id === cid);
        ctx.save();
        ctx.strokeStyle = meta.color;
        ctx.shadowColor = meta.glow;
        ctx.shadowBlur = isColorComplete(cid) ? 14 : 7;
        ctx.lineWidth = Math.round(CELL * 0.34);
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        path.forEach(([r, c], i) => {
          const pt = cellCenter(r, c);
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "rgba(255,255,255,0.68)";
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
      }

      // Draw glowing terminal nodes
      channels.forEach((meta) => {
        endpoints[meta.id].forEach(([r, c]) => {
          const pt = cellCenter(r, c);
          const done = isColorComplete(meta.id);
          const rad = Math.round(CELL * 0.34);
          ctx.save();
          ctx.fillStyle = done ? meta.color : "#1e293b";
          ctx.strokeStyle = meta.color;
          ctx.lineWidth = done ? 3.5 : 2.5;
          ctx.shadowColor = meta.glow;
          ctx.shadowBlur = done || activeColor === meta.id ? 14 : 6;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, rad, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.shadowBlur = 0;
          ctx.font = `${Math.round(CELL * 0.36)}px sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(meta.icon, pt.x, pt.y + 1);
          ctx.restore();
        });
      });

      // Sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx; s.y += s.vy; s.life -= 0.045;
        if (s.life <= 0) { sparks.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = s.life;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Subtle pulse ring on endpoint
      if (!resolved && activeColor) {
        const pair = endpoints[activeColor];
        pair.forEach(([r, c]) => {
          const pt = cellCenter(r, c);
          const meta = FLOW_COLORS.find((x) => x.id === activeColor);
          ctx.save();
          ctx.strokeStyle = meta.color;
          ctx.globalAlpha = 0.4 + 0.3 * Math.sin(tSec * 6);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, Math.round(CELL * 0.43), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        });
      }
    };
    raf = requestAnimationFrame(drawFrame);

    return {
      refreshLang() {
        const head = container.querySelector(".fault-voltage-head span");
        if (head) head.textContent = "⚡ " + t("不交叉连线配电箱 ({n}×{n})", { n: N });
        const clr = container.querySelector("#flow-clear-btn");
        if (clr) clr.textContent = "🧹 " + t("清空重连");
        const ad = container.querySelector("#flow-ad-hint");
        if (ad) ad.textContent = "🎬 " + t("看广告提示一条线");
        const sBtn = container.querySelector("#use-shield-guard");
        if (sBtn) sBtn.textContent = "🛡️ " + t("护盾卡免疫故障 (+10%护岛 退敌1步)");
        const fBtn = container.querySelector("#use-flame-fan");
        if (fBtn) fBtn.textContent = "🔥 " + t("喷火扇烧穿故障 (+10%护岛 退敌1步)");
        const rBtn = container.querySelector("#use-repair-kit");
        if (rBtn) rBtn.textContent = repairLabel();
        const bBtn = container.querySelector("#bypass");
        if (bBtn) bBtn.textContent = t("绕过：拿零件（外星舰提前逼近 1 步）");
        updateDOM();
      },
      dispose() {
        cancelAnimationFrame(raf);
      }
    };
  }

  /* ===================== 4. 目标收集连锁三消 ===================== */
  function mountMatchThree({ container, level = 1, onWin }) {
    const size = 6;
    const pool = ["🔋", "💡", "📻", "⚙️", "💠"];
    const targetA = pool[(level - 1) % pool.length];
    const targetB = pool[(level + 1) % pool.length];
    const goalA = 4 + Math.min(5, level);
    const goalB = 4 + Math.min(5, level);
    const collected = { [targetA]: 0, [targetB]: 0 };
    let movesLeft = 11 + Math.min(3, Math.floor(level / 2));
    let first = null;
    let completed = false;
    let adUsed = false;
    let statusState = { key: "收集上方两种目标零件，触发 4 连可横扫并赚步数！", params: null };
    const grid = Array.from({ length: size * size }, () => pool[Math.floor(Math.random() * pool.length)]);

    const findMatchInfo = () => {
      const matched = new Set();
      const bonusRows = new Set();
      for (let y = 0; y < size; y++) {
        let x = 0;
        while (x < size) {
          let run = 1;
          while (x + run < size && grid[y * size + x + run] === grid[y * size + x]) run++;
          if (run >= 3) {
            for (let k = 0; k < run; k++) matched.add(y * size + x + k);
            if (run >= 4) bonusRows.add(y);
          }
          x += run;
        }
      }
      for (let x = 0; x < size; x++) {
        let y = 0;
        while (y < size) {
          let run = 1;
          while (y + run < size && grid[(y + run) * size + x] === grid[y * size + x]) run++;
          if (run >= 3) {
            for (let k = 0; k < run; k++) matched.add((y + k) * size + x);
          }
          y += run;
        }
      }
      bonusRows.forEach((row) => {
        for (let x = 0; x < size; x++) matched.add(row * size + x);
      });
      return matched;
    };

    const hasPlayableMove = () => {
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const i = y * size + x;
          for (const j of [x < size - 1 ? i + 1 : -1, y < size - 1 ? i + size : -1]) {
            if (j < 0) continue;
            [grid[i], grid[j]] = [grid[j], grid[i]];
            const ok = findMatchInfo().size > 0;
            [grid[i], grid[j]] = [grid[j], grid[i]];
            if (ok) return true;
          }
        }
      }
      return false;
    };

    const stabilizeBoard = () => {
      let guard = 0;
      while (guard++ < 30) {
        let m = findMatchInfo();
        let inner = 0;
        while (m.size && inner++ < 20) {
          m.forEach((idx) => { grid[idx] = pool[Math.floor(Math.random() * pool.length)]; });
          m = findMatchInfo();
        }
        if (hasPlayableMove()) break;
        for (let i = 0; i < grid.length; i++) grid[i] = pool[Math.floor(Math.random() * pool.length)];
      }
    };

    const applyGravityAndCascade = () => {
      let chain = 0;
      let totalCleared = 0;
      while (chain++ < 8) {
        const matched = findMatchInfo();
        if (!matched.size) break;
        totalCleared += matched.size;
        matched.forEach((idx) => {
          const sym = grid[idx];
          if (sym in collected) collected[sym]++;
          grid[idx] = null;
        });
        for (let x = 0; x < size; x++) {
          let writeY = size - 1;
          for (let y = size - 1; y >= 0; y--) {
            if (grid[y * size + x] !== null) {
              grid[writeY * size + x] = grid[y * size + x];
              if (writeY !== y) grid[y * size + x] = null;
              writeY--;
            }
          }
          for (let y = writeY; y >= 0; y--) {
            grid[y * size + x] = pool[Math.floor(Math.random() * pool.length)];
          }
        }
      }
      if (!hasPlayableMove()) stabilizeBoard();
      return { chain: Math.max(1, chain - 1), totalCleared };
    };

    stabilizeBoard();

    const isDone = () => collected[targetA] >= goalA && collected[targetB] >= goalB;

    const render = () => {
      const doneA = Math.min(goalA, collected[targetA]);
      const doneB = Math.min(goalB, collected[targetB]);
      const outOfMoves = movesLeft <= 0 && !isDone() && !completed;
      container.innerHTML =
        '<div class="goal-card"><b>💎 ' + t("目标连锁三消") + '</b>' +
        '<div class="m3-targets">' +
          '<span class="perk-chip">' + targetA + ' ' + doneA + '/' + goalA + '</span>' +
          '<span class="perk-chip">' + targetB + ' ' + doneB + '/' + goalB + '</span>' +
          '<span class="perk-chip">👣 ' + t("剩余 {n} 步", { n: Math.max(0, movesLeft) }) + '</span>' +
        '</div>' +
        '</div>' +
        '<div class="m3-grid">' + grid.map((sym, i) => '<button class="m3-cell ' + (first === i ? 'is-selected' : '') + '" data-m3="' + i + '" ' + (outOfMoves || completed ? 'disabled' : '') + '>' + sym + '</button>').join("") + '</div>' +
        (outOfMoves && !adUsed ? '<div class="diff-toolbar" style="justify-content:center"><button id="m3-ad-moves" class="primary-button">🎬 ' + t("看广告 +5 步继续冲刺") + '</button></div>' : '') +
        '<p id="match-status" class="progress-copy">' + t(statusState.key, statusState.params || {}) + '</p>';

      container.querySelector("#m3-ad-moves")?.addEventListener("click", async () => {
        const btn = container.querySelector("#m3-ad-moves");
        if (btn) btn.disabled = true;
        const res = await window.SDK_MANAGER?.requestRewardedAd?.();
        if (res?.rewarded) {
          adUsed = true;
          movesLeft += 5;
          sfx("victory");
          statusState = { key: "⚡ 补给到位！获得 +5 步继续挑战！", params: null };
        } else {
          statusState = { key: "广告未完成，可点击重试本关。", params: null };
        }
        render();
      });

      container.querySelectorAll("[data-m3]").forEach((btn) => {
        btn.onclick = () => {
          if (completed || movesLeft <= 0) return;
          const i = Number(btn.dataset.m3);
          if (first === null) { sfx("click"); first = i; render(); return; }
          if (first === i) { first = null; render(); return; }
          const sameRow = Math.floor(first / size) === Math.floor(i / size) && Math.abs(first - i) === 1;
          const sameCol = Math.abs(first - i) === size;
          if (!sameRow && !sameCol) { sfx("click"); first = i; render(); return; }

          const a = first, b = i;
          first = null;
          [grid[a], grid[b]] = [grid[b], grid[a]];
          if (!findMatchInfo().size) {
            sfx("error");
            [grid[a], grid[b]] = [grid[b], grid[a]];
            statusState = { key: "没有形成 3 连消除，交换已还原。", params: null };
            render();
            return;
          }
          movesLeft--;
          const { chain, totalCleared } = applyGravityAndCascade();
          sfx("assemble");
          if (isDone()) {
            completed = true;
            statusState = { key: "🎉 目标收集达成（共消除 {n} 颗）！", params: { n: totalCleared } };
            render();
            onWin?.(3 + Math.floor(level / 2));
            return;
          }
          if (chain >= 2) {
            statusState = { key: "🔥 连续掉落连击 ×{chain}（消除 {n} 个）！", params: { chain, n: totalCleared } };
          } else {
            statusState = { key: "消除 {n} 个零件，继续瞄准上方目标！", params: { n: totalCleared } };
          }
          render();
        };
      });
    };

    render();
    return { refreshLang: render };
  }

  window.CHALLENGE_GAMES = { mountSpotDiff, mountPackingPuzzle, mountFaultWiring, mountMatchThree };
})();
