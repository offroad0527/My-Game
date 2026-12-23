// @ts-check
/**
 * 星控消消乐（Planet Jam）核心引擎与一体化高清 Canvas 渲染器
 * - 统一绘制：顶部目标星球槽 / 中部 5 排自转球面碎片队列 / 底部临时收纳格 / 飞行弧线 / 爆发粒子
 * - 修复队列下落方向：row=0 在底端，上方行移除后 dropOffset += 1，视觉上丝滑从上往下掉落补位
 * - 真实左右自转：碎片轮廓稳定不风车打转，内部纹理横向平滑滚动
 */

import * as audio from './audio.js';
import * as sdk from './sdk.js';
import {
  drawSpinningPlanet,
  drawSpinningShard,
  drawTargetPlanet,
  PLANET_MAP,
} from './planets.js';
import { generateLevel, shuffleRemainingShards } from './levelGen.js';

/**
 * @typedef {import('./planets.js').PlanetId} PlanetId
 * @typedef {import('./levelGen.js').GameMode} GameMode
 * @typedef {import('./levelGen.js').LevelConfig} LevelConfig
 * @typedef {{
 *   id: number;
 *   planetId: PlanetId;
 *   variant: 0 | 1 | 2;
 *   spinOffset: number;
 *   spinMul: number;
 *   dropOffset: number;
 *   shakeTime: number;
 * }} ShardItem
 * @typedef {{
 *   locked: boolean;
 *   planetId: PlanetId | null;
 *   filledVariants: number[];
 *   logicalCount: number;
 *   visualCount: number;
 *   merging: boolean;
 *   mergeTimer: number;
 *   refillDelay: number;
 *   enterProgress: number;
 * }} TargetSlot
 * @typedef {{
 *   locked: boolean;
 *   item: ShardItem | null;
 * }} TraySlot
 * @typedef {{
 *   id: number;
 *   planetId: PlanetId;
 *   variant: 0 | 1 | 2;
 *   spinOffset: number;
 *   startX: number;
 *   startY: number;
 *   endX: number;
 *   endY: number;
 *   ctrlX: number;
 *   ctrlY: number;
 *   elapsed: number;
 *   duration: number;
 *   kind: 'toTarget' | 'toTray' | 'autoFill' | 'magnet';
 *   targetSlotIdx?: number;
 *   traySlotIdx?: number;
 *   onArrive: () => void;
 * }} FlightAnim
 * @typedef {{
 *   x: number;
 *   y: number;
 *   vx: number;
 *   vy: number;
 *   size: number;
 *   color: string;
 *   life: number;
 *   maxLife: number;
 * }} Particle
 * @typedef {{
 *   x: number;
 *   y: number;
 *   text: string;
 *   color: string;
 *   life: number;
 *   maxLife: number;
 * }} FloatingText
 * @typedef {{
 *   columns: ShardItem[][];
 *   targets: Array<{ locked: boolean; planetId: PlanetId | null; filledVariants: number[]; logicalCount: number }>;
 *   targetQueue: PlanetId[];
 *   tray: Array<{ locked: boolean; item: ShardItem | null }>;
 *   completedPlanets: number;
 *   chainCount: number;
 *   mergedCounts: Record<string, number>;
 * }} Snapshot
 * @typedef {{
 *   mode: GameMode;
 *   level: number;
 *   difficultyLabel: string;
 *   completedPlanets: number;
 *   totalPlanets: number;
 *   canUndo: boolean;
 *   lockedTargetCount: number;
 *   lockedTrayCount: number;
 *   status: 'playing' | 'won' | 'deadlock';
 *   moves: number;
 *   elapsedSeconds: number;
 *   remainingShards: number;
 *   mergedCounts: Record<string, number>;
 * }} HudSnapshot
 * @typedef {{
 *   onHudChange?: (hud: HudSnapshot) => void;
 *   onWin?: (hud: HudSnapshot) => void;
 *   onDeadlock?: (hud: HudSnapshot) => void;
 *   onPlanetMerged?: (planetId: PlanetId, chain: number) => void;
 *   onToast?: (msg: string) => void;
 * }} GameCallbacks
 */

const VISIBLE_ROWS = 5;
const MAX_HISTORY = 30;
const MERGE_DURATION = 0.44;
const REFILL_DELAY = 0.28;
const FLIGHT_DURATION = 0.24;

/** @param {number} t */
function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

