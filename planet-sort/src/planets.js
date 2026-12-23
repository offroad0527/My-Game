// @ts-check
/**
 * 程序化星球与 1/3 裂纹能量碎片绘制模块
 * 零外部图片素材：使用离屏 Canvas 缓存径向渐变、纹理条带、光环、外发光与辅助几何徽记，
 * 保证不同色觉玩家也能轻松区分 9 种星球。
 */

/**
 * @typedef {'flame' | 'ice' | 'saturn' | 'emerald' | 'void' | 'sun' | 'coral' | 'ocean' | 'jade'} PlanetId
 * @typedef {{
 *   id: PlanetId;
 *   name: string;
 *   core: string;
 *   mid: string;
 *   dark: string;
 *   glow: string;
 *   accent: string;
 *   rim: string;
 *   kind: 'crater' | 'band' | 'ring' | 'leaf' | 'vortex' | 'flare' | 'crystal' | 'wave' | 'twinring';
 * }} PlanetDef
 */

/** @type {PlanetDef[]} */
export const PLANETS = [
  {
    id: 'flame',
    name: '火焰红星',
    core: '#ffdf8e',
    mid: '#ff5e3a',
    dark: '#7d1414',
    glow: 'rgba(255, 96, 58, 0.72)',
    accent: '#fff1b8',
    rim: '#ff9d6e',
    kind: 'flare',
  },
  {
    id: 'ice',
    name: '冰蓝气星',
    core: '#e9fbff',
    mid: '#52c8ff',
    dark: '#0f4c81',
    glow: 'rgba(82, 200, 255, 0.72)',
    accent: '#dff8ff',
    rim: '#9be7ff',
    kind: 'band',
  },
  {
    id: 'saturn',
    name: '光环土星',
    core: '#fff1c9',
    mid: '#e6a650',
    dark: '#6d3e14',
    glow: 'rgba(244, 187, 94, 0.70)',
    accent: '#ffe3a3',
    rim: '#ffda8f',
    kind: 'ring',
  },
  {
    id: 'emerald',
    name: '翠绿生命星',
    core: '#d8ffbc',
    mid: '#35cf7c',
    dark: '#0b5133',
    glow: 'rgba(53, 207, 124, 0.72)',
    accent: '#c4ffd2',
    rim: '#7df5b0',
    kind: 'leaf',
  },
  {
    id: 'void',
    name: '紫黑黑洞星',
    core: '#e8b8ff',
    mid: '#8f47ff',
    dark: '#1b0736',
    glow: 'rgba(167, 92, 255, 0.78)',
    accent: '#f0ceff',
    rim: '#c892ff',
    kind: 'vortex',
  },
  {
    id: 'sun',
    name: '金黄恒星',
    core: '#ffffff',
    mid: '#ffd633',
    dark: '#b36b00',
    glow: 'rgba(255, 214, 51, 0.78)',
    accent: '#fff9cc',
    rim: '#ffea75',
    kind: 'crater',
  },
  {
    id: 'coral',
    name: '珊瑚晶星',
    core: '#ffe0ec',
    mid: '#ff5ea8',
    dark: '#6e1644',
    glow: 'rgba(255, 94, 168, 0.72)',
    accent: '#ffd1e8',
    rim: '#ff96c8',
    kind: 'crystal',
  },
  {
    id: 'ocean',
    name: '深蓝海星',
    core: '#b8dcff',
    mid: '#2f6bff',
    dark: '#0b1d5e',
    glow: 'rgba(66, 123, 255, 0.75)',
    accent: '#cbe4ff',
    rim: '#7eaaff',
    kind: 'wave',
  },
  {
    id: 'jade',
    name: '青玉环星',
    core: '#d9fff8',
    mid: '#20d9c8',
    dark: '#0a4f52',
    glow: 'rgba(32, 217, 200, 0.72)',
    accent: '#d4fffb',
    rim: '#79f2e6',
    kind: 'twinring',
  },
];

/** @type {Record<PlanetId, PlanetDef>} */
export const PLANET_MAP = /** @type {Record<PlanetId, PlanetDef>} */ (
  Object.fromEntries(PLANETS.map((p) => [p.id, p]))
);

/** @type {Map<string, HTMLCanvasElement>} */
const spriteCache = new Map();

/**
 * 简单确定性伪随机（用于星球表面纹理一致）
 * @param {number} seed
 */
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * 创建离屏 Canvas
 * @param {number} w
 * @param {number} h
 * @returns {HTMLCanvasElement}
 */
function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * 在球体剪裁区内绘制星球固有表面纹理
 * @param {CanvasRenderingContext2D} ctx
 * @param {PlanetDef} def
 * @param {number} cx
 * @param {number} cy
 * @param {number} r
 */
