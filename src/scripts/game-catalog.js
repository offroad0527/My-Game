/* Centralized static game catalogs, resource sources, yard decors, and tile upgrade definitions. */
(() => {
  const ICONS = {
    "森林关": "🌲",
    "物品关": "🏕️",
    "奇遇格": "🎁",
    "工坊关": "🛠️",
    "挑战关": "⏱️",
    "解答关": "📚",
    "故障格": "⚠️",
    "悠闲格": "🐈",
    "回退格": "↩️",
    "建筑格": "🏡",
    "探险格": "🧭",
    "终点": "🏁",
    "补给岛": "💎",
    "炮台岛": "⚡",
    "星门机关": "🔮",
    "星舰首领": "🛸",
    "敌机巡逻": "🛸",
    "精英护航": "👾"
  };

  const ELEMENT_META = {
    bio: { id: "bio", icon: "🌱", name: "生物能", counters: "gravity", color: "#4ade80" },
    gravity: { id: "gravity", icon: "🪨", name: "引力", counters: "cryo", color: "#c084fc" },
    cryo: { id: "cryo", icon: "❄️", name: "冷凝", counters: "thermal", color: "#38bdf8" },
    thermal: { id: "thermal", icon: "🔥", name: "热能", counters: "magnetic", color: "#fb923c" },
    magnetic: { id: "magnetic", icon: "🧲", name: "磁能", counters: "bio", color: "#60a5fa" },
    pulse: { id: "pulse", icon: "⚪", name: "脉冲", counters: null, color: "#fde047" }
  };

  const SKY_LAYERS = [
    { season: 0, name: "春日樱云" },
    { season: 1, name: "盛夏碧空" },
    { season: 2, name: "金秋落叶海" },
    { season: 3, name: "极地霜穹" }
  ];

  const SHIP_PARTS_META = {
    plasmaCore: { name: "离子炮芯", emoji: "🔫" },
    titaniumPlate: { name: "钛合金板", emoji: "🛡️" },
    warpCoil: { name: "曲速能量环", emoji: "⚡" },
    alloyBeam: { name: "星际合金梁", emoji: "🪵" }
  };

  const SHIP_MODULES = [
    { id: "hull-basic", slot: "船体", name: "木甲船壳", emoji: "🛡️", hp: 26, armor: 2, isBioWood: true, cost: null },
    { id: "hull-reinforced", slot: "船体", name: "齿轮强化船壳", emoji: "🧱", hp: 34, armor: 4, isMetal: true, cost: { 木料: 2, 齿轮: 1 } },
    { id: "hull-titanium", slot: "船体", name: "回收钛金盾", emoji: "💠", hp: 46, armor: 6, cost: { titaniumPlate: 1, alloyBeam: 1 } },
    { id: "engine-basic", slot: "引擎", name: "旧式推进器", emoji: "🚀", speed: 2, cost: null },
    { id: "engine-turbo", slot: "引擎", name: "导线涡轮引擎", emoji: "⚡", speed: 4, isMetal: true, cost: { 导线: 2, 齿轮: 1 } },
    { id: "engine-warp", slot: "引擎", name: "曲速推进器", emoji: "🌌", speed: 6, cost: { warpCoil: 1, titaniumPlate: 1 } },
    { id: "weapon-basic", slot: "武器", name: "脉冲发射器", emoji: "🔫", damage: 10, type: "pulse", cost: null },
    { id: "weapon-bio-vine", slot: "武器", name: "孢子藤蔓炮", emoji: "🌱", damage: 14, type: "bio", isBioWood: true, cost: { 木料: 2, 齿轮: 1 }, hint: "森林砍伐或击退星舰收集 · 专克岩石精怪" },
    { id: "weapon-meteor-hammer", slot: "武器", name: "陨石重锤炮", emoji: "🪨", damage: 15, type: "gravity", cost: { 齿轮: 2, alloyBeam: 1 }, hint: "遗迹与工坊打造 · 专克极寒冰山巨兽" },
    { id: "weapon-cryo-beam", slot: "武器", name: "极地霜冻炮", emoji: "❄️", damage: 16, type: "cryo", cost: { 导线: 2, warpCoil: 1 }, hint: "海岸寻宝与拆解飞船收集 · 专克熔核火山巨兽" },
    { id: "weapon-arc", slot: "武器", name: "磁暴炮", emoji: "🧲", damage: 14, type: "magnetic", cost: { 导线: 2, 齿轮: 1 }, hint: "海岸与遗迹探险获取 · 专克异形噬星虫母" },
    { id: "weapon-plasma", slot: "武器", name: "拆解离子炮", emoji: "💥", damage: 19, type: "thermal", cost: { plasmaCore: 1, warpCoil: 1 }, hint: "拆解废弃飞船核心打造 · 专克磁极金刚机甲" },
    { id: "weapon-flamethrower-fan", slot: "武器", name: "喷火扇", emoji: "🔥🌀", damage: 16, type: "thermal", mashupId: "flamethrower-fan", mashupHint: "工坊混搭：电风扇 + 辣椒核心（扇飞敌雷与小弹）", cost: { 木料: 2, plasmaCore: 1 } },
    { id: "weapon-icbm-toast", slot: "武器", name: "吐司导弹炮", emoji: "🍞🚀", damage: 18, type: "gravity", mashupId: "icbm-toast", mashupHint: "工坊混搭：烤面包机 + 火箭喷嘴（绕盾追踪轰炸）", cost: { alloyBeam: 1, 齿轮: 2 } },
    { id: "weapon-ufo-vacuum", slot: "武器", name: "信号吸尘炮", emoji: "📻🧲", damage: 15, type: "magnetic", mashupId: "ufo-vacuum", mashupHint: "工坊混搭：复古收音机 + 强磁线圈（全屏吸取缴获物）", cost: { 导线: 2, titaniumPlate: 1 } },
    { id: "weapon-pogo-toaster", slot: "武器", name: "弹射吐司塔", emoji: "🍞🦘", damage: 17, type: "bio", isBioWood: true, mashupId: "pogo-toaster", mashupHint: "工坊混搭：烤面包机 + 弹簧腿（吐司敌间弹跳 3 次）", cost: { 木料: 3, alloyBeam: 1 } },
    { id: "gadget-spore-pod", slot: "外挂", name: "孢子再生舱", emoji: "🌿", type: "bio", isBioWood: true, gadgetSkill: "sporePod", gadgetDesc: "绝技：寄生藤蔓撑裂石甲+回血16%+8护盾", cost: { 木料: 3, alloyBeam: 1 }, hint: "森林与工坊打造 · 专克星陨岩石精怪" },
    { id: "gadget-blizzard-ac", slot: "外挂", name: "暴风雪空调", emoji: "🌀❄️", type: "cryo", gadgetSkill: "blizzard", gadgetDesc: "绝技：冻结敌舰+浇灭火山岩浆+10盾", mashupId: "blizzard-ac", mashupHint: "工坊混搭：电风扇 + 液氮胶囊", cost: { warpCoil: 1, 导线: 2 } },
    { id: "gadget-runaway-clock", slot: "外挂", name: "逃跑闹钟", emoji: "⏰🦘", type: "gravity", isMetal: true, gadgetSkill: "overclock", gadgetDesc: "绝技：高频震碎冰山锁+超频连射+8盾", mashupId: "runaway-clock", mashupHint: "工坊混搭：闹钟 + 弹簧腿", cost: { 齿轮: 3, alloyBeam: 1 } },
    { id: "gadget-fridge-lamp", slot: "外挂", name: "深夜冰箱灯", emoji: "💡🧊", type: "cryo", gadgetSkill: "cryoHeal", gadgetDesc: "绝技：修复12船体+浇灭岩浆+10护盾", mashupId: "fridge-lamp", mashupHint: "工坊混搭：桌面台灯 + 液氮胶囊", cost: { 导线: 2, titaniumPlate: 1 } },
    { id: "gadget-disco-lamp", slot: "外挂", name: "迪斯科星云灯", emoji: "💡🪩", type: "magnetic", gadgetSkill: "disco", gadgetDesc: "绝技：强磁彩球清剿虫群酸液+10护盾", mashupId: "disco-lamp", mashupHint: "工坊混搭：桌面台灯 + 霓虹灯球", cost: { 导线: 3, warpCoil: 1 } },
    { id: "gadget-hot-mic", slot: "外挂", name: "热麦喷火麦", emoji: "📻🌶️", type: "thermal", gadgetSkill: "hotMic", gadgetDesc: "绝技：烈焰摇滚破磁吸+夺回瘫痪装+高火伤", mashupId: "hot-mic-radio", mashupHint: "工坊混搭：复古收音机 + 辣椒核心", cost: { 齿轮: 3, plasmaCore: 1 } }
  ];

  const RECIPE_CATALOG = [
    { id: "radio-lamp", name: "深夜电台灯", emoji: "📻💡", parts: ["lamp-base", "lamp-shade", "radio-core"], desc: "能照明，也能播放电台" },
    { id: "signal-beacon", name: "信号灯塔", emoji: "🗼", parts: ["lamp-base", "lamp-core", "radio-antenna"], desc: "把信号送得更远" },
    { id: "portable-radio", name: "便携收音机", emoji: "📻", parts: ["radio-base", "radio-body", "radio-core"], desc: "轻巧的随身声音盒" }
  ];

  const FALLBACK_BOSSES = [
    { wave: 1, name: "异形噬星虫母", type: "bio", weak: "magnetic", hp: 52, shield: 18, attack: 14, domeColor: "#4ade80", rewardStars: 4, rewardMat: "木料", rewardMatCount: 2, rewardPart: "alloyBeam", rewardCard: "shield" },
    { wave: 2, name: "磁极金刚机甲", type: "magnetic", weak: "thermal", hp: 58, shield: 26, attack: 15, domeColor: "#38bdf8", rewardStars: 5, rewardMat: "导线", rewardMatCount: 2, rewardPart: "titaniumPlate", rewardCard: "repair" },
    { wave: 3, name: "星陨岩石精怪", type: "gravity", weak: "bio", hp: 62, shield: 22, attack: 14, domeColor: "#f59e0b", rewardStars: 5, rewardMat: "齿轮", rewardMatCount: 2, rewardPart: "alloyBeam", rewardCard: "overdrive" },
    { wave: 4, name: "极寒冰山巨兽", type: "cryo", weak: "gravity", hp: 74, shield: 32, attack: 18, domeColor: "#7dd3fc", rewardStars: 8, rewardMat: "齿轮", rewardMatCount: 3, rewardPart: "warpCoil", rewardCard: "overdrive" },
    { wave: 5, name: "熔核火山巨兽", type: "thermal", weak: "cryo", hp: 70, shield: 28, attack: 18, domeColor: "#f97316", rewardStars: 7, rewardMat: "木料", rewardMatCount: 2, rewardPart: "plasmaCore", rewardCard: "shield" }
  ];

  const ALIEN_PART_EFFECTS = {
    plasmaCore: { atk: 3, siege: 3, shield: 0, hp: 0, stepCut: 0, label: "火力+3 · 攻岛+3" },
    titaniumPlate: { atk: 0, siege: 0, shield: 8, hp: 0, stepCut: 0, label: "护盾+8" },
    warpCoil: { atk: 1, siege: 2, shield: 0, hp: 0, stepCut: 1, label: "迫近提速 · 攻岛+2" },
    alloyBeam: { atk: 0, siege: 2, shield: 0, hp: 12, stepCut: 0, label: "耐久+12 · 攻岛+2" }
  };

  const TACTICAL_CARDS = [
    { id: "shield", icon: "🛡️", name: "护盾卡", desc: "下战开局 +15 护盾 · 战败基地减伤 70% · 免疫故障" },
    { id: "overdrive", icon: "⚡", name: "过载卡", desc: "下战火力 +5 且首击触发 1.5 倍暴击" },
    { id: "repair", icon: "🔧", name: "急修卡", desc: "立刻恢复基地完好度 +20%（满血时改为 +3 体力）" }
  ];

  const CHAPTERS = [
    { id: 1, name: "春日樱岛", subtitle: "先遣侦察", season: 0, activeTiles: 9 },
    { id: 2, name: "盛夏碧湾", subtitle: "磁暴突袭", season: 1, activeTiles: 12 },
    { id: 3, name: "金秋果岭", subtitle: "烈焰围城", season: 2, activeTiles: 14 },
    { id: 4, name: "极地星港", subtitle: "霜核旗舰", season: 3, activeTiles: 15 }
  ];

  const HOMES = [
    { name: "星核营地空地", cost: null, stars: 0, maxHp: 100, armor: 0, perk: "初始基地" },
    { name: "初级星际基地", cost: { 木料: 2 }, stars: 3, maxHp: 130, armor: 2, perk: "飞船耐久 +4" },
    { name: "标准拓荒基地", cost: { 木料: 4, 导线: 2 }, stars: 5, maxHp: 160, armor: 4, perk: "耐久 +6 · 武器火力 +2" },
    { name: "星穹总控基地", cost: { 木料: 5, 导线: 2, 齿轮: 3 }, stars: 8, maxHp: 190, armor: 6, perk: "耐久 +10 · 火力 +4 · 战前能量 +15" },
    { name: "浮空星核堡垒", cost: { 齿轮: 4, titaniumPlate: 1, alloyBeam: 1 }, stars: 12, maxHp: 220, armor: 8, perk: "耐久 +14 · 火力 +6 · 开局护盾 +4" },
    { name: "星际帝国总控塔", cost: { 木料: 6, 导线: 6, plasmaCore: 1, warpCoil: 1 }, stars: 18, maxHp: 260, armor: 10, perk: "耐久 +18 · 火力 +8 · 护盾 +8 · 能量 +20" }
  ];

  const PLANETS = [
    {
      id: 1,
      name: "漂流樱云母星",
      floors: 15,
      season: 0,
      emoji: "🌸",
      color: "#f472b6",
      desc: "故事起点！修复破损母岛与飞船，击退先遣舰与困难母舰后正式起航。",
      bonusType: "hp",
      bonusVal: 10,
      bonusDesc: "全星系浮岛生命 +10"
    },
    {
      id: 2,
      name: "碧蓝潮汐星",
      floors: 20,
      season: 1,
      emoji: "🌊",
      color: "#38bdf8",
      desc: "珊瑚浮礁与电磁潮汐覆盖的海洋星，收集高能导线并攻破磁暴舰队。",
      bonusType: "mat",
      bonusVal: 1,
      bonusDesc: "全星系补给岛材料 +1"
    },
    {
      id: 3,
      name: "金秋机械星",
      floors: 25,
      season: 2,
      emoji: "⚙️",
      color: "#f59e0b",
      desc: "齿轮古迹与夕阳熔炉交织的机械星，锻造进阶武器迎战重装军团。",
      bonusType: "atk",
      bonusVal: 2,
      bonusDesc: "全星系武器火力 +2"
    },
    {
      id: 4,
      name: "极地霜核星",
      floors: 30,
      season: 3,
      emoji: "❄️",
      color: "#7dd3fc",
      desc: "极光冰原深处的外星霜核要塞，包含普通、困难与超难旗舰完整试炼！",
      bonusType: "shield",
      bonusVal: 6,
      bonusDesc: "全星系护盾上限 +6"
    }
  ];

  function getPlanetSpec(planetId = 1) {
    const id = Math.max(1, Math.floor(Number(planetId) || 1));
    if (id <= PLANETS.length) return PLANETS[id - 1];
    const season = (id - 1) % 4;
    const lengths = [20, 25, 30];
    const bonusCycle = [
      { bonusType: "hp", bonusVal: 8, bonusDesc: "全星系浮岛生命 +8" },
      { bonusType: "atk", bonusVal: 2, bonusDesc: "全星系武器火力 +2" },
      { bonusType: "shield", bonusVal: 5, bonusDesc: "全星系护盾上限 +5" }
    ][(id - 5) % 3];
    return {
      id,
      name: "深空星域 {n} 号",
      nameParams: { n: id },
      floors: lengths[(id - 5) % lengths.length],
      season,
      emoji: ["🌸", "🌊", "⚙️", "❄️"][season],
      color: ["#f472b6", "#38bdf8", "#f59e0b", "#7dd3fc"][season],
      desc: "未知深空拓荒星域，完成全部星舰试炼即可扩充星际帝国版图。",
      ...bonusCycle
    };
  }

  const BOSS_TIERS = {
    normal: { id: "normal", icon: "🟢", label: "普通星舰", badge: "普通", hpMult: 1.0, shieldMult: 1.0, atkMult: 1.0, rewardStars: 5, rewardParts: 1 },
    hard: { id: "hard", icon: "🟠", label: "困难母舰", badge: "困难", hpMult: 1.45, shieldMult: 1.4, atkMult: 1.25, rewardStars: 9, rewardParts: 1 },
    extreme: { id: "extreme", icon: "🔴", label: "超难旗舰", badge: "超难", hpMult: 1.95, shieldMult: 1.85, atkMult: 1.48, rewardStars: 14, rewardParts: 2 }
  };

  function getBossTierForFloor(floor = 1) {
    const f = Math.max(1, Math.floor(Number(floor) || 1));
    if (f % 30 === 0) return "extreme";
    if (f % 15 === 0) return "hard";
    if (f % 5 === 0) return "normal";
    return null;
  }

  const BASE_FACILITIES = [
    {
      id: "forge",
      name: "武器制造工坊",
      icon: "🛠️",
      desc: "亲手拼装武器与混搭外挂，升级可强化全武器火力！",
      levels: [
        null,
        { cost: { 木料: 2, 齿轮: 1 }, stars: 3, perkDesc: "武器火力 +1", bonusDamage: 1 },
        { cost: { 导线: 2, 齿轮: 3, alloyBeam: 1 }, stars: 6, perkDesc: "武器火力 +2", bonusDamage: 2 },
        { cost: { 齿轮: 4, plasmaCore: 1, warpCoil: 1 }, stars: 10, perkDesc: "武器火力 +4 · 开局能量 +10", bonusDamage: 4, bonusEnergy: 10 }
      ]
    },
    {
      id: "hangar",
      name: "飞船停机坪",
      icon: "🚀",
      desc: "泊船、整备与出击枢纽，升级永久提升战舰装甲与护盾！",
      levels: [
        null,
        { cost: { 木料: 2, 导线: 1 }, stars: 3, perkDesc: "飞船耐久 +4 · 护盾 +2", bonusHp: 4, bonusShield: 2 },
        { cost: { 导线: 3, 齿轮: 2, titaniumPlate: 1 }, stars: 6, perkDesc: "耐久 +8 · 护盾 +4", bonusHp: 8, bonusShield: 4 },
        { cost: { titaniumPlate: 1, alloyBeam: 1, warpCoil: 1 }, stars: 10, perkDesc: "耐久 +14 · 护盾 +8", bonusHp: 14, bonusShield: 8 }
      ]
    },
    {
      id: "greenhouse",
      name: "生态温室舱",
      icon: "🌱",
      desc: "培育来自各星球的果树与花卉，升级加快生长并强化果实！",
      levels: [
        null,
        { cost: { 木料: 2 }, stars: 2, perkDesc: "开局能量 +5 · 果实更易成熟", bonusEnergy: 5 },
        { cost: { 木料: 3, 导线: 2 }, stars: 5, perkDesc: "开局能量 +10 · 浮岛生命 +6", bonusEnergy: 10, bonusHp: 6 },
        { cost: { 木料: 4, 齿轮: 3, warpCoil: 1 }, stars: 8, perkDesc: "能量 +15 · 浮岛生命 +12", bonusEnergy: 15, bonusHp: 12 }
      ]
    }
  ];

  const FURNITURE_CATALOG = [
    { id: "cat-bed", name: "小猫软窝", icon: "🐈", cost: { 木料: 1 }, stars: 1, perkDesc: "每3次掷骰+1体力 · 悠闲格秒醒" },
    { id: "reading-chair", name: "观星椅", icon: "🪑", cost: { 木料: 1, 导线: 1 }, stars: 2, perkDesc: "每圈额外+1张策略卡" },
    { id: "ship-lamp", name: "飞船模型灯", icon: "🛸", cost: { warpCoil: 1 }, stars: 2, perkDesc: "开局能量+15 · 显示敌舰弱点" },
    { id: "hull-sofa", name: "舱门沙发", icon: "🛋️", cost: { alloyBeam: 1, titaniumPlate: 1 }, stars: 3, perkDesc: "战斗初始与护盾上限+6" }
  ];

  const RESOURCE_SOURCES = {
    木料: { hint: "森林关（冬季砍伐）、补给岛或基地「野外探险」", tileKinds: ["森林关", "补给岛", "敌机巡逻"], exploreZone: "森林" },
    导线: { hint: "探险格（海岸潮汐）、补给岛或基地「野外探险」", tileKinds: ["探险格", "补给岛", "精英护航"], exploreZone: "海岸" },
    齿轮: { hint: "探险格（遗迹机关）、星门机关或基地「野外探险」", tileKinds: ["探险格", "星门机关", "精英护航"], exploreZone: "遗迹" },
    plasmaCore: { hint: "击退星舰首领 / 精英护航 / 基地残骸研究或悠闲营地", tileKinds: ["星舰首领", "精英护航", "物品关", "工坊关"] },
    titaniumPlate: { hint: "击退星舰首领 / 精英护航 / 基地残骸研究或悠闲营地", tileKinds: ["星舰首领", "精英护航", "物品关", "工坊关"] },
    warpCoil: { hint: "击退星舰首领 / 精英护航 / 基地残骸研究或悠闲营地", tileKinds: ["星舰首领", "精英护航", "物品关", "工坊关"] },
    alloyBeam: { hint: "击退星舰首领 / 精英护航 / 基地残骸研究或悠闲营地", tileKinds: ["星舰首领", "精英护航", "物品关", "工坊关"] },
    stars: { hint: "敌机巡逻、精英护航、星舰首领或悠闲营地", tileKinds: ["敌机巡逻", "精英护航", "星舰首领", "物品关"] }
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
    2: { stars: 8, matCount: 2, partCount: 0, reqHomeLevel: 1, bonusStars: 2, bonusMat: 1, label: "银蓝前哨站" },
    3: { stars: 16, matCount: 3, partCount: 1, reqHomeLevel: 3, bonusStars: 4, bonusMat: 2, label: "鎏金星际奇观" }
  };

  function getFloorSpec(floor = 1, planetId = 1) {
    const planet = getPlanetSpec(planetId);
    const f = Math.max(1, Math.min(planet.floors, Math.floor(Number(floor) || 1)));
    const tier = Math.ceil(f / 5);
    const step = ((f - 1) % 5) + 1;
    const season = planet.season;
    const bossTier = getBossTierForFloor(f) || (f === planet.floors ? "hard" : null);
    let kind = "敌机巡逻";
    let zone = ["森林", "海岸", "遗迹"][(planet.id + tier + step) % 3];
    if (f === planet.floors || f % 5 === 0) {
      kind = "星舰首领";
      zone = "遗迹";
    } else if (planet.id === 1 && f === 1) {
      kind = "森林关";
      zone = "森林";
    } else if (planet.id === 1 && f === 2) {
      kind = "敌机巡逻";
      zone = "森林";
    } else if (step === 1) {
      kind = "敌机巡逻";
    } else if (step === 2) {
      kind = (tier + planet.id) % 2 === 0 ? "森林关" : (tier % 3 === 0 ? "探险格" : "补给岛");
      zone = kind === "森林关" ? "森林" : kind === "探险格" ? ((planet.id + tier) % 2 === 0 ? "海岸" : "遗迹") : zone;
    } else if (step === 3) {
      kind = "精英护航";
    } else if (step === 4) {
      kind = tier % 3 === 0 ? "工坊关" : ((tier + planet.id) % 2 === 0 ? "物品关" : ((tier + planet.id) % 4 === 1 ? "炮台岛" : "星门机关"));
    }
    const isBoss = kind === "星舰首领";
    const combatMode = isBoss ? "boss" : (kind === "敌机巡逻" ? "skirmish" : kind === "精英护航" ? "elite" : null);
    return {
      planetId: planet.id,
      maxFloors: planet.floors,
      floor: f,
      tier,
      step,
      season,
      skyName: planet.name,
      kind,
      zone,
      icon: ICONS[kind] || "🏝️",
      isInstant: kind === "补给岛" || kind === "炮台岛",
      isBoss,
      combatMode,
      bossTier,
      isPlanetFinale: f === planet.floors
    };
  }

  const TILE_DESCRIPTIONS = {
    "敌机巡逻": "外星巡逻编队空战：击退先锋敌机赢取星币、区域材料与混搭材料！",
    "精英护航": "高能精英拦截战：迎战激光狙击艇、冲锋蜂群与陨石阵，击败必获星币并拖回外星残骸舱！",
    "森林关": "四季森林：春采树苗、夏采花、秋摘果、冬限时砍木料。",
    "物品关": "星际悠闲营地：可进观测室撸猫观星小憩，或开启营地补给盲盒领取混搭材料与残骸舱！",
    "奇遇格": "邂逅星际商人或战备补给箱，兑换稀有零件与战术卡。",
    "工坊关": "制作实用工具、尝试奇葩混搭强力武器。",
    "挑战关": "完成战舰校准或工坊找不同挑战。",
    "解答关": "回答信号破译问答，削弱敌舰护盾并赢取星币。",
    "故障格": "同色不交叉连线修复电网，修复浮岛 +10% 并领星币。",
    "悠闲格": "撸猫休息或观测银河螺旋太阳系。",
    "回退格": "触发时空回退小惩罚。",
    "建筑格": "升级云端家园并装扮立体庭院。",
    "探险格": "前往海岸寻宝（导线）或遗迹机关（齿轮）。",
    "终点": "冲破当前天域，领奖晋级下一重云端！",
    "补给岛": "落点即爆星币与区域材料，无需弹窗快速成长！",
    "炮台岛": "轨道支援主炮：激活后直轰天空外星母舰，下场首领战开局护盾 -30% 并奖励星币！",
    "星门机关": "通关快速益智星门（三消 / 收纳 / 连线），为守门 Boss 战充能。",
    "星舰首领": "本天域守门外星母舰！击败解锁下一重天域并赢取稀有配件与任意传送翼。"
  };

  function isCombatFloor(spec) {
    return !!(spec && (spec.isBoss || spec.kind === "敌机巡逻" || spec.kind === "精英护航"));
  }

  const SLOT_UPGRADE_MAX = 10;
  function getSlotUpgradeCost(slot, curLv = 1) {
    const lv = Math.max(1, Number(curLv) || 1);
    if (lv >= SLOT_UPGRADE_MAX) return null;
    const matMap = { 船体: "木料", 引擎: "导线", 武器: "齿轮", 外挂: lv % 2 ? "导线" : "木料" };
    const partMap = { 船体: "titaniumPlate", 引擎: "warpCoil", 武器: "plasmaCore", 外挂: "alloyBeam" };
    const cost = { [matMap[slot] || "齿轮"]: 1 + lv };
    if (lv >= 5) cost[partMap[slot] || "alloyBeam"] = 1;
    return { cost, stars: 2 + lv * 2 };
  }

  function getSlotUpgradeBonus(slotLevels = {}) {
    const h = Math.max(0, (Number(slotLevels.船体) || 1) - 1);
    const e = Math.max(0, (Number(slotLevels.引擎) || 1) - 1);
    const w = Math.max(0, (Number(slotLevels.武器) || 1) - 1);
    const g = Math.max(0, (Number(slotLevels.外挂) || 1) - 1);
    return { hp: h * 6, armor: h, shield: e * 4 + g * 3, speed: Number((e * 0.4).toFixed(1)), dmg: w * 3 + g * 2 };
  }

  function getFloorEnemySpecies(planetId = 1, floorNum = 1) {
    const cycle = ["bio", "magnetic", "gravity", "cryo", "thermal"];
    const weakMap = { bio: "magnetic", gravity: "bio", cryo: "gravity", thermal: "cryo", magnetic: "thermal" };
    const type = cycle[(Math.max(1, Number(planetId) || 1) * 2 + Math.max(1, Number(floorNum) || 1)) % cycle.length];
    const em = ELEMENT_META[type] || ELEMENT_META.bio;
    const names = {
      bio: ["虫群先遣队", "噬星精英虫群"],
      magnetic: ["磁甲巡逻队", "磁极狙击编队"],
      gravity: ["岩灵哨兵", "星陨重岩卫队"],
      cryo: ["寒霜侦察队", "极寒冰刃编队"],
      thermal: ["熔岩先锋", "烈焰爆裂编队"]
    }[type];
    return { type, weak: weakMap[type] || "bio", elemIcon: em.icon, elemName: em.name, skirmishName: names[0], eliteName: names[1] };
  }

  window.GAME_CATALOG = Object.freeze({
    ICONS,
    ELEMENT_META,
    SKY_LAYERS,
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
    TILE_DESCRIPTIONS,
    PLANETS,
    getPlanetSpec,
    BOSS_TIERS,
    getBossTierForFloor,
    BASE_FACILITIES,
    getFloorSpec,
    isCombatFloor,
    SLOT_UPGRADE_MAX,
    getSlotUpgradeCost,
    getSlotUpgradeBonus,
    getFloorEnemySpecies
  });
})();
