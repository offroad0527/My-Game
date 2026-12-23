// @ts-check
/**
 * S 型通天星河航线（选关主页地图）组件（星控消消乐 · Planet Jam）
 * - 第 1 关在底部，沿平滑 S 形三次贝塞尔发光星轨一路向上攀登至深空
 * - 每个关卡节点是圆润发光小星球（已通关显示最佳用时，当前关带呼吸光环与飞船，未解锁带锁）
 * - 支持简单 / 中等 / 困难 3 档主题色与自动滚动到当前关
 */

import { PLANETS } from './planets.js';

/**
 * @typedef {import('./levelGen.js').GameMode} GameMode
 * @typedef {{
 *   mode: GameMode;
 *   unlocked: number;
 *   bestTimes: Record<string, number>;
 *   onSelectLevel: (level: number) => void;
 * }} MapRenderOptions
 */

/**
 * 格式化用时为 mm:ss
 * @param {number} sec
 * @returns {string}
 */
export function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

/**
 * 计算单关节点在 S 型航线上的 X 百分比（18% ~ 82% 平滑正弦蜿蜒）
 * @param {number} idx 0-based index
 * @returns {number}
 */
function nodeXPercent(idx) {
  // 从左中开始形成优雅的左右 S 弯
  return 50 + Math.sin(idx * 0.92 - 0.5) * 29;
}

/**
 * 渲染通天星河航线地图并自动滚动到当前关
 * @param {HTMLElement} scrollEl 外层可滚动容器
 * @param {HTMLElement} canvasEl 内层地图画布容器
 * @param {MapRenderOptions} opts
 */
export function renderRouteMap(scrollEl, canvasEl, opts) {
  const { unlocked, bestTimes, onSelectLevel } = opts;
  const totalNodes = Math.max(20, unlocked + 12);
  const stepY = 98;
  const topPad = 96;
  const bottomPad = 128;
  const totalH = topPad + bottomPad + (totalNodes - 1) * stepY;

  const mapW = 360;
  canvasEl.style.height = `${totalH}px`;
  canvasEl.innerHTML = '';

  // 计算每关坐标（第 1 关在最底部，向上生长）
  const points = Array.from({ length: totalNodes }, (_, i) => {
    const level = i + 1;
    const xPct = nodeXPercent(i);
    const xPx = (xPct / 100) * mapW;
    const yPx = totalH - bottomPad - i * stepY;
    return { level, xPct, xPx, yPx };
  });

  // 1. SVG S 型星轨曲线
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('class', 'route-svg');
  svg.setAttribute('viewBox', `0 0 ${mapW} ${totalH}`);
  svg.setAttribute('preserveAspectRatio', 'none');

  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const cy1 = a.yPx - stepY * 0.48;
    const cy2 = b.yPx + stepY * 0.48;
    const d = `M ${a.xPx.toFixed(1)} ${a.yPx.toFixed(1)} C ${a.xPx.toFixed(1)} ${cy1.toFixed(1)}, ${b.xPx.toFixed(1)} ${cy2.toFixed(1)}, ${b.xPx.toFixed(1)} ${b.yPx.toFixed(1)}`;
    const isLit = a.level < unlocked;

    const path = document.createElementNS(svgNS, 'path');
    path.setAttribute('d', d);
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', isLit ? 'rgba(128, 224, 255, 0.72)' : 'rgba(255, 255, 255, 0.16)');
    path.setAttribute('stroke-width', isLit ? '4.5' : '3');
    path.setAttribute('stroke-linecap', 'round');
    if (!isLit) {
      path.setAttribute('stroke-dasharray', '6 9');
    }
    svg.appendChild(path);
  }
  canvasEl.appendChild(svg);

  // 2. 顶部「星海更深处」提示牌
  const peak = document.createElement('div');
  peak.className = 'route-peak';
  peak.style.top = '28px';
  peak.textContent = '✨ 通天星轨 · 持续延伸';
  canvasEl.appendChild(peak);

  // 3. 关卡星球节点
  /** @type {HTMLElement | null} */
  let currentEl = null;
  for (const pt of points) {
    const isCleared = pt.level < unlocked;
    const isCurrent = pt.level === unlocked;
    const isLocked = pt.level > unlocked;
    const planet = PLANETS[(pt.level - 1) % PLANETS.length];

    const wrap = document.createElement('div');
    wrap.className = 'route-node-wrap';
    wrap.style.left = `${pt.xPct}%`;
    wrap.style.top = `${pt.yPx}px`;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'route-node';
    if (isCleared) btn.classList.add('cleared');
    if (isCurrent) btn.classList.add('current');
    if (isLocked) btn.classList.add('locked');
    btn.disabled = isLocked;
    btn.setAttribute('aria-label', `第 ${pt.level} 关`);

    if (!isLocked) {
      btn.style.setProperty('--node-base', planet.base);
      btn.style.setProperty('--node-mid', planet.mid);
      btn.style.setProperty('--node-dark', planet.dark);
      btn.style.setProperty('--node-glow', planet.glow);
      btn.textContent = String(pt.level);
      btn.addEventListener('click', () => onSelectLevel(pt.level));
    } else {
      btn.innerHTML = `<span class="lock-glyph">🔒</span><span class="lock-num">${pt.level}</span>`;
    }

    wrap.appendChild(btn);

    if (isCurrent) {
      const ship = document.createElement('span');
      ship.className = 'route-ship';
      ship.textContent = '🚀';
      wrap.appendChild(ship);
      currentEl = wrap;
    }

    const best = bestTimes[String(pt.level)];
    if (isCleared && typeof best === 'number' && best > 0) {
      const t = document.createElement('span');
      t.className = 'route-time';
      t.textContent = formatTime(best);
      wrap.appendChild(t);
    } else if (isCurrent) {
      const tag = document.createElement('span');
      tag.className = 'route-tag';
      tag.textContent = '当前关';
      wrap.appendChild(tag);
    }

    canvasEl.appendChild(wrap);
  }

  // 自动滚动让「当前关」停在视野中下方舒适位置
  window.requestAnimationFrame(() => {
    const viewH = scrollEl.clientHeight || 520;
    const targetTop = currentEl
      ? Math.max(0, currentEl.offsetTop - viewH * 0.62)
      : Math.max(0, totalH - viewH);
    scrollEl.scrollTop = targetTop;
  });
}
