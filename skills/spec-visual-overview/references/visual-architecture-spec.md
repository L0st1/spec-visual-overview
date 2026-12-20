# 交互式分层便当盒架构模型规范（JSON Schema & 认知减负准则）

本文档定义传给 `scripts/build_overview.mjs` 的结构化 JSON 模型契约，以及消除阅读疲劳的视觉信息密度红线。

---

## 1. 认知减负五大铁律（硬约束）

1. **卡片不塞说明书**：
   - `node.title`：**≤ 24 个字符**（简明模块/页面/服务名，禁止塞文件路径或长括号句）。
   - `node.subtitle`：**≤ 52 个字符**（一句话人话定位，让人扫一眼知道它是干什么的；详细机制一律放进 `inspector`）。
2. **首屏同屏元素受控**：
   - `layers` 分层数：**`3 ~ 5` 层**（典型四层：入口与可观测视图层 → 应用控制面与领域服务层 → 协同执行器/外部集成层 → 轻量化数据底座）。
   - 单层顶层卡片数：**`1 ~ 6` 张**；全图顶层卡片总数控制在 **`6 ~ 14` 张**。
   - 若某模块内部包含多个子步骤或子组件（如多步骤工作流、多策略路由），放入该节点的 `submap`（按需点击原地展开下钻），绝不全部摊平在首屏。
3. **必须同时具备「全景基座」与「改后增量」**：
   - 全图必须包含至少 **1~2 张 `status: "unchanged"`** 的既有上下游基座卡片（展示 Spec 在完整系统中的真实坐标），以及至少 **1 张 `status: "added"` 或 `"modified"`** 的变更卡片（凡有新增能力，必须标 `"added"` 作为第一视觉焦点）。
4. **上下游拓扑分离且引用闭合**：
   - 每个节点显式声明 `upstream`（谁调用/进入我）与 `downstream`（我调用/驱动谁），引用 ID 必须全部存在于全图节点集合中；悬停时画布将据此区分显示 `⬆ 上游` 与 `⬇ 下游` 高亮，无需画满屏交叉箭头。
5. **故事流聚光灯（`flows`）聚焦「改后怎么跑」**：
   - 必须提供 **`2 ~ 4` 条故事流**，每条含 `2 ~ 8` 个有序步骤（`steps`），至少 1 条故事流专门串联**本次新增/改造后的核心端到端运行闭环**。

---

## 2. 字段契约速查

完整可编译示例见 [examples/sample-model.json](../examples/sample-model.json)。

| 字段路径 | 类型 | 必填 | 说明 |
| :--- | :--- | :---: | :--- |
| `title` | `string` | ✅ | 架构审阅主标题 |
| `changeId` | `string` | 可选 | 变更 ID 徽标（如 OpenSpec change 目录名） |
| `goal` | `string` | ✅ | 一句话核心目标（建议 ≤ 100 字） |
| `impactSummary.storageAndContract` | `string` | 可选 | 存储与外部契约影响摘要（如「零迁移」或「新增某表」） |
| `defaultNodeId` | `string` | 可选 | 首屏默认选中并在右侧检视器展示的节点 ID |
| `layers[]` | `Array` | ✅ | `2 ~ 6` 层（推荐 `3 ~ 5` 层），每层含 `id`、`title`、`hint?`、`columns?(1\|2\|3)`、`dashed?`、`nodes[]` |
| `layers[].nodes[]` | `Array` | ✅ | 每层 `1 ~ 6` 张卡片；每张含 `id`、`title`、`subtitle`、`status`、`statusLabel?`、`upstream[]`、`downstream[]`、`submap?`、`inspector` |
| `node.status` | `enum` | ✅ | `"added"`（🟢 新增）\| `"modified"`（🟡 改造）\| `"removed"`（🔴 移除/破坏性）\| `"unchanged"`（⚪ 既有基座） |
| `node.submap` | `object` | 可选 | 原地展开下钻子结构：`buttonText`、`title`、`columns?(2\|3)`、`groups[{ title, status, items[] }]` |
| `node.inspector` | `object` | ✅ | 右侧详情：`summary`、`deltaTitle?`、`deltaDetail`（`added`/`modified` 必填）、`points[]`、`exactLayer: { files?: string[], contracts?: string[] }` |
| `flows[]` | `Array` | ✅ | `≥ 2` 条故事流：`id`、`label`、`summary`、`steps[{ nodeId, badge, note }]` |
| `governance` | `object` | 推荐 | 底部审阅收口三栏：`nonGoals[]`、`risks[]`、`decisions[]` |

---

## 3. 视觉与排版最佳实践

- **减轻底层数据库视觉压迫**：若本次变更重点在交互页面或业务编排，将底层存储层设 `"dashed": true`、收敛为 1~2 张逻辑账本卡，把具体 SQL 表名与迁移脚本文件路径收纳进 `inspector.exactLayer`。
- **双态角标语义清晰**：`statusLabel` 建议写成 4~10 字的动宾短语（如 `"+新增幂等控制"`、`"~升级双轨引擎"`），比干巴巴的 `"+新增"` 信息密度更高。
- **故事流步序可一步一步走完**：`steps[].badge` 建议带圆圈序号（如 `"① 触发预检"` → `"② 幂等登记"` → `"③ 异步执行"`），每步 `note` 用一句人话交代“这一步发生了什么变化”。