function paintPlanetBody(ctx, def, cx, cy, r) {
  const seedNum = def.id.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7);
  const rand = seeded(seedNum);

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();

  // 基础径向球体渐变
  const grad = ctx.createRadialGradient(cx - r * 0.32, cy - r * 0.32, r * 0.08, cx, cy, r * 1.05);
  grad.addColorStop(0, def.core);
  grad.addColorStop(0.42, def.mid);
  grad.addColorStop(1, def.dark);
  ctx.fillStyle = grad;
  ctx.fillRect(cx - r - 2, cy - r - 2, r * 2 + 4, r * 2 + 4);

  // 特征纹理
  switch (def.kind) {
    case 'band': {
      for (let i = -3; i <= 3; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(8,40,86,0.24)';
        ctx.beginPath();
        ctx.ellipse(cx, cy + i * r * 0.24, r * 1.25, r * (0.09 + rand() * 0.05), -0.18, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'ring':
    case 'twinring': {
      for (let i = -2; i <= 2; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.16)';
        ctx.fillRect(cx - r * 1.2, cy + i * r * 0.28 - r * 0.08, r * 2.4, r * 0.14);
      }
      break;
    }
    case 'flare': {
      for (let i = 0; i < 6; i++) {
        const ax = cx + (rand() - 0.5) * r * 1.1;
        const ay = cy + (rand() - 0.5) * r * 1.1;
        const g = ctx.createRadialGradient(ax, ay, 0, ax, ay, r * 0.42);
        g.addColorStop(0, 'rgba(255,245,160,0.58)');
        g.addColorStop(1, 'rgba(255,90,30,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(ax, ay, r * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
      // 熔岩纹
      ctx.strokeStyle = 'rgba(255,240,180,0.45)';
      ctx.lineWidth = Math.max(1.2, r * 0.07);
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.6, cy + r * 0.15);
      ctx.quadraticCurveTo(cx - r * 0.05, cy - r * 0.35, cx + r * 0.55, cy + r * 0.2);
      ctx.stroke();
      break;
    }
    case 'leaf': {
      ctx.fillStyle = 'rgba(218, 255, 185, 0.35)';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.ellipse(
          cx + (rand() - 0.5) * r * 0.9,
          cy + (rand() - 0.5) * r * 0.9,
          r * (0.28 + rand() * 0.16),
          r * (0.16 + rand() * 0.12),
          rand() * Math.PI,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
      // 叶片叶脉亮线
      ctx.strokeStyle = 'rgba(235,255,220,0.5)';
      ctx.lineWidth = Math.max(1, r * 0.055);
      ctx.beginPath();
      ctx.arc(cx - r * 0.08, cy + r * 0.05, r * 0.46, -0.8, 1.3);
      ctx.stroke();
      break;
    }
    case 'vortex': {
      // 深邃黑洞内核与吸积盘
      ctx.fillStyle = 'rgba(12, 2, 24, 0.82)';
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.46, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(235, 175, 255, 0.72)';
      ctx.lineWidth = Math.max(1.4, r * 0.08);
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(cx, cy, r * (0.58 + i * 0.14), i * 1.1, i * 1.1 + 1.8);
        ctx.stroke();
      }
      break;
    }
    case 'crater': {
      for (let i = 0; i < 5; i++) {
        const px = cx + (rand() - 0.5) * r * 1.05;
        const py = cy + (rand() - 0.5) * r * 1.05;
        const cr = r * (0.12 + rand() * 0.12);
        ctx.fillStyle = 'rgba(148, 82, 0, 0.28)';
        ctx.beginPath();
        ctx.arc(px, py, cr, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 250, 200, 0.45)';
        ctx.lineWidth = Math.max(1, r * 0.04);
        ctx.beginPath();
        ctx.arc(px, py, cr, -0.8, 1.6);
        ctx.stroke();
      }
      break;
    }
    case 'crystal': {
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      for (let i = 0; i < 4; i++) {
        const a = i * (Math.PI / 2) + 0.35;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * r * 0.85, cy + Math.sin(a) * r * 0.85);
        ctx.lineTo(cx + Math.cos(a + 0.45) * r * 0.55, cy + Math.sin(a + 0.45) * r * 0.55);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'wave': {
      ctx.strokeStyle = 'rgba(195,230,255,0.45)';
      ctx.lineWidth = Math.max(1.2, r * 0.07);
      for (let i = -1; i <= 1; i++) {
        const y = cy + i * r * 0.32;
        ctx.beginPath();
        ctx.moveTo(cx - r, y);
        ctx.bezierCurveTo(cx - r * 0.35, y - r * 0.18, cx + r * 0.35, y + r * 0.18, cx + r, y);
        ctx.stroke();
      }
      break;
    }
  }

  // 细微噪点颗粒
  for (let i = 0; i < 16; i++) {
    const nx = cx + (rand() - 0.5) * r * 1.7;
    const ny = cy + (rand() - 0.5) * r * 1.7;
    const nr = r * (0.025 + rand() * 0.045);
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.14)';
    ctx.beginPath();
    ctx.arc(nx, ny, nr, 0, Math.PI * 2);
    ctx.fill();
  }

  // 高光球面反射
  const spec = ctx.createRadialGradient(cx - r * 0.38, cy - r * 0.38, 0, cx - r * 0.32, cy - r * 0.32, r * 0.56);
  spec.addColorStop(0, 'rgba(255,255,255,0.48)');
  spec.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = spec;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  // 边缘暗角立体感
  const rimShade = ctx.createRadialGradient(cx, cy, r * 0.65, cx, cy, r * 1.02);
  rimShade.addColorStop(0, 'rgba(0,0,0,0)');
  rimShade.addColorStop(1, 'rgba(6,8,20,0.45)');
  ctx.fillStyle = rimShade;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  ctx.restore();
}

/**
 * 绘制星球外环（土星 / 青玉环星）
 * @param {CanvasRenderingContext2D} ctx
 * @param {PlanetDef} def
 * @param {number} cx
 * @param {number} cy
 * @param {number} r
 */
function paintPlanetRing(ctx, def, cx, cy, r) {
  if (def.kind !== 'ring' && def.kind !== 'twinring') return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(def.kind === 'ring' ? -0.34 : 0.36);

  ctx.strokeStyle = def.kind === 'ring' ? 'rgba(255, 224, 150, 0.8)' : 'rgba(130, 255, 240, 0.78)';
  ctx.lineWidth = Math.max(2, r * 0.14);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.38, r * 0.34, 0, Math.PI * 0.02, Math.PI * 0.98);
  ctx.stroke();

  if (def.kind === 'twinring') {
    ctx.strokeStyle = 'rgba(220, 255, 250, 0.55)';
    ctx.lineWidth = Math.max(1.2, r * 0.06);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.18, r * 0.24, 0, Math.PI * 0.04, Math.PI * 0.96);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * 获取完整发光星球离屏缓存 Sprite
 * @param {PlanetId} planetId
 * @param {number} size 画布边长像素（已含光晕余量）
 * @returns {HTMLCanvasElement}
 */
export function getPlanetSprite(planetId, size = 128) {
  const key = `planet:${planetId}:${size}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const def = PLANET_MAP[planetId] ?? PLANETS[0];
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.32;

  // 外发光
  const halo = ctx.createRadialGradient(cx, cy, r * 0.6, cx, cy, r * 1.48);
  halo.addColorStop(0, def.glow);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.48, 0, Math.PI * 2);
  ctx.fill();

  // 后环
  if (def.kind === 'ring' || def.kind === 'twinring') {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(def.kind === 'ring' ? -0.34 : 0.36);
    ctx.strokeStyle = def.kind === 'ring' ? 'rgba(255, 224, 150, 0.45)' : 'rgba(130, 255, 240, 0.45)';
    ctx.lineWidth = Math.max(2, r * 0.14);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.38, r * 0.34, 0, Math.PI * 1.02, Math.PI * 1.98);
    ctx.stroke();
    ctx.restore();
  }

  paintPlanetBody(ctx, def, cx, cy, r);
  paintPlanetRing(ctx, def, cx, cy, r);

  // 精致外圈亮边
  ctx.strokeStyle = def.rim;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = Math.max(1.2, size * 0.014);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  spriteCache.set(key, c);
  return c;
}

/**
 * 构建 1/3 裂纹扇形块的路径（围绕中心留轻微裂纹偏移，强化“碎片”辨识）
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} cx
 * @param {number} cy
 * @param {number} r
 * @param {number} startAngle
 * @param {number} endAngle
 */
function traceShardPath(ctx, cx, cy, r, startAngle, endAngle) {
  const mid = (startAngle + endAngle) / 2;
  const rInner = r * 0.16;
  ctx.beginPath();
  ctx.arc(cx, cy, r, startAngle, endAngle, false);
  // 内侧用折线模拟能量裂纹
  const pEnd = { x: cx + Math.cos(endAngle) * r * 0.56, y: cy + Math.sin(endAngle) * r * 0.56 };
  const pMid = { x: cx + Math.cos(mid + 0.16) * rInner, y: cy + Math.sin(mid + 0.16) * rInner };
  const pStart = { x: cx + Math.cos(startAngle) * r * 0.52, y: cy + Math.sin(startAngle) * r * 0.52 };
  ctx.lineTo(pEnd.x, pEnd.y);
  ctx.lineTo(pMid.x, pMid.y);
  ctx.lineTo(pStart.x, pStart.y);
  ctx.closePath();
}

/**
 * 获取 1/3 能量裂纹星球碎片离屏 Sprite
 * @param {PlanetId} planetId
 * @param {0 | 1 | 2} variant
 * @param {number} size
 * @returns {HTMLCanvasElement}
 */
export function getShardSprite(planetId, variant = 0, size = 112) {
  const v = /** @type {0 | 1 | 2} */ (((variant % 3) + 3) % 3);
  const key = `shard:${planetId}:${v}:${size}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const def = PLANET_MAP[planetId] ?? PLANETS[0];
  const full = getPlanetSprite(planetId, size);
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.36;
  const span = (Math.PI * 2) / 3;
  const start = -Math.PI / 2 + v * span + 0.05;
  const end = start + span - 0.1;

  // 柔和发光底晕（让碎片在深空背景中足够醒目）
  const halo = ctx.createRadialGradient(cx, cy, r * 0.12, cx, cy, r * 1.15);
  halo.addColorStop(0, def.glow);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.15, 0, Math.PI * 2);
  ctx.fill();

  // 1/3 能量扇形碎片（将完整星球稍微放大居中裁出，保证视觉饱满）
  ctx.save();
  traceShardPath(ctx, cx, cy, r, start, end);
  ctx.clip();
  ctx.drawImage(full, -size * 0.06, -size * 0.06, size * 1.12, size * 1.12);
  ctx.restore();

  // 能量裂纹亮边
  ctx.save();
  traceShardPath(ctx, cx, cy, r, start, end);
  ctx.strokeStyle = def.accent;
  ctx.lineWidth = Math.max(2, size * 0.024);
  ctx.shadowColor = def.mid;
  ctx.shadowBlur = size * 0.08;
  ctx.stroke();
  ctx.restore();

  // 中心能量核亮点（暗示碎片可拼合）
  const mid = (start + end) / 2;
  const gx = cx + Math.cos(mid) * r * 0.56;
  const gy = cy + Math.sin(mid) * r * 0.56;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(gx, gy, Math.max(2, size * 0.028), 0, Math.PI * 2);
  ctx.fill();

  spriteCache.set(key, c);
  return c;
}

/**
 * 绘制顶部目标星球槽：半透明星球轮廓 + 已填入的 1/3 扇区 + 外圈 3 段能量凹槽
 * @param {CanvasRenderingContext2D} ctx
 * @param {PlanetId} planetId
 * @param {number} cx
 * @param {number} cy
 * @param {number} radius
 * @param {number[]} filledVariants 已集齐的碎片 variant 数组（0/1/2）
 * @param {number} [glowPulse] 0~1 额外发光强度
 */
export function drawTargetPlanet(ctx, planetId, cx, cy, radius, filledVariants, glowPulse = 0) {
  const def = PLANET_MAP[planetId] ?? PLANETS[0];
  const fullSprite = getPlanetSprite(planetId, 128);
  const spriteSize = radius * 3.1;

  ctx.save();

  // 1. 外圈 3 段碎片凹槽（0/3 -> 3/3）
  const ringR = radius * 1.24;
  const gap = 0.16;
  const segSpan = (Math.PI * 2) / 3;
  for (let i = 0; i < 3; i++) {
    const a0 = -Math.PI / 2 + i * segSpan + gap / 2;
    const a1 = a0 + segSpan - gap;
    const active = filledVariants.includes(i) || i < filledVariants.length;
    ctx.beginPath();
    ctx.arc(cx, cy, ringR, a0, a1);
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(3, radius * 0.18);
    if (active) {
      ctx.strokeStyle = def.accent;
      ctx.shadowColor = def.mid;
      ctx.shadowBlur = 10 + glowPulse * 12;
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.shadowBlur = 0;
    }
    ctx.stroke();
  }
  ctx.shadowBlur = 0;

  // 2. 半透明目标星球轮廓底影
  ctx.globalAlpha = 0.24 + glowPulse * 0.2;
  ctx.drawImage(fullSprite, cx - spriteSize / 2, cy - spriteSize / 2, spriteSize, spriteSize);
  ctx.globalAlpha = 1;

  // 3. 虚线星球轮廓 ring
  ctx.strokeStyle = def.rim;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;

  // 4. 点亮已收集的 1/3 扇区
  const fillCount = Math.min(3, filledVariants.length);
  for (let k = 0; k < fillCount; k++) {
    const v = filledVariants[k] ?? k;
    const a0 = -Math.PI / 2 + v * segSpan + 0.03;
    const a1 = a0 + segSpan - 0.06;
    ctx.save();
    traceShardPath(ctx, cx, cy, radius * 1.02, a0, a1);
    ctx.clip();
    ctx.drawImage(fullSprite, cx - spriteSize / 2, cy - spriteSize / 2, spriteSize, spriteSize);
    ctx.restore();

    ctx.save();
    traceShardPath(ctx, cx, cy, radius * 1.02, a0, a1);
    ctx.strokeStyle = def.accent;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}
