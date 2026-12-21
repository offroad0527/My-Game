/* 两层奇葩混搭配方库：第一层 9 个隐藏彩蛋配方，第二层通用兜底正反馈。 */
(() => {
  const baseItems = [
    { id: "fan", name: "电风扇", action: "往前吹", emoji: "🌀", source: "森林/拾荒" },
    { id: "toaster", name: "烤面包机", action: "往上弹出", emoji: "🍞", source: "海岸/拾荒" },
    { id: "alarm", name: "闹钟", action: "定时震动", emoji: "⏰", source: "遗迹/拾荒" },
    { id: "lamp", name: "桌面台灯", action: "聚光照射", emoji: "💡", source: "森林/遗迹" },
    { id: "radio", name: "复古收音机", action: "高频广播", emoji: "📻", source: "海岸/拾荒" }
  ];

  const attrParts = [
    { id: "chili", name: "辣椒核心", attr: "火/辣", adj: "暴躁微辣", emoji: "🌶️", fx: "fx-flame", source: "森林/残骸" },
    { id: "rocket", name: "火箭喷嘴", attr: "超强推力", adj: "超音速", emoji: "🚀", fx: "fx-rocket", source: "遗迹/首领" },
    { id: "spring", name: "弹簧腿", attr: "跳跃", adj: "乱蹦", emoji: "🦘", fx: "fx-bounce", source: "森林/残骸" },
    { id: "magnet", name: "强磁线圈", attr: "磁吸", adj: "吸铁", emoji: "🧲", fx: "fx-spark", source: "海岸/残骸" },
    { id: "ice", name: "液氮胶囊", attr: "极寒", adj: "冰镇", emoji: "🧊", fx: "fx-frost", source: "海岸/首领" },
    { id: "disco", name: "霓虹灯球", attr: "蹦迪", adj: "闪耀", emoji: "🪩", fx: "fx-disco", source: "遗迹/残骸" }
  ];

  const easterEggs = [
    {
      id: "flamethrower-fan",
      itemId: "fan",
      partId: "chili",
      name: "喷火扇",
      emoji: "🔥🌀",
      badge: "火焰发明家",
      buff: "flameShield",
      desc: "【主武器·热能】往前吹出烈焰风暴，扇飞敌雷与小弹，专克磁极机甲。"
    },
    {
      id: "icbm-toast",
      itemId: "toaster",
      partId: "rocket",
      name: "洲际吐司导弹",
      emoji: "🍞🚀",
      badge: "吐司航天局",
      buff: "leap",
      leapSteps: 4,
      desc: "【主武器·引力】发射绕盾追踪吐司导弹，专克极寒冰山巨兽。"
    },
    {
      id: "runaway-clock",
      itemId: "alarm",
      partId: "spring",
      name: "逃跑闹钟",
      emoji: "⏰🦘",
      badge: "赖床克星",
      buff: "jumpBoost",
      desc: "【外挂·引力】释放绝技高频震碎冰山锁、超频连射并加 8 护盾。"
    },
    {
      id: "disco-lamp",
      itemId: "lamp",
      partId: "disco",
      name: "迪斯科星云灯",
      emoji: "💡🪩",
      badge: "星际舞王",
      buff: "stars",
      desc: "【外挂·磁能】释放绝技强磁彩球清剿虫群酸液并加 10 护盾。"
    },
    {
      id: "ufo-vacuum",
      itemId: "radio",
      partId: "magnet",
      name: "外星信号吸尘器",
      emoji: "📻🧲",
      badge: "频率猎手",
      buff: "loot",
      desc: "【主武器·磁能】全屏吸取战利品并克制虫族，专克异形虫母。"
    },
    {
      id: "blizzard-ac",
      itemId: "fan",
      partId: "ice",
      name: "暴风雪空调",
      emoji: "🌀❄️",
      badge: "冰爽大师",
      buff: "frostArmor",
      desc: "【外挂·冷凝】释放绝技冻结敌舰、浇灭火山岩浆并加 10 护盾。"
    },
    {
      id: "pogo-toaster",
      itemId: "toaster",
      partId: "spring",
      name: "无限弹射吐司塔",
      emoji: "🍞🦘",
      badge: "弹射厨神",
      buff: "energy",
      desc: "【主武器·生物能】吐司在敌机间连环弹跳 3 次，专克岩石精怪。"
    },
    {
      id: "hot-mic-radio",
      itemId: "radio",
      partId: "chili",
      name: "热麦喷火收音机",
      emoji: "📻🌶️",
      badge: "热麦DJ",
      buff: "hotMic",
      desc: "【外挂·热能】释放绝技烈焰摇滚破磁吸、夺回瘫痪装备并造成高火伤。"
    },
    {
      id: "fridge-lamp",
      itemId: "lamp",
      partId: "ice",
      name: "深夜冰箱灯",
      emoji: "💡🧊",
      badge: "冰箱守夜人",
      buff: "fridgeArmor",
      desc: "【外挂·冷凝】释放绝技修复 12 船体、浇灭火山岩浆并加 10 护盾。"
    }
  ];

  const DEFAULT_STARTER_STOCK = {
    base: { fan: 1, toaster: 1, alarm: 0, lamp: 0, radio: 0 },
    attr: { chili: 1, rocket: 1, spring: 0, magnet: 0, ice: 0, disco: 0 }
  };

  function ensureStock(journey) {
    if (!journey || typeof journey !== "object") {
      return { base: { ...DEFAULT_STARTER_STOCK.base }, attr: { ...DEFAULT_STARTER_STOCK.attr } };
    }
    const cur = journey.mashupStock;
    const isMissing = !cur || typeof cur !== "object" || typeof cur.base !== "object" || typeof cur.attr !== "object";
    if (isMissing) {
      journey.mashupStock = {
        base: { ...DEFAULT_STARTER_STOCK.base },
        attr: { ...DEFAULT_STARTER_STOCK.attr }
      };
    } else {
      baseItems.forEach((b) => {
        const v = Number(cur.base[b.id]);
        cur.base[b.id] = Number.isFinite(v) && v >= 0 ? Math.floor(v) : (DEFAULT_STARTER_STOCK.base[b.id] || 0);
      });
      attrParts.forEach((a) => {
        const v = Number(cur.attr[a.id]);
        cur.attr[a.id] = Number.isFinite(v) && v >= 0 ? Math.floor(v) : (DEFAULT_STARTER_STOCK.attr[a.id] || 0);
      });
    }
    if (!Number.isInteger(journey.wreckagePods) || journey.wreckagePods < 0) {
      journey.wreckagePods = (journey.threat?.wins || 0) > 0 ? 1 : 0;
    }
    return journey.mashupStock;
  }

  function hydrateJourney(journey, savedData) {
    if (!journey || typeof journey !== "object") return;
    if (savedData && typeof savedData.mashupStock === "object") {
      journey.mashupStock = { base: { ...(savedData.mashupStock.base || {}) }, attr: { ...(savedData.mashupStock.attr || {}) } };
    } else {
      delete journey.mashupStock;
    }
    if (savedData && Number.isInteger(savedData.wreckagePods) && savedData.wreckagePods >= 0) {
      journey.wreckagePods = savedData.wreckagePods;
    } else {
      delete journey.wreckagePods;
    }
    ensureStock(journey);
  }

  function getStock(journey, kind, id) {
    const stock = ensureStock(journey);
    return Math.max(0, Number(stock?.[kind]?.[id]) || 0);
  }

  function addStock(journey, kind, id, count = 1) {
    const stock = ensureStock(journey);
    if (!stock[kind] || !(id in stock[kind])) return 0;
    stock[kind][id] = Math.max(0, (stock[kind][id] || 0) + Math.max(0, Math.floor(count)));
    return stock[kind][id];
  }

  function consumePair(journey, itemId, partId) {
    const stock = ensureStock(journey);
    const bCur = stock.base[itemId] || 0;
    const aCur = stock.attr[partId] || 0;
    if (bCur < 1 || aCur < 1) return { ok: false, baseLeft: bCur, attrLeft: aCur };
    stock.base[itemId] = bCur - 1;
    stock.attr[partId] = aCur - 1;
    return { ok: true, baseLeft: stock.base[itemId], attrLeft: stock.attr[partId] };
  }

  function addWreckagePods(journey, count = 1) {
    ensureStock(journey);
    journey.wreckagePods = Math.max(0, (journey.wreckagePods || 0) + Math.floor(count));
    return journey.wreckagePods;
  }

  function pickLowestStock(list, stockMap) {
    if (!list.length) return null;
    let minVal = Infinity;
    list.forEach((it) => { minVal = Math.min(minVal, stockMap[it.id] || 0); });
    const tied = list.filter((it) => (stockMap[it.id] || 0) <= minVal + 1);
    const pool = tied.length ? tied : list;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  const DROP_POOLS = {
    森林: { base: ["fan", "lamp"], attr: ["chili", "spring"] },
    forest: { base: ["fan", "lamp"], attr: ["chili", "spring"] },
    海岸: { base: ["radio", "toaster"], attr: ["magnet", "ice"] },
    coast: { base: ["radio", "toaster"], attr: ["magnet", "ice"] },
    遗迹: { base: ["alarm", "lamp"], attr: ["rocket", "disco"] },
    ruins: { base: ["alarm", "lamp"], attr: ["rocket", "disco"] }
  };

  function grantDrop(journey, source = "森林") {
    const stock = ensureStock(journey);
    let kind = "attr";
    let picked = null;
    if (source === "boss" || source === "wreckage" || source === "scavenge-attr") {
      kind = "attr";
      picked = pickLowestStock(attrParts, stock.attr);
    } else if (source === "scavenge-base") {
      kind = "base";
      picked = pickLowestStock(baseItems, stock.base);
    } else if (source === "shop") {
      const totalBase = baseItems.reduce((s, x) => s + (stock.base[x.id] || 0), 0);
      const totalAttr = attrParts.reduce((s, x) => s + (stock.attr[x.id] || 0), 0);
      kind = totalBase <= totalAttr ? "base" : "attr";
      picked = pickLowestStock(kind === "base" ? baseItems : attrParts, stock[kind]);
    } else {
      const pool = DROP_POOLS[source] || DROP_POOLS.森林;
      kind = Math.random() < 0.5 ? "base" : "attr";
      const ids = pool[kind];
      const candidates = (kind === "base" ? baseItems : attrParts).filter((x) => ids.includes(x.id));
      picked = pickLowestStock(candidates, stock[kind]);
    }
    if (!picked) return null;
    addStock(journey, kind, picked.id, 1);
    return { kind, item: picked };
  }

  function resolveMashup(itemId, partId) {
    const item = baseItems.find((x) => x.id === itemId);
    const part = attrParts.find((x) => x.id === partId);
    if (!item || !part) return null;
    const egg = easterEggs.find((e) => e.itemId === itemId && e.partId === partId);
    const isAngryAlarm = itemId === "alarm" && partId === "chili";
    if (egg) {
      return { isEasterEgg: true, egg, item, part, fx: part.fx, isAngryAlarm };
    }
    return { isEasterEgg: false, item, part, fx: part.fx, isAngryAlarm };
  }

  window.MASHUP_DATA = Object.freeze({
    baseItems, attrParts, easterEggs, DEFAULT_STARTER_STOCK,
    ensureStock, hydrateJourney, getStock, addStock, consumePair, addWreckagePods, grantDrop, resolveMashup
  });
})();
