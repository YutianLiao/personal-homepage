# Knowledge Planet（3D 知识星球 — Single Source Guide）

三级结构：**一级主题 → 二级主题 → 知识点**。路由：`/interest-journey/knowledge-planet`，页面壳：`docs/interest-journey/knowledge-planet.md`。

## 数据源与维护命令

- **唯一数据源**：`data/knowledge-planet.json`（构建前及 `npm run dev` 期间自动同步至已 gitignore 的 `docs/public/data/knowledge-planet.json`，**勿手改 public 镜像**）。
- `url` 字段支持外链或站内根相对路径（由 `KnowledgePointDetail.vue` 自动经 `withBase()` 适配子路径，并由 `verify-site.mjs` 校验存在性）。

```bash
node scripts/knowledge-planet.mjs add-topic --title "AI" --id ai
node scripts/knowledge-planet.mjs add-subtopic --l1 ai --title "深度学习" --id deep-learning
npm run kp:add -- --l1 ai --l2 deep-learning --title "神经网络基础" --familiarity 10
npm run kp:remove -- --id deep-learning-神经网络基础
npm run kp:redistribute          # 全量重算 Fibonacci 球面坐标
npm run sync:knowledge-planet    # 同步 JSON 到 docs/public/data/
```

## 目录结构

```
knowledge-planet/
├── KnowledgePlanet.vue         # 三栏全视口外壳（深空顶栏适配 + 窄屏抽屉覆盖）
├── KnowledgeNebulaBg.vue       # 轻量多层 radial-gradient 星云（零 filter:blur 负载）
├── KnowledgeLegend.vue         # 在轨计数与熟悉度图例
├── KnowledgeSearch.vue         # 搜索匹配计数 + 回车自动聚焦首个匹配点
├── KnowledgeLeftFill.vue       # 可点击筛选的主题分布 TOP5 + 构建期预渲染数学公式（virtual:kp-formulas）
├── KnowledgeTopList.vue        # 可点击聚焦的熟悉度 Top K 榜单
├── KnowledgePointDetail.vue    # 节点详情浮层（支持 Escape 关闭）
├── KnowledgeSphere.vue         # Three.js 场景、平滑轨道聚焦动画、WebGL 降级保护
├── useKnowledgeData.ts / useTopK.ts / types.ts
└── sphere/                     # constants / createScene / createOrbits / createNodes / createEdges / createRenderScheduler / glowTexture
```

## 性能与渲染约定

- `theme/index.ts` 通过单层 `defineAsyncComponent` 懒加载 `KnowledgePlanet.vue`，不进入站点首屏包。
- 左侧公式通过 `virtual:kp-formulas` 在构建期用 KaTeX 静态预渲染，客户端 0 字节 KaTeX JS。
- `KnowledgeSphere.vue` 按需渲染（静止停帧）、缓存子主题边映射（hover 不重算边）、并支持 WebGL 上下文丢失降级提示。
