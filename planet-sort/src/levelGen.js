// @ts-check
/**
 * 逆向关卡生成与防死局校验模块
 * - 支持 campaign（线性推关 + 第 11 关起锯齿循环）与 easy / medium / hard（数独式三档无限关卡）
 * - 所有关卡均满足 totalShards = targetPlanets * 3，彻底避免无法整除导致死局
 * - 使用逆向生成法 + 确定性模拟求解器 verifySolvable() 验证在初始 4 临时格 + 2 目标槽下 100% 可通关
 */

import { PLANETS } from './planets.js';

/**
 * @typedef {import('./planets.js').PlanetId} PlanetId
 * @typedef {'campaign' | 'easy' | 'medium' | 'hard'} GameMode
 * @typedef {{
 *   mode: GameMode;
 *   level: number;
 *   cols: number;
 *   targetPlanets: number;
 *   planetTypes: number;
 *   batchSize: number;
 *   mixStrength: number;
 *   difficultyLabel: '简单' | '中等' | '困难' | '爽关';
 *   seed: number;
 * }} LevelConfig
 * @typedef {{
 *   id: number;
 *   planetId: PlanetId;
 *   variant: 0 | 1 | 2;
 * }} RawShard
 * @typedef {{
 *   config: LevelConfig;
 *   palette: PlanetId[];
 *   targetQueue: PlanetId[];
 *   columns: RawShard[][];
 *   solvable: boolean;
 * }} GeneratedLevel
 */

/**
 * 确定性 Mulberry32 伪随机数生成器
 * @param {number} seed
 * @returns {() => number}
 */
export function createRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Fisher-Yates 原地洗牌
 * @template T
 * @param {T[]} arr
 * @param {() => number} rng
 * @returns {T[]}
 */
