---
name: spec-visual-overview
description: >-
  为任意 Spec / RFC / OpenSpec 变更目录生成低认知负荷、零外部依赖的交互式分层架构审阅视图 overview.html（跟随变更目录存放）。
  采用「无交叉连线分层便当盒网格（Bento Grid）+ 改后增量叠影 + 故事流聚光灯步进导览 + 悬停上下游联动 + 按需内部下钻 + 右侧精确层检视面板」，
  同时呈现完整 Spec 架构全景与改后新增运行效果。Use whenever the user asks to visualize a spec or change architecture,
  highlight post-change effects/additions, or generate overview.html to improve spec review efficiency.
license: LicenseRef-MITNC-1.1
compatibility: Requires Node.js >= 18 (zero external npm dependencies).
metadata:
  author: L0st1
  version: "1.0.0"
---

# Spec Visual Overview（交互式分层架构审阅技能）

将冗长、多文件的文字 Spec（如 OpenSpec 变更目录、技术 RFC、系统架构方案）提炼编译为一份跟随变更存放的单文件交互式架构地图 **`<change-dir>/overview.html`**（内嵌结构化 JSON 模型，**零外部 CDN / npm 依赖**，支持内网完全离线双击浏览与 IDE 侧边栏直接交互）。

本技能专门解决传统静态框线图（如大段 Mermaid / PlantUML）**“满屏蜘蛛网交叉箭头、方框塞满长文字、缺乏聚焦降噪”**导致的阅读疲劳，帮助审阅者在 **30 秒内看清系统全貌，2 分钟内顺着聚光灯走完改后新增链路**。

---

## 核心展示范式（五大交互支柱）

1. **无连线分层便当盒全景图（Layered Bento Grid —— 呈现 Spec 完整架构）**
   - 按职责自上而下排布 `3 ~ 5` 层（如：可观测页面/入口层 → 应用控制面与领域服务层 → 协同执行/外部集成层 → 轻量化数据底座）。
   - **画布卡片只当“路标”，绝不当“说明书”**：每张卡片仅显示「简明模块名（≤ 24 字）+ 四态变更徽标 + 一句话定位（≤ 52 字）」。
   - **悬停自动追踪上下游**：全景模式下悬停任意卡片，自动点亮其 `⬆ 上游` 与 `⬇ 下游` 关联卡片，其余无关模块自动退暗降噪。
2. **变更增量一键叠影（着重突出「改后新增效果」）**
   - 卡片采用四态语义视觉编码：`added`（🟢 `+新增`，翠绿焦点）、`modified`（🟡 `~改造`，琥珀橙）、`removed`（🔴 `-移除/破坏性`，红虚线）、`unchanged`（⚪ `既有基座`，低噪退后）。
   - 顶栏提供 **`✨ 聚光：仅看本次新增与改造`**（及四态计数胶囊快捷点击）：一键将不变基座退暗，视觉 100% 锁定本次新增与改造落点。
3. **改后核心故事流步进导览（Post-Change Flow Spotlights）**
   - 提炼 `2 ~ 4` 条关键改后运行链路（重点覆盖新增打通的端到端闭环）。
   - 点选故事流后，仅点亮沿途模块并标明 **`① → ② → ③`** 步序，顶部出现可点击 `◀ 上一步 / 下一步 ▶` 推进的导览条，联动右侧检视面板逐站讲解。
4. **地图式按需内部下钻（Inline Sub-Map Drill-Down）**
   - 首屏顶层卡片严格控制在 `6 ~ 14` 张；内部步骤或分支较多的复杂模块通过卡片上的 `▾ 展开内部子结构` 原地推门下钻。
5. **右侧固定检视面板承载精确层（Sticky Contextual Inspector）**
   - 点击任意卡片在右侧查看：模块职责摘要、**本次新增/改造效果详解**、关键规则列表、上下游可点击跳转标签，以及折叠/分区的**精确层坐标（文件路径、API/CLI 契约、库表变更）**；底部附「明确不做（Non-Goals）、核心风险兜底与待确认决策」收口卡。

