/* 游戏内容配置：物品、槽位、零件与组合配方集中在此维护。 */
window.GAME_DATA = {
  boardKinds: ["物品关", "奇遇格", "工坊关", "挑战关", "故障格", "物品关", "工坊关", "解答关", "挑战关", "故障格", "物品关", "悠闲格", "回退格", "建筑格", "终点"],
  items: [
    {
      id: "radio",
      name: "复古收音机",
      emoji: "📻",
      subtitle: "把声音装进木头盒子",
      description: "一台老式收音机，拆开后看看声音从哪里来。",
      slots: [
        { id: "base", label: "底座", type: "base", emoji: "🪵" },
        { id: "body", label: "主体", type: "body", emoji: "📦" },
        { id: "top", label: "顶部", type: "top", emoji: "📡" },
        { id: "core", label: "核心", type: "core", emoji: "🔋" }
      ],
      parts: [
        { id: "radio-base", name: "木底座", emoji: "🪵", type: "base", from: "复古收音机" },
        { id: "radio-body", name: "收音机外壳", emoji: "📻", type: "body", from: "复古收音机" },
        { id: "radio-antenna", name: "伸缩天线", emoji: "📡", type: "top", from: "复古收音机" },
        { id: "radio-core", name: "调频核心", emoji: "🔋", type: "core", from: "复古收音机" }
      ],
      recipe: { base: "radio-base", body: "radio-body", top: "radio-antenna", core: "radio-core" }
    },
    {
      id: "lamp",
      name: "桌面台灯",
      emoji: "💡",
      subtitle: "给灵感一点光",
      description: "一盏陪伴深夜的小台灯，试试能不能让它更有个性。",
      slots: [
        { id: "base", label: "底座", type: "base", emoji: "⚙️" },
        { id: "body", label: "主体", type: "body", emoji: "🦾" },
        { id: "top", label: "顶部", type: "top", emoji: "💡" },
        { id: "core", label: "核心", type: "core", emoji: "✨" }
      ],
      parts: [
        { id: "lamp-base", name: "圆形灯座", emoji: "⚙️", type: "base", from: "桌面台灯" },
        { id: "lamp-body", name: "弯曲灯臂", emoji: "🦾", type: "body", from: "桌面台灯" },
        { id: "lamp-shade", name: "小灯罩", emoji: "💡", type: "top", from: "桌面台灯" },
        { id: "lamp-core", name: "暖光灯芯", emoji: "✨", type: "core", from: "桌面台灯" }
      ],
      recipe: { base: "lamp-base", body: "lamp-body", top: "lamp-shade", core: "lamp-core" }
    }
  ],
  hiddenRecipes: [
    {
      id: "radio-lamp",
      matches: { base: "lamp-base", body: "radio-body", top: "lamp-shade", core: "radio-core" },
      title: "深夜电台灯",
      description: "收音机和台灯合体啦！它会播放适合熬夜创作的暖心节目。",
      emoji: "📻💡",
      reward: "发现隐藏配方 · 深夜电台灯",
      stars: 3
    }
  ],
  partTypes: { base: "底座", body: "主体", top: "顶部", core: "核心" }
};
