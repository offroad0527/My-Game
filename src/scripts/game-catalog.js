/* Centralized static game catalogs, resource sources, yard decors, and tile upgrade definitions. */
(() => {
  const ICONS = {
    "森林关": "🌲",
    "物品关": "🧩",
    "奇遇格": "🎁",
    "工坊关": "🛠️",
    "挑战关": "⏱️",
    "解答关": "📚",
    "故障格": "⚠️",
    "悠闲格": "🐈",
    "回退格": "↩️",
    "建筑格": "🏡",
    "探险格": "🧭",
    "终点": "🏁"
  };

  const SHIP_PARTS_META = {
    plasmaCore: { name: "离子炮芯", emoji: "🔫" },
    titaniumPlate: { name: "钛合金板", emoji: "🛡️" },
    warpCoil: { name: "曲速能量环", emoji: "⚡" },
    alloyBeam: { name: "星际合金梁", emoji: "🪵" }
  };

  const SHIP_MODULES = [
    { id: "hull-basic", slot: "船体", name: "木甲船壳", emoji: "🛡️", hp: 26, armor: 2, cost: null },
    { id: "hull-reinforced", slot: "船体", name: "齿轮强化船壳", emoji: "🧱", hp: 34, armor: 4, cost: { 木料: 2, 齿轮: 1 } },
    { id: "hull-titanium", slot: "船体", name: "回收钛金盾", emoji: "💠", hp: 46, armor: 6, cost: { titaniumPlate: 1, alloyBeam: 1 } },
    { id: "engine-basic", slot: "引擎", name: "旧式推进器", emoji: "🚀", speed: 2, cost: null },
    { id: "engine-turbo", slot: "引擎", name: "导线涡轮引擎", emoji: "⚡", speed: 4, cost: { 导线: 2, 齿轮: 1 } },
    { id: "engine-warp", slot: "引擎", name: "曲速推进器", emoji: "🌌", speed: 6, cost: { warpCoil: 1, titaniumPlate: 1 } },
    { id: "weapon-basic", slot: "武器", name: "脉冲发射器", emoji: "🔫", damage: 10, type: "pulse", cost: null },
    { id: "weapon-arc", slot: "武器", name: "磁暴炮", emoji: "🧲", damage: 14, type: "magnetic", cost: { 导线: 2, 齿轮: 1 } },
    { id: "weapon-plasma", slot: "武器", name: "拆解离子炮", emoji: "💥", damage: 19, type: "thermal", cost: { plasmaCore: 1, warpCoil: 1 } },
    { id: "weapon-flamethrower-fan", slot: "武器", name: "喷火扇", emoji: "🔥🌀", damage: 16, type: "thermal", mashupId: "flamethrower-fan", cost: null },
    { id: "weapon-icbm-toast", slot: "武器", name: "吐司导弹炮", emoji: "🍞🚀", damage: 18, type: "gravity", mashupId: "icbm-toast", cost: null },
    { id: "weapon-ufo-vacuum", slot: "武器", name: "信号吸尘炮", emoji: "📻🧲", damage: 15, type: "magnetic", mashupId: "ufo-vacuum", cost: null },
    { id: "gadget-blizzard-ac", slot: "外挂", name: "暴风雪空调", emoji: "🌀❄️", gadgetSkill: "blizzard", gadgetDesc: "每战1次：冻结敌舰+10盾+6冷凝伤", mashupId: "blizzard-ac", cost: null },
    { id: "gadget-runaway-clock", slot: "外挂", name: "逃跑闹钟", emoji: "⏰🦘", gadgetSkill: "overclock", gadgetDesc: "每战1次：瞬间+35能量+8护盾", mashupId: "runaway-clock", cost: null },
    { id: "gadget-fridge-lamp", slot: "外挂", name: "深夜冰箱灯", emoji: "💡🧊", gadgetSkill: "cryoHeal", gadgetDesc: "每战1次：修复10船体+6护盾", mashupId: "fridge-lamp", cost: null }
  ];

  const RECIPE_CATALOG = [
    { id: "radio-lamp", name: "深夜电台灯", emoji: "📻💡", parts: ["lamp-base", "lamp-shade", "radio-core"], desc: "能照明，也能播放电台" },
    { id: "signal-beacon", name: "信号灯塔", emoji: "🗼", parts: ["lamp-base", "lamp-core", "radio-antenna"], desc: "把信号送得更远" },
    { id: "portable-radio", name: "便携收音机", emoji: "📻", parts: ["radio-base", "radio-body", "radio-core"], desc: "轻巧的随身声音盒" }
  ];

  const FALLBACK_BOSSES = [
    { wave: 1, name: "引力侦察舰", type: "gravity", weak: "bio", hp: 28, shield: 10, attack: 8, domeColor: "#a855f7", rewardStars: 4, rewardMat: "齿轮", rewardMatCount: 2, rewardPart: "alloyBeam", rewardCard: "remote" },
    { wave: 2, name: "磁暴突击舰", type: "magnetic", weak: "thermal", hp: 38, shield: 16, attack: 10, domeColor: "#38bdf8", rewardStars: 5, rewardMat: "导线", rewardMatCount: 2, rewardPart: "titaniumPlate", rewardCard: "dash3" },
    { wave: 3, name: "烈焰重装母舰", type: "thermal", weak: "cryo", hp: 48, shield: 20, attack: 12, domeColor: "#f97316", rewardStars: 6, rewardMat: "木料", rewardMatCount: 2, rewardPart: "plasmaCore", rewardCard: "shield" },
    { wave: 4, name: "极地霜核旗舰", type: "cryo", weak: "gravity", hp: 58, shield: 24, attack: 14, domeColor: "#7dd3fc", rewardStars: 8, rewardMat: "齿轮", rewardMatCount: 3, rewardPart: "warpCoil", rewardCard: "remote" }
  ];

  const ALIEN_PART_EFFECTS = {
    plasmaCore: { atk: 3, siege: 3, shield: 0, hp: 0, stepCut: 0, label: "火力+3 · 攻岛+3" },
    titaniumPlate: { atk: 0, siege: 0, shield: 8, hp: 0, stepCut: 0, label: "护盾+8" },
    warpCoil: { atk: 1, siege: 2, shield: 0, hp: 0, stepCut: 1, label: "迫近提速 · 攻岛+2" },
    alloyBeam: { atk: 0, siege: 2, shield: 0, hp: 12, stepCut: 0, label: "耐久+12 · 攻岛+2" }
  };

  const TACTICAL_CARDS = [
    { id: "step1", icon: "🎯", name: "精准1步", desc: "精确前进 1 格" },
    { id: "dash3", icon: "⚡", name: "冲刺+3", desc: "精确前进 3 格" },
    { id: "remote", icon: "🎲", name: "遥控骰", desc: "自选 1~6 点精准落格" },
    { id: "shield", icon: "🛡️", name: "护盾卡", desc: "围攻轰击减伤70% · 迎战+10盾 · 免疫故障/回退" }
  ];

  const CHAPTERS = [
    { id: 1, name: "春日樱岛", subtitle: "先遣侦察", season: 0, activeTiles: 9 },
    { id: 2, name: "盛夏碧湾", subtitle: "磁暴突袭", season: 1, activeTiles: 12 },
    { id: 3, name: "金秋果岭", subtitle: "烈焰围城", season: 2, activeTiles: 14 },
    { id: 4, name: "极地星港", subtitle: "霜核旗舰", season: 3, activeTiles: 15 }
  ];

  const HOMES = [
    { name: "一块等着开工的空地", cost: null, stars: 0, maxHp: 100, armor: 0, perk: "初始营地" },
    { name: "小修小屋", cost: { 木料: 2 }, stars: 3, maxHp: 130, armor: 2, perk: "飞船耐久 +4" },
    { name: "花园小屋", cost: { 木料: 4, 导线: 2 }, stars: 5, maxHp: 160, armor: 4, perk: "耐久 +6 · 武器火力 +2" },
    { name: "观星阁", cost: { 木料: 5, 导线: 2, 齿轮: 3 }, stars: 8, maxHp: 190, armor: 6, perk: "耐久 +10 · 火力 +4 · 战前能量 +15" },
    { name: "浮空堡垒", cost: { 齿轮: 4, titaniumPlate: 1, alloyBeam: 1 }, stars: 12, maxHp: 220, armor: 8, perk: "耐久 +14 · 火力 +6 · 开局护盾 +4" },
    { name: "星际要塞", cost: { 木料: 6, 导线: 6, plasmaCore: 1, warpCoil: 1 }, stars: 18, maxHp: 260, armor: 10, perk: "耐久 +18 · 火力 +8 · 护盾 +8 · 能量 +20" }
  ];

  const FURNITURE_CATALOG = [
    { id: "cat-bed", name: "小猫软窝", icon: "🐈", cost: { 木料: 1 }, stars: 1, perkDesc: "每3次掷骰+1体力 · 悠闲格秒醒" },
    { id: "reading-chair", name: "观星椅", icon: "🪑", cost: { 木料: 1, 导线: 1 }, stars: 2, perkDesc: "每圈额外+1张策略卡" },
    { id: "ship-lamp", name: "飞船模型灯", icon: "🛸", cost: { warpCoil: 1 }, stars: 2, perkDesc: "开局能量+15 · 显示敌舰弱点" },
    { id: "hull-sofa", name: "舱门沙发", icon: "🛋️", cost: { alloyBeam: 1, titaniumPlate: 1 }, stars: 3, perkDesc: "战斗初始与护盾上限+6" }
  ];

  const RESOURCE_SOURCES = {
    木料: { hint: "森林关（冬季砍伐）或击退外星星舰", tileKinds: ["森林关"] },
    导线: { hint: "探险格（海岸潮汐）、森林区域或击退外星星舰", tileKinds: ["探险格", "森林关"] },
    齿轮: { hint: "探险格（遗迹机关）或击退外星星舰", tileKinds: ["探险格"] },
    plasmaCore: { hint: "物品关（拆解飞船）、击退外星星舰或黑市奇遇", tileKinds: ["物品关", "奇遇格"] },
    titaniumPlate: { hint: "物品关（拆解飞船）、击退外星星舰或黑市奇遇", tileKinds: ["物品关", "奇遇格"] },
    warpCoil: { hint: "物品关（拆解飞船）、击退外星星舰或黑市奇遇", tileKinds: ["物品关", "奇遇格"] },
    alloyBeam: { hint: "物品关（拆解飞船）、击退外星星舰或黑市奇遇", tileKinds: ["物品关", "奇遇格"] },
    stars: { hint: "挑战关、解答关、击退星舰或升级地块收租", tileKinds: ["挑战关", "解答关"] }
  };

  const YARD_DECORS = [
    { id: "sakura", name: "樱花树", icon: "🌸", prosperity: 10, costStars: 3, costMat: { 木料: 1 } },
    { id: "lantern", name: "星光路灯", icon: "🏮", prosperity: 10, costStars: 3, costMat: { 导线: 1 } },
    { id: "flowerbed", name: "暖阳花圃", icon: "🌷", prosperity: 8, costStars: 2, costMat: null },
    { id: "bench", name: "复古长椅", icon: "🪑", prosperity: 8, costStars: 2, costMat: { 木料: 1 } },
    { id: "fountain", name: "晶泉水池", icon: "⛲", prosperity: 15, costStars: 5, costMat: { 齿轮: 1 } },
    { id: "swing", name: "花园秋千", icon: "🎠", prosperity: 12, costStars: 4, costMat: { 木料: 1, 导线: 1 } },
    { id: "catnest", name: "猫咪爬架", icon: "🐈", prosperity: 14, costStars: 4, costMat: { 木料: 1 } },
    { id: "stargazer", name: "星象仪", icon: "🔭", prosperity: 18, costStars: 6, costMat: { 齿轮: 2 } }
  ];

  const TILE_UPGRADES = {
    2: { stars: 8, matCount: 2, partCount: 0, reqHomeLevel: 1, rent: 1, bonusStars: 1, label: "星辉据点" },
    3: { stars: 16, matCount: 3, partCount: 1, reqHomeLevel: 3, rent: 2, bonusStars: 2, label: "黄金地标" }
  };

  const TILE_DESCRIPTIONS = {
    "森林关": "四季森林：春季收树苗、夏季采花、秋季摘果，冬季限时砍伐。",
    "物品关": "拆解废弃飞船获取稀有配件，升级地块可赚更多星币。",
    "奇遇格": "可能遇到旅人、黑市商人、补给或配方线索。",
    "工坊关": "制作工具、尝试奇葩混搭武器配方。",
    "挑战关": "完成找不同、异形收纳、目标三消或电路挑战。",
    "解答关": "回答知识问题削弱敌舰护盾并赢取星币。",
    "故障格": "同色不交叉连线修复电网，逼退外星舰并修复浮岛。",
    "悠闲格": "休息两分钟，撸猫或观测银河螺旋太阳系。",
    "回退格": "返回本次掷骰前的出发点。",
    "建筑格": "使用材料建造或升级家园。",
    "探险格": "选择前往海岸线寻宝或遗迹机关探险。",
    "终点": "完成一圈的旅程并收获路过收益。"
  };

  window.GAME_CATALOG = Object.freeze({
    ICONS,
    SHIP_PARTS_META,
    SHIP_MODULES,
    RECIPE_CATALOG,
    FALLBACK_BOSSES,
    ALIEN_PART_EFFECTS,
    TACTICAL_CARDS,
    CHAPTERS,
    HOMES,
    FURNITURE_CATALOG,
    RESOURCE_SOURCES,
    YARD_DECORS,
    TILE_UPGRADES,
    TILE_DESCRIPTIONS
  });
})();