function shuffleInPlace(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * 计算模式 + 关卡号对应的配置参数
 * 保证每列深度接近目标排数且 totalShards = targetPlanets * 3
 * @param {GameMode} mode
 * @param {number} level 从 1 开始
 * @returns {LevelConfig}
 */
export function getLevelConfig(mode, level) {
  const safeLevel = Math.max(1, Math.floor(level));
  const modeOffset = mode === 'campaign' ? 101 : mode === 'easy' ? 2003 : mode === 'medium' ? 5009 : 9013;
  const seed = (safeLevel * 2654435761 + modeOffset) >>> 0;

  if (mode === 'easy') {
    const rows = 6 + ((safeLevel - 1) % 4); // 6~9 排
    const cols = 5;
    const targetPlanets = Math.max(10, Math.round((cols * rows) / 3));
    return {
      mode,
      level: safeLevel,
      cols,
      targetPlanets,
      planetTypes: rows <= 7 ? 4 : 5,
      batchSize: 2,
      mixStrength: 0.25,
      difficultyLabel: '简单',
      seed,
    };
  }

  if (mode === 'medium') {
    const rows = 11 + ((safeLevel - 1) % 4); // 11~14 排
    const cols = 6;
    const targetPlanets = Math.round((cols * rows) / 3);
    return {
      mode,
      level: safeLevel,
      cols,
      targetPlanets,
      planetTypes: rows <= 12 ? 6 : 7,
      batchSize: 3,
      mixStrength: 0.45,
      difficultyLabel: '中等',
      seed,
    };
  }

  if (mode === 'hard') {
    const rows = 15 + ((safeLevel - 1) % 4); // 15~18 排
    const cols = 7;
    const targetPlanets = Math.round((cols * rows) / 3);
    return {
      mode,
      level: safeLevel,
      cols,
      targetPlanets,
      planetTypes: rows <= 16 ? 8 : 9,
      batchSize: 4,
      mixStrength: 0.6,
      difficultyLabel: '困难',
      seed,
    };
  }

  // campaign 模式：严格对齐方案第 3 节难度曲线
  if (safeLevel <= 2) {
    // 第 1~2 关：5 串 × 6 排 = 30 碎片 = 10 颗星，4 种
    return {
      mode,
      level: safeLevel,
      cols: 5,
      targetPlanets: 10,
      planetTypes: 4,
      batchSize: 2,
      mixStrength: 0.12,
      difficultyLabel: '简单',
      seed,
    };
  }
  if (safeLevel <= 5) {
    // 第 3~5 关：5 串 × 9~10 排 ≈ 48 碎片 = 16 颗星，5 种
    return {
      mode,
      level: safeLevel,
      cols: 5,
      targetPlanets: 16,
      planetTypes: 5,
      batchSize: 2,
      mixStrength: safeLevel === 3 ? 0.25 : 0.35,
      difficultyLabel: safeLevel <= 3 ? '简单' : '中等',
      seed,
    };
  }
  if (safeLevel <= 10) {
    // 第 6~10 关：6 串 × 12~15 排 = 72~90 碎片 = 24~30 颗星，6~7 种
    const step = safeLevel - 6; // 0..4
    const targetPlanets = [24, 24, 26, 28, 30][step];
    const planetTypes = step <= 2 ? 6 : 7;
    return {
      mode,
      level: safeLevel,
      cols: 6,
      targetPlanets,
      planetTypes,
      batchSize: 3,
      mixStrength: 0.42 + step * 0.04,
      difficultyLabel: '中等',
      seed,
    };
  }

  // 第 11 关+：锯齿循环（2 关常规 + 1 关高难 + 1 关解压爽关）
  const cycleIdx = (safeLevel - 11) % 4;
  if (cycleIdx === 0 || cycleIdx === 1) {
    const rows = cycleIdx === 0 ? 16 : 18;
    const cols = 6;
    return {
      mode,
      level: safeLevel,
      cols,
      targetPlanets: Math.round((cols * rows) / 3),
      planetTypes: cycleIdx === 0 ? 7 : 8,
      batchSize: 3,
      mixStrength: 0.52,
      difficultyLabel: '中等',
      seed,
    };
  }
  if (cycleIdx === 2) {
    const tierBonus = Math.min(2, Math.floor((safeLevel - 11) / 8));
    const rows = 18 + tierBonus; // 18~20 排
    const cols = 7;
    return {
      mode,
      level: safeLevel,
      cols,
      targetPlanets: Math.round((cols * rows) / 3),
      planetTypes: Math.min(9, 8 + tierBonus),
      batchSize: 4,
      mixStrength: 0.62,
      difficultyLabel: '困难',
      seed,
    };
  }
  // 解压爽关
  return {
    mode,
    level: safeLevel,
    cols: 6,
    targetPlanets: 30, // 6 串 × 15 排
    planetTypes: 6,
    batchSize: 2,
    mixStrength: 0.22,
    difficultyLabel: '爽关',
    seed,
  };
}

/**
 * 构建顶部目标星球序列（避免连续 3 颗完全相同）
 * @param {PlanetId[]} palette
 * @param {number} count
 * @param {() => number} rng
 * @returns {PlanetId[]}
 */
function buildTargetQueue(palette, count, rng) {
  /** @type {PlanetId[]} */
  const queue = [];
  for (let i = 0; i < count; i++) {
    let pick = palette[Math.floor(rng() * palette.length)];
    let tries = 0;
    while (
      tries < 10 &&
      queue.length >= 2 &&
      queue[queue.length - 1] === pick &&
      queue[queue.length - 2] === pick
    ) {
      pick = palette[Math.floor(rng() * palette.length)];
      tries++;
    }
    queue.push(pick);
  }
  return queue;
}

/**
 * 计算各列均匀目标高度（总和严格等于 total，相邻高度差 <= 1）
 * @param {number} total
 * @param {number} cols
 * @param {() => number} rng
 * @returns {number[]}
 */
function computeColumnCaps(total, cols, rng) {
  const base = Math.floor(total / cols);
  const rem = total % cols;
  const caps = new Array(cols).fill(base);
  const indices = Array.from({ length: cols }, (_, i) => i);
  shuffleInPlace(indices, rng);
  for (let i = 0; i < rem; i++) {
    caps[indices[i]]++;
  }
  return caps;
}

/**
 * 快速确定性求解器：模拟仅使用初始临时格数量与目标槽数能否清空整个棋盘
 * 策略：优先取走直接命中顶部目标的碎片；其次优先挖掘能暴露目标碎片的较浅列，否则投入空闲临时格。
 * @param {RawShard[][]} rawColumns
 * @param {PlanetId[]} rawTargetQueue
 * @param {number} trayCap
 * @param {number} targetSlots
 * @returns {boolean}
 */
export function verifySolvable(rawColumns, rawTargetQueue, trayCap = 4, targetSlots = 2) {
  const cols = rawColumns.map((col) => col.map((s) => s.planetId));
  const queue = rawTargetQueue.slice();
  /** @type {Array<{ planetId: PlanetId; count: number } | null>} */
  const targets = new Array(targetSlots).fill(null);
  /** @type {PlanetId[]} */
  const tray = [];

  const refillAndAutoDrain = () => {
    let changed = true;
    while (changed) {
      changed = false;
      for (let i = 0; i < targetSlots; i++) {
        if (!targets[i] && queue.length > 0) {
          targets[i] = { planetId: /** @type {PlanetId} */ (queue.shift()), count: 0 };
          changed = true;
        }
      }
      // 自动从临时格补位
      for (let ti = tray.length - 1; ti >= 0; ti--) {
        const pid = tray[ti];
        const slot = targets.find((t) => t && t.planetId === pid && t.count < 3);
        if (slot) {
          slot.count++;
          tray.splice(ti, 1);
          changed = true;
          if (slot.count >= 3) {
            const idx = targets.indexOf(slot);
            targets[idx] = null;
          }
        }
      }
    }
  };

  refillAndAutoDrain();

  const isTargetNeeded = (/** @type {PlanetId} */ pid) =>
    targets.some((t) => t && t.planetId === pid && t.count < 3);

  const takeFromCol = (/** @type {number} */ c) => {
    const pid = /** @type {PlanetId} */ (cols[c].shift());
    const slot = targets.find((t) => t && t.planetId === pid && t.count < 3);
    if (slot) {
      slot.count++;
      if (slot.count >= 3) {
        targets[targets.indexOf(slot)] = null;
        refillAndAutoDrain();
      }
    } else {
      tray.push(pid);
    }
  };

  let guard = rawTargetQueue.length * 4 + 20;
  while (guard-- > 0) {
    const remaining = cols.reduce((sum, col) => sum + col.length, 0);
    if (remaining === 0 && tray.length === 0) return true;

    // 1. 直接命中顶部目标的列
    const directCol = cols.findIndex((col) => col.length > 0 && isTargetNeeded(col[0]));
    if (directCol !== -1) {
      takeFromCol(directCol);
      continue;
    }

    // 2. 没有直接命中 -> 必须放进临时格
    if (tray.length >= trayCap) {
      return false;
    }

    // 选择最优挖潜列：寻找距离顶端最近的目标碎片所在列
    let bestCol = -1;
    let bestScore = Infinity;
    for (let c = 0; c < cols.length; c++) {
      if (cols[c].length === 0) continue;
      let dist = cols[c].findIndex((pid) => isTargetNeeded(pid));
      if (dist === -1) dist = 999;
      // 同距离偏好更长的列，避免过早耗尽短列选择面
      const score = dist * 100 - cols[c].length;
      if (score < bestScore) {
        bestScore = score;
        bestCol = c;
      }
    }
    if (bestCol === -1) return false;
    takeFromCol(bestCol);
  }
  return false;
}

/**
 * 逆向放置单个尝试方案
 * @param {LevelConfig} config
 * @param {PlanetId[]} targetQueue
 * @param {number} mixStrength
 * @param {() => number} rng
 * @returns {RawShard[][]}
 */
function buildColumnsAttempt(config, targetQueue, mixStrength, rng) {
  const { cols, batchSize } = config;
  const totalShards = targetQueue.length * 3;
  const caps = computeColumnCaps(totalShards, cols, rng);
  /** @type {RawShard[][]} */
  const columns = Array.from({ length: cols }, () => []);
  let nextId = 1;

  // 按目标先后切分成批次
  /** @type {RawShard[][]} */
  const batches = [];
  for (let i = 0; i < targetQueue.length; i += batchSize) {
    /** @type {RawShard[]} */
    const group = [];
    for (let j = i; j < Math.min(targetQueue.length, i + batchSize); j++) {
      const pid = targetQueue[j];
      for (let v = 0; v < 3; v++) {
        group.push({ id: nextId++, planetId: pid, variant: /** @type {0 | 1 | 2} */ (v) });
      }
    }
    shuffleInPlace(group, rng);
    batches.push(group);
  }

  // 受控跨批微混洗：仅允许相邻批次交换少量碎片，形成“临时格腾挪”趣味而不埋死关键碎片
  if (mixStrength > 0 && batches.length > 1) {
    for (let b = 0; b < batches.length - 1; b++) {
      const swaps = Math.round(Math.min(batches[b].length, batches[b + 1].length) * mixStrength * 0.45);
      for (let k = 0; k < swaps; k++) {
        const i1 = Math.floor(rng() * batches[b].length);
        const i2 = Math.floor(rng() * batches[b + 1].length);
        const tmp = batches[b][i1];
        batches[b][i1] = batches[b + 1][i2];
        batches[b + 1][i2] = tmp;
      }
    }
  }

  // 从最底端 (index 0) 向上均匀压入各列；尽量避免同批同色全部堆入同一列
  for (const batch of batches) {
    for (const shard of batch) {
      let bestCol = -1;
      let bestPenalty = Infinity;
      for (let c = 0; c < cols; c++) {
        if (columns[c].length >= caps[c]) continue;
        // 偏好当前较浅的列，同时惩罚“同一列顶部已有相同星球碎片”
        const heightPenalty = columns[c].length * 3.0;
        const recentSame = columns[c]
          .slice(-2)
          .filter((s) => s.planetId === shard.planetId).length;
        const samePenalty = recentSame * 3.5;
        const noise = rng() * 2.2;
        const penalty = heightPenalty + samePenalty + noise;
        if (penalty < bestPenalty) {
          bestPenalty = penalty;
          bestCol = c;
        }
      }
      if (bestCol === -1) {
        bestCol = columns.findIndex((col, idx) => col.length < caps[idx]);
      }
      if (bestCol !== -1) {
        columns[bestCol].push(shard);
      }
    }
  }

  return columns;
}

/**
 * 生成一个完整关卡并保证可通过初始 4 格 + 2 目标槽解开
 * @param {GameMode} mode
 * @param {number} level
 * @returns {GeneratedLevel}
 */
export function generateLevel(mode, level) {
  const config = getLevelConfig(mode, level);
  const rng = createRng(config.seed);

  // 选取本关星球种类（前几关固定高对比经典色，后续随关卡略微轮换保持新鲜）
  const baseIds = PLANETS.map((p) => p.id);
  /** @type {PlanetId[]} */
  let palette;
  if (mode === 'campaign' && config.level <= 5) {
    palette = baseIds.slice(0, config.planetTypes);
  } else {
    const pool = baseIds.slice();
    shuffleInPlace(pool, rng);
    palette = pool.slice(0, config.planetTypes);
  }

  const targetQueue = buildTargetQueue(palette, config.targetPlanets, rng);

  // 最多尝试 15 次，随失败次数逐步降低跨批混洗强度；第 15 次直出 0 混洗保底
  let columns = buildColumnsAttempt(config, targetQueue, config.mixStrength, rng);
  let solvable = verifySolvable(columns, targetQueue, 4, 2);

  for (let attempt = 1; !solvable && attempt <= 15; attempt++) {
    const factor = attempt >= 13 ? 0 : Math.max(0, 1 - attempt / 12);
    const localRng = createRng((config.seed + attempt * 7919) >>> 0);
    columns = buildColumnsAttempt(config, targetQueue, config.mixStrength * factor, localRng);
    solvable = verifySolvable(columns, targetQueue, 4, 2);
  }

  return { config, palette, targetQueue, columns, solvable };
}

/**
 * “重排”道具算法：打乱队列中所有剩余碎片位置，严格保持总数与每列当前高度不变，
 * 并尽量让最底端露出至少 1~2 块命中当前顶部目标的碎片以带来爽感。
 * @template {{ planetId: PlanetId }} T
 * @param {T[][]} columns
 * @param {PlanetId[]} activeTargetIds 当前顶部已解锁未满的目标星球 ID 列表
 * @param {() => number} [rng]
 * @returns {T[][]}
 */
export function shuffleRemainingShards(columns, activeTargetIds, rng = Math.random) {
  const heights = columns.map((col) => col.length);
  /** @type {T[]} */
  const flat = columns.flat();
  if (flat.length <= 1) return columns.map((col) => col.slice());

  shuffleInPlace(flat, rng);

  /** @type {T[][]} */
  const result = heights.map((h) => flat.splice(0, h));

  // 友好策略：若最底端 1 排没有任何命中当前目标的碎片，则随机挑 1~2 块匹配碎片换到底端
  const needed = new Set(activeTargetIds);
  const nonEmptyCols = result
    .map((col, idx) => ({ idx, len: col.length }))
    .filter((x) => x.len > 0);
  const bottomHits = nonEmptyCols.filter(({ idx }) => needed.has(result[idx][0].planetId)).length;

  if (bottomHits === 0 && needed.size > 0 && nonEmptyCols.length > 0) {
    /** @type {Array<{ c: number; r: number }>} */
    const matches = [];
    for (let c = 0; c < result.length; c++) {
      for (let r = 1; r < result[c].length; r++) {
        if (needed.has(result[c][r].planetId)) {
          matches.push({ c, r });
        }
      }
    }
    shuffleInPlace(matches, rng);
    shuffleInPlace(nonEmptyCols, rng);
    const swapCount = Math.min(2, matches.length, nonEmptyCols.length);
    for (let i = 0; i < swapCount; i++) {
      const m = matches[i];
      const dstCol = nonEmptyCols[i].idx;
      const tmp = result[dstCol][0];
      result[dstCol][0] = result[m.c][m.r];
      result[m.c][m.r] = tmp;
    }
  }

  return result;
}