---

## 标准执行工作流

### Step 1：定位目标变更并补齐全景上下文

1. **解析 `<change-dir>`**：
   - 若用户显式指定变更名或路径（如 `openspec/changes/<id>`、`specs/<id>` 或具体方案目录）：目标产物为 `<change-dir>/overview.html`。
   - 若未显式指定：自动扫描当前工作区未归档活跃变更目录；若存在多个候选且无法唯一定位，先向用户确认。
2. **读取变更全集 + 回溯既有架构底座（硬要求）**：
   - 读取 `<change-dir>` 下的全部方案文档（如 `proposal.md`、`design.md`、`specs/**/*.md`、`tasks.md` 或对应 RFC 文档）。
   - **必须向上游回溯读取关联的既有主规范（如 `openspec/specs/`）与上下游模块边界**，保留必要的 `unchanged` 基座卡片，确保第一眼呈现的是「融入本次变更后的完整架构全景」，而非孤立的增量碎片。

### Step 2：编写结构化架构模型 JSON（写入临时目录）

先读取模型字段契约与认知减负红线：[references/visual-architecture-spec.md](./references/visual-architecture-spec.md)（可对照参考示例 [examples/sample-model.json](./examples/sample-model.json)）。

- 在临时目录（如系统临时目录或会话 `scratch/` 目录）编写结构化 JSON 模型文件，**不要手写 HTML/CSS/JS 模板**（交由 Step 3 编译器确定性生成，保证零样式漂移）。
- 若 `<change-dir>/overview.html` 已存在且需随方案修订增量更新，先还原内嵌模型再编辑：
  ```bash
  node "<SKILL_DIR>/scripts/build_overview.mjs" --extract "<change-dir>/overview.html" --out "<temp-model.json>"
  ```

### Step 3：编译 `<change-dir>/overview.html` 并执行深校验（硬门禁）

运行本技能内置编译器与认知负荷校验器（将 `<SKILL_DIR>` 替换为本 `SKILL.md` 所在目录的绝对路径）：

```bash
node "<SKILL_DIR>/scripts/build_overview.mjs" "<temp-model.json>" --out "<change-dir>/overview.html"
node "<SKILL_DIR>/scripts/lint_overview.mjs" "<change-dir>/overview.html" --format json
```

- `lint_overview.mjs` 会机械检查：分层数与单层卡片密度上限、标题/副标题字数红线（严禁把源码路径塞进画布卡片）、上下游引用完整性、全景基座与改后增量配比、至少 2 条改后故事流及精确层坐标齐全性。
- **必须满足 `errorCount === 0` 方可交付**；若有 `error`，修正 `<temp-model.json>` 重新编译并重跑校验（最多连续修复 3 次）。

### Step 4：交互预览交付（跨 Agent 通用）

- **通用方式（所有 Coding Agent）**：产物 `<change-dir>/overview.html` 为自包含单文件 HTML，零外网依赖、支持自动识别系统深浅主题与手动切换，用户直接在本地浏览器双击打开即可交互审阅，并随变更目录自然归档。
- **IDE 内置 HTML Artifact 增强（可选，如 Antigravity 等支持侧边栏交互预览的环境）**：如当前环境支持 User-Facing HTML Artifact，可将编译完成的 `overview.html` 同步写入会话 Artifact 目录，方便用户在 IDE 侧边栏直接点击审阅。

### Step 5：精简汇报与对话式迭代

1. 提供 `<change-dir>/overview.html` 的文件路径链接；
2. 用 3~5 行精炼概括**完整架构分层落点**及建议优先点击的**改后核心故事流**（不在聊天正文重复罗列卡片内容）；
3. 收到审阅反馈后，先更新原 Spec 真相源，再提取/修订模型重新编译 `<change-dir>/overview.html` 并通过 `lint_overview.mjs` 校验。