/** @param {number} t */
function easeInOutQuad(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

/**
 * 绘制圆角矩形路径
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @param {number} r
 */
function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/**
 * 绘制简洁锁头图标
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} cx
 * @param {number} cy
 * @param {number} size
 * @param {string} color
 */
function drawLockIcon(ctx, cx, cy, size, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.8, size * 0.14);
  const bw = size * 0.72;
  const bh = size * 0.52;
  const bx = cx - bw / 2;
  const by = cy - bh * 0.25;
  ctx.beginPath();
  ctx.arc(cx, by, size * 0.23, Math.PI, 0, false);
  ctx.stroke();
  roundRectPath(ctx, bx, by, bw, bh, size * 0.12);
  ctx.fill();
  ctx.fillStyle = 'rgba(12, 16, 38, 0.9)';
  ctx.beginPath();
  ctx.arc(cx, by + bh * 0.48, size * 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export class PlanetSortGame {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {GameCallbacks} callbacks
   */
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D context unavailable');
    this.ctx = context;
    this.callbacks = callbacks;

    this.width = 420;
    this.height = 680;
    this.dpr = 1;

    /** @type {GameMode} */
    this.mode = 'easy';
    this.level = 1;
    /** @type {LevelConfig | null} */
    this.config = null;

    /** @type {ShardItem[][]} */
    this.columns = [];
    /** @type {TargetSlot[]} */
    this.targets = [];
    /** @type {PlanetId[]} */
    this.targetQueue = [];
    /** @type {TraySlot[]} */
    this.tray = [];

    /** @type {FlightAnim[]} */
    this.flights = [];
    /** @type {Particle[]} */
    this.particles = [];
    /** @type {FloatingText[]} */
    this.floatingTexts = [];
    /** @type {Snapshot[]} */
    this.history = [];

    /** @type {'playing' | 'won' | 'deadlock'} */
    this.status = 'playing';
    this.paused = false;
    this.completedPlanets = 0;
    this.totalPlanets = 0;
    this.moves = 0;
    this.elapsedSeconds = 0;
    this.lastDisplayedSec = -1;
    /** @type {Record<string, number>} */
    this.mergedCounts = {};
    this.chainCount = 0;
    this.autoFillCooldown = 0;
    this.deadlockCheckPending = false;
    this.fireworkTimer = 0;
    this.time = 0;
    this.busyAd = false;
    this.active = false;

    /** @type {Array<{ x: number; y: number; r: number; a: number; sp: number }>} */
    this.stars = Array.from({ length: 76 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.6 + Math.random() * 1.6,
      a: 0.22 + Math.random() * 0.7,
      sp: 0.6 + Math.random() * 1.6,
    }));

    /** @type {{ col: number; row: number } | null} */
    this.hoverCell = null;

    this.rafId = 0;
    this.lastFrameTime = 0;

    this.bindEvents();
    this.resize();
    this.startLoop();
  }

  /**
   * 激活 / 暂停画布逻辑（切换回通天航线主页时调用）
   * @param {boolean} flag
   */
  setActive(flag) {
    this.active = flag;
    if (flag) {
      this.resize();
    } else {
      sdk.gameplayStop();
    }
  }

  /**
   * 临时暂停操作与计时（例如首次发现新星球特写展示卡期间）
   * @param {boolean} flag
   */
  setPaused(flag) {
    this.paused = flag;
  }

  /**
   * 统一计算三大区域布局（为顶部 0/3 文字与光环留出充足间距）
   */
  getLayout() {
    const w = this.width;
    const h = this.height;
    const colCount = Math.max(5, this.columns.length || 5);
    const padX = Math.max(10, Math.min(24, w * 0.032));
    const innerW = w - padX * 2;

    // 顶部目标区：星球略上移 + 文字独立贴底，彻底避免与光环重叠
    const targetZoneH = Math.max(104, Math.min(138, h * 0.2));
    const targetY = Math.max(6, h * 0.012);
    const targetGap = Math.max(8, innerW * 0.028);
    const targetW = Math.min(150, (innerW - targetGap * 2) / 3);
    const targetTotalW = targetW * 3 + targetGap * 2;
    const targetStartX = (w - targetTotalW) / 2;
    const targetH = targetZoneH - 6;
    const targetRadius = Math.max(18, Math.min(29, Math.min(targetW * 0.25, targetH * 0.27)));

    const targetRects = [0, 1, 2].map((i) => ({
      x: targetStartX + i * (targetW + targetGap),
      y: targetY,
      w: targetW,
      h: targetH,
      cx: targetStartX + i * (targetW + targetGap) + targetW / 2,
      cy: targetY + targetH * 0.4,
      r: targetRadius,
    }));

    // 底部临时收纳区
    const trayZoneH = Math.max(76, Math.min(104, h * 0.155));
    const trayY = h - trayZoneH - Math.max(6, h * 0.012);
    const trayGap = Math.max(6, innerW * 0.018);
    const traySlotSize = Math.max(40, Math.min(68, (innerW - trayGap * 5) / 6, trayZoneH - 22));
    const trayTotalW = traySlotSize * 6 + trayGap * 5;
    const trayStartX = (w - trayTotalW) / 2;
    const traySlotY = trayY + (trayZoneH - traySlotSize) / 2 + 5;

    const trayRects = [0, 1, 2, 3, 4, 5].map((i) => ({
      x: trayStartX + i * (traySlotSize + trayGap),
      y: traySlotY,
      w: traySlotSize,
      h: traySlotSize,
      cx: trayStartX + i * (traySlotSize + trayGap) + traySlotSize / 2,
      cy: traySlotY + traySlotSize / 2,
    }));

    // 中部 5 排星球碎片队列区（row 0 在最下方，row 越大越靠上）
    const queueTop = targetY + targetZoneH + Math.max(8, h * 0.015);
    const queueBottom = trayY - Math.max(8, h * 0.015);
    const queueH = Math.max(210, queueBottom - queueTop);
    const colGap = Math.max(6, Math.min(14, innerW * 0.02));
    const cellW = Math.min(92, (innerW - colGap * (colCount - 1)) / colCount);
    const cellH = Math.min(cellW * 1.04, queueH / VISIBLE_ROWS);
    const actualColTotalW = cellW * colCount + colGap * (colCount - 1);
    const queueStartX = (w - actualColTotalW) / 2;
    const bottomRowCenterY = queueBottom - cellH * 0.52;
    const rowStepY = (queueH - cellH * 0.14) / VISIBLE_ROWS;

    // 饱满 1/3 球面碎片半径（对应完整球半径）
    const shardRadius = Math.max(20, Math.min(cellW, cellH) * 0.44);

    const getCellCenter = (/** @type {number} */ col, /** @type {number} */ row) => ({
      x: queueStartX + col * (cellW + colGap) + cellW / 2,
      y: bottomRowCenterY - row * rowStepY,
    });

    return {
      targetRects,
      trayRects,
      trayPanel: {
        x: trayStartX - 10,
        y: trayY,
        w: trayTotalW + 20,
        h: trayZoneH,
      },
      queueArea: {
        x: queueStartX - 8,
        y: queueTop,
        w: actualColTotalW + 16,
        h: queueH,
        colW: cellW,
        colGap,
        startX: queueStartX,
        cellH,
        rowStepY,
        bottomRowCenterY,
        shardRadius,
      },
      getCellCenter,
    };
  }

  bindEvents() {
    this._onResize = () => this.resize();
    this._onPointerDown = (/** @type {PointerEvent} */ e) => this.handlePointerDown(e);
    this._onPointerMove = (/** @type {PointerEvent} */ e) => this.handlePointerMove(e);
    this._onPointerLeave = () => {
      this.hoverCell = null;
    };

    window.addEventListener('resize', this._onResize);
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    this.canvas.addEventListener('pointermove', this._onPointerMove);
    this.canvas.addEventListener('pointerleave', this._onPointerLeave);
  }

  destroy() {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this._onResize);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    this.canvas.removeEventListener('pointermove', this._onPointerMove);
    this.canvas.removeEventListener('pointerleave', this._onPointerLeave);
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    const w = Math.max(280, Math.floor(rect.width));
    const h = Math.max(360, Math.floor(rect.height));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.width = w;
    this.height = h;
    this.dpr = dpr;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
  }

  /**
   * 加载指定难度与关卡
   * @param {GameMode} mode
   * @param {number} level
   */
  loadLevel(mode, level) {
    this.mode = mode;
    this.level = Math.max(1, Math.floor(level));
    const gen = generateLevel(this.mode, this.level);
    this.config = gen.config;

    this.columns = gen.columns.map((col, ci) =>
      col.map((raw, ri) => ({
        id: raw.id,
        planetId: raw.planetId,
        variant: raw.variant,
        spinOffset: (raw.id * 1.37 + ci * 0.8 + ri * 0.5) % 10,
        spinMul: 0.88 + ((raw.id * 5) % 7) * 0.05,
        // 正向 dropOffset：初始开局从上方顺滑往下落入
        dropOffset: Math.min(2.2, 0.55 + ri * 0.14),
        shakeTime: 0,
      })),
    );

    this.targetQueue = gen.targetQueue.slice();
    this.totalPlanets = this.targetQueue.length;
    this.completedPlanets = 0;
    this.moves = 0;
    this.elapsedSeconds = 0;
    this.lastDisplayedSec = 0;
    this.mergedCounts = {};
    this.chainCount = 0;
    this.status = 'playing';
    this.paused = false;
    this.flights = [];
    this.particles = [];
    this.floatingTexts = [];
    this.history = [];
    this.autoFillCooldown = 0;
    this.deadlockCheckPending = false;
    this.fireworkTimer = 0;
    this.active = true;

    this.targets = [0, 1, 2].map((i) => ({
      locked: i === 2,
      planetId: null,
      filledVariants: [],
      logicalCount: 0,
      visualCount: 0,
      merging: false,
      mergeTimer: 0,
      refillDelay: 0,
      enterProgress: 1,
    }));

    this.tray = [0, 1, 2, 3, 4, 5].map((i) => ({
      locked: i >= 4,
      item: null,
    }));

    this.resize();
    this.fillEmptyTargetsImmediate();
    this.emitHud();
    sdk.gameplayStart();
  }

  fillEmptyTargetsImmediate() {
    for (const slot of this.targets) {
      if (!slot.locked && !slot.planetId && !slot.merging && this.targetQueue.length > 0) {
        slot.planetId = /** @type {PlanetId} */ (this.targetQueue.shift());
        slot.filledVariants = [];
        slot.logicalCount = 0;
        slot.visualCount = 0;
        slot.refillDelay = 0;
        slot.enterProgress = 0;
      }
    }
  }

  /** @returns {HudSnapshot} */
  getHud() {
    const remainingShards =
      this.columns.reduce((acc, col) => acc + col.length, 0) +
      this.tray.filter((s) => s.item !== null).length;
    return {
      mode: this.mode,
      level: this.level,
      difficultyLabel: this.config?.difficultyLabel ?? '简单',
      completedPlanets: this.completedPlanets,
      totalPlanets: this.totalPlanets,
      canUndo: this.history.length > 0 && this.status === 'playing',
      lockedTargetCount: this.targets.filter((t) => t.locked).length,
      lockedTrayCount: this.tray.filter((t) => t.locked).length,
      status: this.status,
      moves: this.moves,
      elapsedSeconds: Math.floor(this.elapsedSeconds),
      remainingShards,
      mergedCounts: { ...this.mergedCounts },
    };
  }

  emitHud() {
    this.callbacks.onHudChange?.(this.getHud());
  }

  pushHistory() {
    /** @type {Snapshot} */
    const snap = {
      columns: this.columns.map((col) => col.map((s) => ({ ...s, dropOffset: 0, shakeTime: 0 }))),
      targets: this.targets.map((t) => ({
        locked: t.locked,
        planetId: t.planetId,
        filledVariants: t.filledVariants.slice(),
        logicalCount: t.logicalCount,
      })),
      targetQueue: this.targetQueue.slice(),
      tray: this.tray.map((s) => ({
        locked: s.locked,
        item: s.item ? { ...s.item } : null,
      })),
      completedPlanets: this.completedPlanets,
      chainCount: this.chainCount,
      mergedCounts: { ...this.mergedCounts },
    };
    this.history.push(snap);
    if (this.history.length > MAX_HISTORY) this.history.shift();
  }

  /**
   * @param {PlanetId} planetId
   * @returns {number}
   */
  findMatchingTargetIndex(planetId) {
    let bestIdx = -1;
    let bestCount = -1;
    for (let i = 0; i < this.targets.length; i++) {
      const t = this.targets[i];
      if (!t.locked && !t.merging && t.planetId === planetId && t.logicalCount < 3) {
        if (t.logicalCount > bestCount) {
          bestCount = t.logicalCount;
          bestIdx = i;
        }
      }
    }
    return bestIdx;
  }

  findFreeTrayIndex() {
    return this.tray.findIndex((s) => !s.locked && s.item === null);
  }

  /** @param {PointerEvent} e */
  getCanvasPoint(e) {
    const rect = this.canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  /** @param {PointerEvent} e */
  handlePointerMove(e) {
    if (!this.active || this.status !== 'playing' || this.paused) {
      this.hoverCell = null;
      this.canvas.style.cursor = 'default';
      return;
    }
    const { x, y } = this.getCanvasPoint(e);
    const layout = this.getLayout();

    const overLockedTarget = layout.targetRects.some(
      (r, i) => this.targets[i]?.locked && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h,
    );
    const overLockedTray = layout.trayRects.some(
      (r, i) => this.tray[i]?.locked && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h,
    );
    if (overLockedTarget || overLockedTray) {
      this.hoverCell = null;
      this.canvas.style.cursor = 'pointer';
      return;
    }

    const q = layout.queueArea;
    for (let c = 0; c < this.columns.length; c++) {
      if (this.columns[c].length === 0) continue;
      const center = layout.getCellCenter(c, 0);
      if (Math.hypot(x - center.x, y - center.y) <= q.shardRadius * 1.15) {
        this.hoverCell = { col: c, row: 0 };
        this.canvas.style.cursor = 'pointer';
        return;
      }
    }

    this.hoverCell = null;
    this.canvas.style.cursor = 'default';
  }

  /** @param {PointerEvent} e */
  handlePointerDown(e) {
    if (!this.active || this.status !== 'playing' || this.paused || this.busyAd) return;
    const { x, y } = this.getCanvasPoint(e);
    const layout = this.getLayout();

    for (let i = 0; i < layout.targetRects.length; i++) {
      const r = layout.targetRects[i];
      if (this.targets[i]?.locked && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        this.unlockTargetSlot();
        return;
      }
    }

    for (let i = 0; i < layout.trayRects.length; i++) {
      const r = layout.trayRects[i];
      if (this.tray[i]?.locked && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        this.unlockTraySlot(i);
        return;
      }
    }

    const q = layout.queueArea;
    for (let c = 0; c < this.columns.length; c++) {
      const col = this.columns[c];
      const maxRow = Math.min(VISIBLE_ROWS, col.length);
      for (let r = 0; r < maxRow; r++) {
        const center = layout.getCellCenter(c, r);
        const hitR = q.shardRadius * (r === 0 ? 1.2 : 0.98);
        if (Math.hypot(x - center.x, y - center.y) <= hitR) {
          if (r === 0) {
            this.pickBottomShard(c);
          } else {
            col[r].shakeTime = 0.28;
            audio.playBlocked();
            this.callbacks.onToast?.('请先解开最下方高亮的碎片');
          }
          return;
        }
      }
    }
  }

  /** @param {number} colIndex */
  pickBottomShard(colIndex) {
    const col = this.columns[colIndex];
    if (!col || col.length === 0) return;

    const shard = col[0];
    const targetIdx = this.findMatchingTargetIndex(shard.planetId);
    const trayIdx = targetIdx === -1 ? this.findFreeTrayIndex() : -1;

    if (targetIdx === -1 && trayIdx === -1) {
      shard.shakeTime = 0.3;
      audio.playBlocked();
      this.deadlockCheckPending = true;
      return;
    }

    this.pushHistory();
    this.chainCount = 0;
    this.moves++;

    const layout = this.getLayout();
    const start = layout.getCellCenter(colIndex, 0);

    // 移除最底端碎片，上方所有碎片 dropOffset += 1（从原来偏上位置丝滑往下掉落！）
    col.shift();
    for (let r = 0; r < col.length; r++) {
      col[r].dropOffset += 1;
    }

    if (targetIdx !== -1) {
      const slot = this.targets[targetIdx];
      slot.logicalCount++;
      const stepNum = slot.logicalCount;
      const dst = layout.targetRects[targetIdx];
      audio.playTargetHit(stepNum);
      this.launchFlight(
        shard,
        start.x,
        start.y,
        dst.cx,
        dst.cy,
        'toTarget',
        targetIdx,
        undefined,
        () => this.onShardArriveTarget(targetIdx, shard.variant),
      );
    } else if (trayIdx !== -1) {
      const slot = this.tray[trayIdx];
      slot.item = { ...shard, dropOffset: 0, shakeTime: 0 };
      const dst = layout.trayRects[trayIdx];
      audio.playTrayDrop();
      this.launchFlight(
        shard,
        start.x,
        start.y,
        dst.cx,
        dst.cy,
        'toTray',
        undefined,
        trayIdx,
        () => {
          this.deadlockCheckPending = true;
          this.emitHud();
        },
      );
    }

    this.deadlockCheckPending = true;
    this.emitHud();
  }

  /**
   * @param {ShardItem} shard
   * @param {number} startX
   * @param {number} startY
   * @param {number} endX
   * @param {number} endY
   * @param {'toTarget' | 'toTray' | 'autoFill' | 'magnet'} kind
   * @param {number | undefined} targetSlotIdx
   * @param {number | undefined} traySlotIdx
   * @param {() => void} onArrive
   */
  launchFlight(shard, startX, startY, endX, endY, kind, targetSlotIdx, traySlotIdx, onArrive) {
    const midX = (startX + endX) / 2;
    const midY = (startY + endY) / 2;
    const arcLift = kind === 'toTray' ? -30 : -62;
    const ctrlX = midX + (startX < endX ? -26 : 26);
    const ctrlY = Math.min(startY, endY) + arcLift;

    this.flights.push({
      id: shard.id,
      planetId: shard.planetId,
      variant: shard.variant,
      spinOffset: shard.spinOffset,
      startX,
      startY,
      endX,
      endY,
      ctrlX,
      ctrlY,
      elapsed: 0,
      duration: kind === 'magnet' ? 0.34 : FLIGHT_DURATION,
      kind,
      targetSlotIdx,
      traySlotIdx,
      onArrive,
    });
  }

  /**
   * @param {number} targetIdx
   * @param {number} variant
   */
  onShardArriveTarget(targetIdx, variant) {
    const slot = this.targets[targetIdx];
    if (!slot || !slot.planetId) return;

    slot.visualCount++;
    const pickV = !slot.filledVariants.includes(variant)
      ? variant
      : [0, 1, 2].find((v) => !slot.filledVariants.includes(v)) ?? variant;
    slot.filledVariants.push(pickV);

    const layout = this.getLayout();
    const rect = layout.targetRects[targetIdx];
    const def = PLANET_MAP[slot.planetId];
    this.spawnBurst(rect.cx, rect.cy, def.accent, 8, 92);

    if (slot.visualCount >= 3 && !slot.merging) {
      const mergedId = slot.planetId;
      slot.merging = true;
      slot.mergeTimer = MERGE_DURATION;
      this.mergedCounts[mergedId] = (this.mergedCounts[mergedId] || 0) + 1;
      audio.playMerge();
      this.spawnBurst(rect.cx, rect.cy, def.base, 24, 185);
      this.spawnBurst(rect.cx, rect.cy, '#ffffff', 12, 130);
      this.floatingTexts.push({
        x: rect.cx,
        y: rect.cy - rect.r * 0.85,
        text: this.chainCount >= 2 ? `${def.name} 合成！×${this.chainCount}` : `${def.name} 合成！`,
        color: this.chainCount >= 2 ? '#ffe066' : def.accent,
        life: 0,
        maxLife: 1.05,
      });
      // 通知上层触发新星球横幅与全生涯首次解锁特写卡
      this.callbacks.onPlanetMerged?.(mergedId, this.chainCount);
    }

    this.deadlockCheckPending = true;
    this.emitHud();
  }

  tryAutoFillFromTray() {
    if (this.status !== 'playing' || this.paused) return false;
    const layout = this.getLayout();

    for (let ti = 0; ti < this.tray.length; ti++) {
      const traySlot = this.tray[ti];
      if (traySlot.locked || !traySlot.item) continue;
      if (this.flights.some((f) => f.kind === 'toTray' && f.traySlotIdx === ti)) continue;

      const targetIdx = this.findMatchingTargetIndex(traySlot.item.planetId);
      if (targetIdx === -1) continue;

      const item = traySlot.item;
      traySlot.item = null;
      const slot = this.targets[targetIdx];
      slot.logicalCount++;

      this.chainCount++;
      audio.playCascade(this.chainCount);

      const src = layout.trayRects[ti];
      const dst = layout.targetRects[targetIdx];
      this.launchFlight(
        item,
        src.cx,
        src.cy,
        dst.cx,
        dst.cy,
        'autoFill',
        targetIdx,
        undefined,
        () => this.onShardArriveTarget(targetIdx, item.variant),
      );
      this.emitHud();
      return true;
    }
    return false;
  }

  evaluateOutcome() {
    if (this.status !== 'playing') return;

    const anyTargetActive = this.targets.some((t) => t.planetId !== null || t.merging);
    if (this.targetQueue.length === 0 && !anyTargetActive && this.flights.length === 0) {
      this.status = 'won';
      this.fireworkTimer = 0.05;
      audio.playWin();
      sdk.happytime();
      sdk.gameplayStop();
      const hud = this.getHud();
      this.callbacks.onHudChange?.(hud);
      this.callbacks.onWin?.(hud);
      return;
    }

    if (this.flights.length > 0) return;
    if (this.targets.some((t) => t.merging || t.refillDelay > 0)) return;

    const hasAutoMatch = this.tray.some(
      (s) => !s.locked && s.item !== null && this.findMatchingTargetIndex(s.item.planetId) !== -1,
    );
    if (hasAutoMatch) return;

    if (this.findFreeTrayIndex() !== -1) return;

    const hasDirectMove = this.columns.some(
      (col) => col.length > 0 && this.findMatchingTargetIndex(col[0].planetId) !== -1,
    );
    if (!hasDirectMove) {
      this.status = 'deadlock';
      audio.playFail();
      sdk.gameplayStop();
      const hud = this.getHud();
      this.callbacks.onHudChange?.(hud);
      this.callbacks.onDeadlock?.(hud);
    }
  }

  /**
   * @param {number} x
   * @param {number} y
   * @param {string} color
   * @param {number} count
   * @param {number} speed
   */
  spawnBurst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.35 + Math.random() * 0.75);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        size: 2.2 + Math.random() * 3.8,
        color,
        life: 0,
        maxLife: 0.38 + Math.random() * 0.36,
      });
    }
  }

  async unlockTargetSlot() {
    const lockedIdx = this.targets.findIndex((t) => t.locked);
    if (lockedIdx === -1 || this.busyAd) return false;
    this.busyAd = true;
    const ok = await sdk.requestAd('rewarded', '解锁第 3 目标槽');
    this.busyAd = false;
    if (!ok) {
      this.callbacks.onToast?.('广告未完成，请稍后再试');
      return false;
    }

    const slot = this.targets[lockedIdx];
    slot.locked = false;
    this.fillEmptyTargetsImmediate();
    audio.playUnlock();

    const rect = this.getLayout().targetRects[lockedIdx];
    this.spawnBurst(rect.cx, rect.cy, '#7df5b0', 18, 130);
    this.callbacks.onToast?.('已解锁第 3 目标槽！');

    if (this.status === 'deadlock') {
      this.status = 'playing';
      sdk.gameplayStart();
    }
    this.autoFillCooldown = 0.1;
    this.deadlockCheckPending = true;
    this.emitHud();
    return true;
  }

  /** @param {number} [preferredIdx] */
  async unlockTraySlot(preferredIdx) {
    const idx =
      preferredIdx !== undefined && this.tray[preferredIdx]?.locked
        ? preferredIdx
        : this.tray.findIndex((s) => s.locked);
    if (idx === -1 || this.busyAd) return false;

    this.busyAd = true;
    const ok = await sdk.requestAd('rewarded', '解锁额外收纳格');
    this.busyAd = false;
    if (!ok) {
      this.callbacks.onToast?.('广告未完成，请稍后再试');
      return false;
    }

    this.tray[idx].locked = false;
    audio.playUnlock();

    const rect = this.getLayout().trayRects[idx];
    this.spawnBurst(rect.cx, rect.cy, '#ffd666', 16, 120);
    this.callbacks.onToast?.('已解锁额外收纳格！');

    if (this.status === 'deadlock') {
      this.status = 'playing';
      sdk.gameplayStart();
    }
    this.deadlockCheckPending = true;
    this.emitHud();
    return true;
  }

  async useMagnet() {
    if (this.busyAd) return false;
    let targetIdx = -1;
    let bestCount = -1;
    for (let i = 0; i < this.targets.length; i++) {
      const t = this.targets[i];
      if (!t.locked && !t.merging && t.planetId && t.logicalCount < 3) {
        if (t.logicalCount > bestCount) {
          bestCount = t.logicalCount;
          targetIdx = i;
        }
      }
    }
    if (targetIdx === -1) {
      this.callbacks.onToast?.('当前没有可吸附的目标星球');
      return false;
    }

    this.busyAd = true;
    const ok = await sdk.requestAd('rewarded', '磁铁吸齐目标');
    this.busyAd = false;
    if (!ok) {
      this.callbacks.onToast?.('广告未完成，请稍后再试');
      return false;
    }

    if (this.status === 'deadlock') {
      this.status = 'playing';
      sdk.gameplayStart();
    }

    this.pushHistory();
    const slot = this.targets[targetIdx];
    const pid = /** @type {PlanetId} */ (slot.planetId);
    let need = 3 - slot.logicalCount;
    const layout = this.getLayout();
    const dst = layout.targetRects[targetIdx];

    audio.playBooster();
    this.chainCount = Math.max(1, this.chainCount + 1);

    for (let ti = 0; ti < this.tray.length && need > 0; ti++) {
      const ts = this.tray[ti];
      if (!ts.locked && ts.item && ts.item.planetId === pid) {
        const item = ts.item;
        ts.item = null;
        slot.logicalCount++;
        need--;
        const src = layout.trayRects[ti];
        this.launchFlight(
          item,
          src.cx,
          src.cy,
          dst.cx,
          dst.cy,
          'magnet',
          targetIdx,
          undefined,
          () => this.onShardArriveTarget(targetIdx, item.variant),
        );
      }
    }

    for (let r = 0; need > 0 && r < 40; r++) {
      for (let c = 0; c < this.columns.length && need > 0; c++) {
        const col = this.columns[c];
        const matchRow = col.findIndex((s) => s.planetId === pid);
        if (matchRow === -1) continue;
        const [item] = col.splice(matchRow, 1);
        // 修复下落方向：被吸走碎片上方的碎片平滑往下落（+1）
        for (let k = matchRow; k < col.length; k++) {
          col[k].dropOffset += 1;
        }
        slot.logicalCount++;
        need--;
        const src = layout.getCellCenter(c, Math.min(VISIBLE_ROWS - 1, matchRow));
        this.launchFlight(
          item,
          src.x,
          src.y,
          dst.cx,
          dst.cy,
          'magnet',
          targetIdx,
          undefined,
          () => this.onShardArriveTarget(targetIdx, item.variant),
        );
      }
    }

    this.deadlockCheckPending = true;
    this.emitHud();
    return true;
  }

  async useShuffle() {
    if (this.status !== 'playing' || this.busyAd || this.paused) return false;
    const totalLeft = this.columns.reduce((acc, col) => acc + col.length, 0);
    if (totalLeft <= 1) {
      this.callbacks.onToast?.('剩余碎片已无需重排');
      return false;
    }

    this.busyAd = true;
    const ok = await sdk.requestAd('rewarded', '重排星碎队列');
    this.busyAd = false;
    if (!ok) {
      this.callbacks.onToast?.('广告未完成，请稍后再试');
      return false;
    }

    this.pushHistory();
    const activeIds = this.targets
      .filter((t) => !t.locked && !t.merging && t.planetId !== null && t.logicalCount < 3)
      .map((t) => /** @type {PlanetId} */ (t.planetId));

    this.columns = shuffleRemainingShards(this.columns, activeIds);
    for (const col of this.columns) {
      for (let r = 0; r < col.length; r++) {
        // 正向偏移：重排后从上方平滑落入新槽位
        col[r].dropOffset = Math.min(2.0, 0.55 + r * 0.16);
      }
    }

    audio.playBooster();
    this.callbacks.onToast?.('队列已重新洗牌！');
    this.deadlockCheckPending = true;
    this.emitHud();
    return true;
  }

  async useUndo() {
    if (this.status !== 'playing' || this.busyAd || this.paused) return false;
    if (this.history.length === 0) {
      this.callbacks.onToast?.('没有可撤回的步骤');
      return false;
    }

    this.busyAd = true;
    const ok = await sdk.requestAd('rewarded', '撤回上一步');
    this.busyAd = false;
    if (!ok) {
      this.callbacks.onToast?.('广告未完成，请稍后再试');
      return false;
    }

    const snap = this.history.pop();
    if (!snap) return false;

    this.flights = [];
    this.columns = snap.columns.map((col) => col.map((s) => ({ ...s })));
    this.targetQueue = snap.targetQueue.slice();
    this.targets = snap.targets.map((t, i) => ({
      locked: this.targets[i]?.locked === false ? false : t.locked,
      planetId: t.planetId,
      filledVariants: t.filledVariants.slice(),
      logicalCount: t.logicalCount,
      visualCount: t.logicalCount,
      merging: false,
      mergeTimer: 0,
      refillDelay: 0,
      enterProgress: 1,
    }));
    this.tray = snap.tray.map((s, i) => ({
      locked: this.tray[i]?.locked === false ? false : s.locked,
      item: s.item ? { ...s.item } : null,
    }));
    this.completedPlanets = snap.completedPlanets;
    this.chainCount = snap.chainCount;
    this.mergedCounts = { ...snap.mergedCounts };
    this.deadlockCheckPending = true;

    audio.playBooster();
    this.callbacks.onToast?.('已撤回上一步');
    this.emitHud();
    return true;
  }

  startLoop() {
    this.lastFrameTime = performance.now();
    const tick = (/** @type {number} */ now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
      this.lastFrameTime = now;
      if (this.active) {
        this.update(dt);
        this.render();
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  /** @param {number} dt */
  update(dt) {
    this.time += dt;

    // 暂停展示新星球卡片时，仅保留星球轻微自转与烟花粒子，冻结计时与飞行
    if (this.paused) {
      return;
    }

    if (this.status === 'playing') {
      this.elapsedSeconds += dt;
      const curSec = Math.floor(this.elapsedSeconds);
      if (curSec !== this.lastDisplayedSec) {
        this.lastDisplayedSec = curSec;
        this.emitHud();
      }
    }

    // 1. 队列掉落插值（从上方平滑落到新槽位）与抖动衰减
    for (const col of this.columns) {
      for (const s of col) {
        if (Math.abs(s.dropOffset) > 0.003) {
          s.dropOffset *= Math.pow(0.00035, dt);
        } else {
          s.dropOffset = 0;
        }
        if (s.shakeTime > 0) {
          s.shakeTime = Math.max(0, s.shakeTime - dt);
        }
      }
    }

    // 2. 飞行动画推进
    for (let i = this.flights.length - 1; i >= 0; i--) {
      const f = this.flights[i];
      f.elapsed += dt;
      if (f.elapsed >= f.duration) {
        this.flights.splice(i, 1);
        f.onArrive();
      }
    }

    // 3. 目标槽合体与 0.28s 滑入
    for (const slot of this.targets) {
      if (slot.enterProgress < 1) {
        slot.enterProgress = Math.min(1, slot.enterProgress + dt * 3.6);
      }
      if (slot.merging) {
        slot.mergeTimer -= dt;
        if (slot.mergeTimer <= 0) {
          slot.merging = false;
          slot.planetId = null;
          slot.filledVariants = [];
          slot.logicalCount = 0;
          slot.visualCount = 0;
          this.completedPlanets++;
          slot.refillDelay = REFILL_DELAY;
          this.emitHud();
          this.deadlockCheckPending = true;
        }
      } else if (!slot.locked && slot.planetId === null && slot.refillDelay > 0) {
        slot.refillDelay -= dt;
        if (slot.refillDelay <= 0) {
          slot.refillDelay = 0;
          if (this.targetQueue.length > 0) {
            slot.planetId = /** @type {PlanetId} */ (this.targetQueue.shift());
            slot.filledVariants = [];
            slot.logicalCount = 0;
            slot.visualCount = 0;
            slot.enterProgress = 0;
            this.autoFillCooldown = 0.08;
            this.deadlockCheckPending = true;
          }
        }
      }
    }

    // 4. 自动补位检查
    if (this.autoFillCooldown > 0) {
      this.autoFillCooldown -= dt;
    } else if (this.tryAutoFillFromTray()) {
      this.autoFillCooldown = 0.085;
    }

    // 5. 粒子与飘字
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy = p.vy * 0.94 + 35 * dt;
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life += dt;
      ft.y -= 36 * dt;
      if (ft.life >= ft.maxLife) {
        this.floatingTexts.splice(i, 1);
      }
    }

    // 6. 胜利烟花
    if (this.status === 'won') {
      this.fireworkTimer -= dt;
      if (this.fireworkTimer <= 0) {
        this.fireworkTimer = 0.55;
        const colors = ['#ffe066', '#52c8ff', '#ff7fb8', '#7df5b0', '#c892ff'];
        this.spawnBurst(
          this.width * (0.2 + Math.random() * 0.6),
          this.height * (0.2 + Math.random() * 0.4),
          colors[Math.floor(Math.random() * colors.length)],
          20,
          170,
        );
      }
    }

    if (this.deadlockCheckPending && this.flights.length === 0) {
      this.deadlockCheckPending = false;
      this.evaluateOutcome();
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    this.renderStarfield(ctx);
    const layout = this.getLayout();
    this.renderTargetZone(ctx, layout);
    this.renderQueueZone(ctx, layout);
    this.renderTrayZone(ctx, layout);
    this.renderFlights(ctx, layout);
    this.renderParticles(ctx);
    this.renderFloatingTexts(ctx);

    ctx.restore();
  }

  /** @param {CanvasRenderingContext2D} ctx */
  renderStarfield(ctx) {
    ctx.clearRect(0, 0, this.width, this.height);
    for (const st of this.stars) {
      const alpha = st.a * (0.55 + 0.45 * Math.sin(this.time * st.sp + st.x * 20));
      ctx.fillStyle = `rgba(222, 238, 255, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(st.x * this.width, st.y * this.height, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {ReturnType<PlanetSortGame['getLayout']>} layout
   */
  renderTargetZone(ctx, layout) {
    for (let i = 0; i < 3; i++) {
      const r = layout.targetRects[i];
      const slot = this.targets[i];
      if (!slot) continue;

      ctx.save();
      roundRectPath(ctx, r.x, r.y, r.w, r.h, 16);
      const grad = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
      if (slot.locked) {
        grad.addColorStop(0, 'rgba(30, 36, 70, 0.52)');
        grad.addColorStop(1, 'rgba(18, 22, 46, 0.72)');
      } else {
        grad.addColorStop(0, 'rgba(42, 58, 112, 0.55)');
        grad.addColorStop(1, 'rgba(18, 26, 58, 0.78)');
      }
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.strokeStyle = slot.locked
        ? 'rgba(255, 210, 120, 0.36)'
        : slot.planetId
          ? 'rgba(130, 200, 255, 0.42)'
          : 'rgba(255,255,255,0.14)';
      ctx.lineWidth = slot.locked ? 1.5 : 1.3;
      if (slot.locked) ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      if (slot.locked) {
        drawLockIcon(ctx, r.cx, r.cy + 2, Math.min(26, r.h * 0.25), '#ffd573');
        ctx.fillStyle = 'rgba(255, 225, 145, 0.9)';
        ctx.font = '600 11px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('广告解锁', r.cx, r.y + r.h - 10);
        continue;
      }

      if (!slot.planetId) {
        ctx.fillStyle = 'rgba(200, 215, 255, 0.38)';
        ctx.font = '500 11px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(this.targetQueue.length > 0 ? '即将出现' : '已全部完成', r.cx, r.cy + 10);
        continue;
      }

      const enterScale = easeOutCubic(slot.enterProgress);
      const def = PLANET_MAP[slot.planetId];

      ctx.save();
      ctx.translate(r.cx, r.cy);
      if (slot.merging) {
        const p = 1 - Math.max(0, slot.mergeTimer / MERGE_DURATION);
        const s = p < 0.45 ? 1 + p * 0.52 : Math.max(0.08, 1.24 - (p - 0.45) * 2.0);
        ctx.scale(s, s);
        const alpha = Math.max(0, 1 - Math.max(0, (p - 0.55) * 2.2));
        drawSpinningPlanet(ctx, slot.planetId, 0, 0, r.r, this.time + i * 1.4, alpha);
        ctx.restore();
      } else {
        const yOff = (1 - enterScale) * -20;
        ctx.translate(0, yOff);
        ctx.scale(0.65 + enterScale * 0.35, 0.65 + enterScale * 0.35);
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 3.5 + i);
        drawTargetPlanet(ctx, slot.planetId, 0, 0, r.r, slot.filledVariants, this.time + i * 1.1, pulse * 0.3);
        ctx.restore();

        // 名称 + 计数放在光环下方独立区域，彻底避免重叠
        ctx.fillStyle = def.accent;
        ctx.font = '700 11px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${def.name} · ${slot.visualCount}/3`, r.cx, r.y + r.h - 9);
      }
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {ReturnType<PlanetSortGame['getLayout']>} layout
   */
  renderQueueZone(ctx, layout) {
    const q = layout.queueArea;

    for (let c = 0; c < this.columns.length; c++) {
      const colX = q.startX + c * (q.colW + q.colGap);
      roundRectPath(ctx, colX, q.y, q.colW, q.h, 16);
      const colGrad = ctx.createLinearGradient(0, q.y, 0, q.y + q.h);
      colGrad.addColorStop(0, 'rgba(18, 28, 66, 0.08)');
      colGrad.addColorStop(0.75, 'rgba(26, 40, 92, 0.28)');
      colGrad.addColorStop(1, 'rgba(66, 118, 210, 0.26)');
      ctx.fillStyle = colGrad;
      ctx.fill();

      const bottomCenter = layout.getCellCenter(c, 0);
      const hasShard = this.columns[c].length > 0;
      const isHover = this.hoverCell?.col === c && this.hoverCell?.row === 0;
      const isHit = hasShard && this.findMatchingTargetIndex(this.columns[c][0].planetId) !== -1;

      if (hasShard) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(bottomCenter.x, bottomCenter.y, q.shardRadius * (isHover ? 1.08 : 0.98), 0, Math.PI * 2);
        ctx.fillStyle = isHit
          ? 'rgba(120, 255, 200, 0.14)'
          : isHover
            ? 'rgba(140, 195, 255, 0.18)'
            : 'rgba(255, 255, 255, 0.05)';
        ctx.fill();
        ctx.strokeStyle = isHit
          ? `rgba(120, 255, 200, ${(0.48 + 0.3 * Math.sin(this.time * 5 + c)).toFixed(2)})`
          : isHover
            ? 'rgba(170, 215, 255, 0.72)'
            : 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = isHit || isHover ? 2 : 1.2;
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(q.x - 16, q.y - 8, q.w + 32, q.h + 24);
    ctx.clip();

    for (let c = 0; c < this.columns.length; c++) {
      const col = this.columns[c];
      const maxDraw = Math.min(VISIBLE_ROWS + 1, col.length);
      for (let r = maxDraw - 1; r >= 0; r--) {
        const shard = col[r];
        const visualRow = r + shard.dropOffset;
        if (visualRow > VISIBLE_ROWS + 0.65) continue;

        const basePos = layout.getCellCenter(c, visualRow);
        const shakeX = shard.shakeTime > 0 ? Math.sin(shard.shakeTime * 55) * 5.5 : 0;
        const bobY = r === 0 ? Math.sin(this.time * 2.6 + shard.id) * 1.4 : 0;
        const x = basePos.x + shakeX;
        const y = basePos.y + bobY;

        const clamped = Math.max(0, Math.min(4.8, visualRow));
        const scale = r === 0 && this.hoverCell?.col === c ? 1.09 : 1 - clamped * 0.062;
        const alpha =
          clamped > VISIBLE_ROWS - 1
            ? Math.max(0, (VISIBLE_ROWS - clamped + 0.2) * 0.55)
            : 1 - clamped * 0.1;
        const brightness = r === 0 ? 1 : Math.max(0.5, 0.88 - clamped * 0.09);

        ctx.save();
        ctx.globalAlpha = Math.max(0.08, Math.min(1, alpha));
        drawSpinningShard(
          ctx,
          shard.planetId,
          shard.variant,
          x,
          y,
          q.shardRadius * scale,
          this.time * shard.spinMul + shard.spinOffset,
          brightness,
        );
        ctx.restore();
      }

      const hiddenCount = col.length - VISIBLE_ROWS;
      if (hiddenCount > 0) {
        const colCenterX = q.startX + c * (q.colW + q.colGap) + q.colW / 2;
        ctx.fillStyle = 'rgba(20, 30, 68, 0.82)';
        roundRectPath(ctx, colCenterX - 18, q.y + 4, 36, 17, 9);
        ctx.fill();
        ctx.fillStyle = 'rgba(186, 218, 255, 0.9)';
        ctx.font = '600 10px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`+${hiddenCount}`, colCenterX, q.y + 16);
      }
    }

    ctx.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {ReturnType<PlanetSortGame['getLayout']>} layout
   */
  renderTrayZone(ctx, layout) {
    const p = layout.trayPanel;
    ctx.save();
    roundRectPath(ctx, p.x, p.y, p.w, p.h, 18);
    ctx.fillStyle = 'rgba(16, 22, 52, 0.68)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(130, 175, 255, 0.24)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = 'rgba(190, 215, 255, 0.72)';
    ctx.font = '600 10px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('临时收纳区', p.x + 12, p.y + 14);
    ctx.restore();

    for (let i = 0; i < 6; i++) {
      const r = layout.trayRects[i];
      const slot = this.tray[i];
      if (!slot) continue;

      ctx.save();
      roundRectPath(ctx, r.x, r.y, r.w, r.h, 13);
      if (slot.locked) {
        ctx.fillStyle = 'rgba(28, 32, 62, 0.55)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 210, 120, 0.42)';
        ctx.setLineDash([4, 3]);
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.setLineDash([]);
        drawLockIcon(ctx, r.cx, r.cy - 2, r.w * 0.34, '#ffd573');
        ctx.fillStyle = 'rgba(255, 225, 145, 0.85)';
        ctx.font = '600 9px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('解锁', r.cx, r.y + r.h - 6);
      } else {
        ctx.fillStyle = slot.item ? 'rgba(42, 62, 120, 0.55)' : 'rgba(12, 18, 42, 0.55)';
        ctx.fill();
        ctx.strokeStyle = slot.item ? 'rgba(145, 215, 255, 0.52)' : 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 1.3;
        ctx.stroke();

        const incoming = this.flights.some((f) => f.kind === 'toTray' && f.traySlotIdx === i);
        if (slot.item && !incoming) {
          drawSpinningShard(
            ctx,
            slot.item.planetId,
            slot.item.variant,
            r.cx,
            r.cy,
            r.w * 0.4,
            this.time * slot.item.spinMul + slot.item.spinOffset,
            1,
          );
        }
      }
      ctx.restore();
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {ReturnType<PlanetSortGame['getLayout']>} layout
   */
  renderFlights(ctx, layout) {
    for (const f of this.flights) {
      const t = easeInOutQuad(Math.min(1, f.elapsed / f.duration));
      const inv = 1 - t;
      const x = inv * inv * f.startX + 2 * inv * t * f.ctrlX + t * t * f.endX;
      const y = inv * inv * f.startY + 2 * inv * t * f.ctrlY + t * t * f.endY;
      const scale = f.kind === 'magnet' ? 1.08 + Math.sin(t * Math.PI) * 0.25 : 1 + Math.sin(t * Math.PI) * 0.14;
      drawSpinningShard(
        ctx,
        f.planetId,
        f.variant,
        x,
        y,
        layout.queueArea.shardRadius * 0.9 * scale,
        this.time * 1.6 + f.spinOffset,
        1,
      );
    }
  }

  /** @param {CanvasRenderingContext2D} ctx */
  renderParticles(ctx) {
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.4 + alpha * 0.6), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  /** @param {CanvasRenderingContext2D} ctx */
  renderFloatingTexts(ctx) {
    for (const ft of this.floatingTexts) {
      const alpha = Math.max(0, 1 - ft.life / ft.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '800 15px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0,0,0,0.68)';
      ctx.shadowBlur = 8;
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }
}
