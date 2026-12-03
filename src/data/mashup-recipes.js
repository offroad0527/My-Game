/* 两层奇葩混搭配方库：第一层 9 个隐藏彩蛋配方，第二层通用兜底正反馈。 */
(() => {
  const baseItems = [
    { id: "fan", name: "电风扇", action: "往前吹", emoji: "🌀" },
    { id: "toaster", name: "烤面包机", action: "往上弹出", emoji: "🍞" },
    { id: "alarm", name: "闹钟", action: "定时震动", emoji: "⏰" },
    { id: "lamp", name: "桌面台灯", action: "聚光照射", emoji: "💡" },
    { id: "radio", name: "复古收音机", action: "高频广播", emoji: "📻" }
  ];

  const attrParts = [
    { id: "chili", name: "辣椒核心", attr: "火/辣", adj: "暴躁微辣", emoji: "🌶️", fx: "fx-flame" },
    { id: "rocket", name: "火箭喷嘴", attr: "超强推力", adj: "超音速", emoji: "🚀", fx: "fx-rocket" },
    { id: "spring", name: "弹簧腿", attr: "跳跃", adj: "乱蹦", emoji: "🦘", fx: "fx-bounce" },
    { id: "magnet", name: "强磁线圈", attr: "磁吸", adj: "吸铁", emoji: "🧲", fx: "fx-spark" },
    { id: "ice", name: "液氮胶囊", attr: "极寒", adj: "冰镇", emoji: "🧊", fx: "fx-frost" },
    { id: "disco", name: "霓虹灯球", attr: "蹦迪", adj: "闪耀", emoji: "🪩", fx: "fx-disco" }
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
      desc: "往前吹出烈焰风暴！烧穿 1 次故障或下次战斗首击 +6 伤害。"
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
      desc: "往上弹出直接突破大气层！棋盘立刻往前飞跃 4 格。"
    },
    {
      id: "runaway-clock",
      itemId: "alarm",
      partId: "spring",
      name: "逃跑闹钟",
      emoji: "⏰🦘",
      badge: "赖床克星",
      buff: "jumpBoost",
      desc: "定时一响长腿狂奔！下次掷骰 +2 步，并免疫 1 次回退格。"
    },
    {
      id: "disco-lamp",
      itemId: "lamp",
      partId: "disco",
      name: "迪斯科星云灯",
      emoji: "💡🪩",
      badge: "星际舞王",
      buff: "stars",
      desc: "把工坊变成太空舞池！立刻获得 +4 星与 +3 体力。"
    },
    {
      id: "ufo-vacuum",
      itemId: "radio",
      partId: "magnet",
      name: "外星信号吸尘器",
      emoji: "📻🧲",
      badge: "频率猎手",
      buff: "loot",
      desc: "把漂流金属和信号一起吸过来！立刻获得导线 ×2 与齿轮 ×1。"
    },
    {
      id: "blizzard-ac",
      itemId: "fan",
      partId: "ice",
      name: "暴风雪空调",
      emoji: "🌀❄️",
      badge: "冰爽大师",
      buff: "frostArmor",
      desc: "制冷档拉满！下次战斗开局获得 +10 护盾并冻结敌方 1 回合。"
    },
    {
      id: "pogo-toaster",
      itemId: "toaster",
      partId: "spring",
      name: "无限弹射吐司塔",
      emoji: "🍞🦘",
      badge: "弹射厨神",
      buff: "energy",
      desc: "吐司连环弹射！立刻补充 +6 体力与 +2 星。"
    },
    {
      id: "hot-mic-radio",
      itemId: "radio",
      partId: "chili",
      name: "热麦喷火收音机",
      emoji: "📻🌶️",
      badge: "热麦DJ",
      buff: "hotMic",
      desc: "播放超燃电台摇滚！立刻获得 +3 星与 +2 体力。"
    },
    {
      id: "fridge-lamp",
      itemId: "lamp",
      partId: "ice",
      name: "深夜冰箱灯",
      emoji: "💡🧊",
      badge: "冰箱守夜人",
      buff: "fridgeArmor",
      desc: "一打开就透心凉！获得 +2 星，并在下次战斗开局提供冰霜护盾。"
    }
  ];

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

  window.MASHUP_DATA = Object.freeze({ baseItems, attrParts, easterEggs, resolveMashup });
})();
