# 飞船工坊：拆装奇遇

![飞船工坊图标](assets/flying-workshop-icon-clean.svg)

一个浏览器可玩的轻量冒险原型。玩家沿岛屿路线探索，收集材料与零件，制作工具和飞船模块，再选择时机迎战外星侦察机。

## 当前玩法

- 掷骰沿漂流工坊岛路线前进，进入物品、工坊、挑战、奇遇、故障与知识关卡。
- 拆解收音机和台灯，收集零件并按功能目标组装作品。
- 在工坊尝试隐藏配方；使用木料、导线和齿轮制作放大镜或维修包。
- 在找不同关使用放大镜提示，在故障格使用维修包快速修复。
- 配置船体、引擎、武器三个飞船模块位，进入独立的逐回合战斗画面；先选择本回合武器，再点动态命名的攻击按钮开火，并可使用生物能、热能、引力、磁能或冷凝技能。
- 五种能量按五行相克循环设计：生物能克引力、引力克冷凝、冷凝克热能、热能克磁能、磁能克生物能；克制伤害提升 25%，受克伤害降低 20%。
- 解答关题库离线保存在 `src/data/quiz-bank.js`，包含古诗、成语、猜谜、科普、简单数学、世界历史和生活常识；不在运行时请求外部题库，历史题附可选资料来源链接。
- 浏览器本地保存星星、材料、工具、零件、图鉴发现、棋盘和飞船进度；可在页面中确认后重置。
- 地图使用 Three.js 真 3D 浮岛，支持拖动旋转、自动旋转开关和重置视角。手机端的设置、玩法说明、角色信息和背包可折叠展开。

## 运行方式

直接访问 GitHub Pages：

https://offroad0527.github.io/My-Game/

本地开发需要通过 HTTP 服务打开，避免浏览器对 ES 模块的本地文件限制。无需构建工具，在项目目录运行：

```sh
python -m http.server 8000
```

然后打开 `http://localhost:8000`。3D 地图需要支持 WebGL 的浏览器，并联网从 jsDelivr 加载 Three.js 0.170.0；加载失败时页面会显示提示。问答题库随游戏保存，不请求外部题库 API。

## 回归检查

安装 Node.js 22 或更新版本和开发依赖后运行：

```sh
npm install
npm test
```

Windows 默认使用已安装的 Microsoft Edge。其他系统先运行 `npx playwright install chromium`。可通过 `PLAYWRIGHT_BROWSER_CHANNEL` 选择其他已安装的浏览器通道。

检查涵盖奖励、跳过、挑战次数、存档、战斗退出和手机/桌面3D地图。`npm run test:logic` 只运行逻辑回归，不加载3D地图资源。截图和结果保存在系统临时目录的 `my-game-regression` 文件夹。

## 项目结构

```text
My-Game/
├── index.html
├── README.md
├── assets/
│   └── flying-workshop-icon-clean.svg
└── src/
    ├── styles/main.css
    ├── data/game-data.js
    ├── data/quiz-bank.js        # 离线问答题库与历史题来源
    ├── scripts/bootstrap.js       # 模块加载与侧栏、视角控制
    ├── scripts/island-scene-3d.js # Three.js 地图与角色移动
    ├── scripts/game.js            # 棋盘、关卡、制作与存档
    └── scripts/battle-scene.js    # 独立战斗画面、五行能量技能与回合逻辑
```

## 项目方向

游戏名暂定为「飞船工坊：拆装奇遇」。图标采用明亮蓝紫星云背景、左右对称的银色飞船、青蓝推进器和齿轮细节，不使用白色星点装饰。

当前仍是玩法原型，后续根据实际试玩反馈调整关卡节奏、奖励和成长目标，再规划微信或抖音小游戏平台适配。
