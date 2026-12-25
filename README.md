# Spec Visual Overview

[![License: MITNC-1.1](https://img.shields.io/badge/License-MITNC--1.1-red.svg)](./LICENSE)
[![No Claude](https://img.shields.io/badge/No_Claude-MITNC--1.1-critical.svg)](https://github.com/the-shop/mitnc)

**把冗长、多文件的 Spec / RFC / OpenSpec 变更文档，一键编译为低认知负荷、零外部依赖的交互式分层架构审阅视图 `overview.html`。**

**简体中文** · [English](./README_EN.md) · [在线交互 Demo](https://l0st1.github.io/spec-visual-overview/docs/)

---

## 为什么做这个 Skill？

AI 写 Spec 的速度远超人类逐字阅读的速度，而传统用 Mermaid / PlantUML 生成的大架构图在实际审阅时依然很费劲：
- **满屏蜘蛛网交叉连线**：超过 10 个模块后箭头四处穿插，大脑被迫做“寻路游戏”；
- **方框里塞满说明书**：节点文字太长导致缩放看不清，放大后又丢了全局位置；
- **缺乏聚焦降噪**：看不清这次变更**到底新增了什么**、改完之后链路怎么跑。

**Spec Visual Overview** 改用现代架构可视化交互范式，彻底解决审阅疲劳：

| 痛点 | 本 Skill 的展示解法 |
| :--- | :--- |
| 满屏交叉箭头 | **无连线分层便当盒网格（Bento Grid）**：按职责整齐分层，鼠标悬停自动高亮 `⬆ 上游` / `⬇ 下游` 并退暗无关模块 |
| 只看增量不见全貌 / 只看全貌找不到改动 | **全景底图 + 一键增量聚光（Delta Spotlight）**：同屏呈现完整架构，点一下「✨ 仅看本次新增与改造」立即锁死 `+新增` 与 `~改造` 模块 |
| 改后运行链路看不懂 | **故事流聚光灯步进导览（Flow Walkthrough）**：内置 `2 ~ 4` 条改后核心业务流，支持点击或键盘 `←` / `→` 按 `① → ② → ③` 逐步走读 |
| 节点塞满路径与字段细节 | **右侧固定检视面板（Sticky Inspector）**：画布卡片只当路标（标题 ≤ 24 字），详细职责、改后效果、源码路径与接口契约按需点开看 |
| 首屏元素爆炸 | **按需原地内部下钻（Inline Sub-Map）**：首屏严格控制在 `6 ~ 14` 张卡片，复杂模块点击「展开内部子结构」原地推门下钻 |
| 依赖后台服务或外网 CDN | **零第三方依赖单文件 HTML**：仅需 Node.js >= 18 标准库编译，产物 `<change-dir>/overview.html` 内网离线双击秒开，且内嵌 JSON 支持无损提取迭代 |

---

## 快速安装

兼容 **Antigravity、Codex、Cursor、Windsurf** 等支持标准 `SKILL.md` 的非受限 AI 编程助手（**No Claude：本项目不面向、不支持 Claude 及 Claude Code**）：

### 方式 1：通过 `npx skills` 一键安装（推荐，跨 Agent 通用）

```bash
npx skills add L0st1/spec-visual-overview
```

### 方式 2：作为 Antigravity 插件安装

```bash
agy plugin install https://github.com/L0st1/spec-visual-overview.git
```

### 方式 3：手动引入到单个项目或全局目录

将仓库内的 `skills/spec-visual-overview/` 目录复制到：
- **单项目共享**：`<your-repo>/.agents/skills/spec-visual-overview/`（提交至 Git，团队拉代码即生效）
- **本机全局**：`~/.gemini/config/skills/spec-visual-overview/`（或对应 Agent 的全局 skills 目录）

---

## 日常使用方式

安装完成后，在任意包含 Spec / OpenSpec / RFC 文档的项目中直接对 Agent 说：

- *“用 `spec-visual-overview` 为当前变更生成交互式架构审阅视图 `overview.html`”*
- *“对 `openspec/changes/my-feature` 生成可视化架构全景与改后新增效果”*
- *“方案刚改了，提取现有 `overview.html` 模型并按最新设计同步刷新”*

Agent 会自动完成：
1. 读取变更全部文档并回溯既有主规范底座；
2. 生成结构化 JSON 架构模型，调用 `build_overview.mjs` 编译产出 `<change-dir>/overview.html`；
3. 自动执行 `lint_overview.mjs` 认知负荷与拓扑完整性硬门禁校验（`errorCount === 0` 方可放行）；
4. 将零外网依赖的单文件 `overview.html` 交由您双击浏览（支持自动适配深浅主题与手动切换）。

---

## 独立 CLI 工具链（零 npm 依赖）

无需 `npm install`，本机有 Node.js >= 18 即可直接运行：

```bash
# 1. 将结构化 JSON 模型编译为单文件交互式 overview.html
node skills/spec-visual-overview/scripts/build_overview.mjs \
  skills/spec-visual-overview/examples/sample-model.json \
  --out ./overview.html

# 2. 对生成的 overview.html 执行认知负荷与拓扑深校验（JSON 或文本格式）
node skills/spec-visual-overview/scripts/lint_overview.mjs ./overview.html --format json

# 3. 从已有 overview.html 无损还原内嵌 JSON 模型以便增量更新
node skills/spec-visual-overview/scripts/build_overview.mjs \
  --extract ./overview.html \
  --out ./model.json
```

---

## 仓库结构

```text
spec-visual-overview/
├── README.md                                  # 中文说明文档
├── README_EN.md                               # 英文说明文档
├── LICENSE                                    # MITNC-1.1 源码可用协议（No Capture / No Claude）
├── plugin.json                                # Antigravity 插件清单
├── docs/
│   └── index.html                             # GitHub Pages 在线演示页
└── skills/
    └── spec-visual-overview/
        ├── SKILL.md                           # 跨 Agent 通用技能主指令
        ├── references/
        │   └── visual-architecture-spec.md    # JSON 模型字段契约与认知减负红线
        ├── scripts/
        │   ├── build_overview.mjs             # 零依赖单文件 HTML 编译器 & 模型提取器
        │   └── lint_overview.mjs              # 认知负荷、上下游拓扑与故事流校验器
        └── examples/
            ├── sample-model.json              # 跨项目示例模型（异步订单导出升级）
            └── demo-overview.html             # 预编译离线演示页（双击即可体验）
```

---

## 致谢与声明

- **设计启发与参考**：
  - **[YorZ](https://github.com/hughfenghen/YorZ)**：借鉴其 Spec 可视化理念——「表层认知图优先、精确信息折叠」与写后强制结构校验，用于缓解 AI 时代长文档信息过载。
  - **[C4 Model](https://c4model.com/) & [LikeC4](https://github.com/likec4/likec4)**：借鉴其分层架构地图、按需原地展开下钻（Drill-down）与上下游关联高亮的设计思路，避免首屏一次性堆砌过多底层细节。
  - **[IcePanel](https://icepanel.io/)（Flows 交互理念）**：借鉴其以业务故事流聚光灯（Flow Spotlight）逐步点亮链路、自动退暗无关背景模块的导览体验。
  - **[Agent Skills 开放规范](https://agentskills.io/)**：遵循标准 `SKILL.md` 渐进式披露目录结构，兼容主流 Coding Agent 一键安装复用。
- **代码编写声明**：本仓库的全部代码、编译/校验脚本（`build_overview.mjs`、`lint_overview.mjs`）、交互式演示页面及技能文档均由 **Antigravity**（Google DeepMind AI 编程助手）在作者的需求指导与方案设计下编写生成。

---

## License & No Claude 声明

本仓库采用 [**MIT + No Capture License (MITNC-1.1)**](./LICENSE)（源自 [the-shop/mitnc](https://github.com/the-shop/mitnc)，Source-Available 协议，非 OSI 开源协议）：

- **No Claude / No Capture 声明**：本仓库明确反对并拒绝将本作品（含代码、脚本、规范文档与示例）提供给实行非对称研究封锁或 VIP 围栏的受限 AI 实验室（包括 Anthropic / Claude / Claude Code / ClaudeBot 等受排除主体）用于抓取、训练、微调、评测、蒸馏或产品集成；同时明确保留欧盟指令 2019/790 第 4(3) 条及全球同类法律下的文本与数据挖掘（TDM）权利。
- **普通开发者与非受限主体**：可与标准 MIT 一样完全免费地使用、修改、分发与商用。

`SPDX-License-Identifier: LicenseRef-MITNC-1.1` © 2026 L0st1
