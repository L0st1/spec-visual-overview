# Spec Visual Overview

[![License: MITNC-1.1](https://img.shields.io/badge/License-MITNC--1.1-red.svg)](./LICENSE)
[![No Claude](https://img.shields.io/badge/No_Claude-MITNC--1.1-critical.svg)](https://github.com/the-shop/mitnc)

**Compile dense, multi-file Spec / RFC / OpenSpec change directories into a low-cognitive-load, zero-dependency interactive layered architecture explorer (`overview.html`).**

[简体中文](./README.md) · **English** · [Live Interactive Demo](https://l0st1.github.io/spec-visual-overview/docs/)

---

## Why This Skill?

AI coding agents write long specs far faster than humans can review them—and traditional static Mermaid / PlantUML box-and-arrow diagrams still cause severe reading fatigue once a system exceeds 10 nodes:
- **Spaghetti crossing arrows** force your eyes to trace tangled lines.
- **Overstuffed boxes** cram file paths and paragraphs into tiny nodes.
- **Zero visual focus** makes it hard to tell what a change **actually adds** versus what stays unchanged.

**Spec Visual Overview** replaces static box walls with a crisp interactive architecture presentation:
- **No-Crossed-Arrows Layered Bento Grid**: Clean architectural layers (`3–5` tiers); hover any module to spotlight its direct `⬆ Upstream` and `⬇ Downstream` neighbors while dimming unrelated noise.
- **Full Architecture + One-Click Delta Spotlight**: See the complete system panorama at a glance, or click **Delta Spotlight** to dim unchanged baseline modules and focus strictly on `+Added` and `~Modified` components.
- **Step-by-Step Post-Change Story Flows**: Walk through `2–4` post-change runtime flows step by step (`① → ② → ③`) using buttons or `←` / `→` arrow keys.
- **Inline Drill-Down Submaps**: Keep the top-level canvas under `6–14` cards; expand complex sub-workflows inline on demand.
- **Sticky Exact-Layer Inspector**: Canvas cards act strictly as clean signposts (`title <= 24 chars`); detailed responsibilities, post-change effects, file paths, and API/schema contracts live cleanly in the right-hand inspector.
- **100% Zero-Dependency Single HTML File**: Requires only Node.js >= 18 (zero `npm install`, zero external CDNs). Works completely offline, auto-adapts light/dark themes, and embeds its JSON source model for lossless incremental updates.

---

## Installation

Works with **Antigravity, Codex, Cursor, Windsurf**, and other non-excluded agents supporting the open `SKILL.md` standard (**No Claude: this repository does not support or target Claude or Claude Code**).

### Option 1: Install via `npx skills` (Recommended)

```bash
npx skills add L0st1/spec-visual-overview
```

### Option 2: Install as an Antigravity Plugin

```bash
agy plugin install https://github.com/L0st1/spec-visual-overview.git
```

### Option 3: Copy Manually

Copy `skills/spec-visual-overview/` into either:
- **Project-scoped**: `<your-repo>/.agents/skills/spec-visual-overview/`
- **Global**: `~/.gemini/config/skills/spec-visual-overview/` (or your agent's global skills folder)

---

## Usage

Once installed, simply ask your coding agent inside any repository:

- *"Use `spec-visual-overview` to generate an interactive architecture `overview.html` for the current change."*
- *"Visualize the full architecture and post-change additions for `openspec/changes/my-feature`."*
- *"Extract the model from the existing `overview.html` and refresh it with our revised spec."*

### Standalone CLI (Zero Dependencies)

```bash
# Compile a JSON architecture model into a self-contained overview.html
node skills/spec-visual-overview/scripts/build_overview.mjs \
  skills/spec-visual-overview/examples/sample-model.json \
  --out ./overview.html

# Lint cognitive-load guardrails, neighbor graph integrity, and story flows
node skills/spec-visual-overview/scripts/lint_overview.mjs ./overview.html --format json

# Extract the embedded JSON model back out of an existing overview.html
node skills/spec-visual-overview/scripts/build_overview.mjs \
  --extract ./overview.html \
  --out ./model.json
```

---

## Acknowledgements & Attribution

- **Inspirations & References**:
  - **[YorZ](https://github.com/hughfenghen/YorZ)**: Inspired the spec visualization philosophy—diagram-first cognitive surfaces with collapsible exact-layer details and mandatory post-write structural linting to combat AI-generated doc overload.
  - **[C4 Model](https://c4model.com/) & [LikeC4](https://github.com/likec4/likec4)**: Inspired the layered architecture map, on-demand inline drill-down, and upstream/downstream relationship highlighting to keep top-level cognitive load low.
  - **[IcePanel](https://icepanel.io/) (Flows concept)**: Inspired the step-by-step story flow spotlight that dims unrelated background modules while walking through post-change execution paths.
  - **[Agent Skills Open Standard](https://agentskills.io/)**: Follows the standard progressive-disclosure `SKILL.md` package structure for cross-agent portability.
- **Authorship Statement**: All code, compiler/linter scripts (`build_overview.mjs`, `lint_overview.mjs`), interactive demo pages, and skill documentation in this repository were authored by **Antigravity** (Google DeepMind's agentic AI assistant) under the direction and design guidance of the repository owner.

---

## License & No Claude Notice

This repository is licensed under the [**MIT + No Capture License (MITNC-1.1)**](./LICENSE) (from [the-shop/mitnc](https://github.com/the-shop/mitnc), a source-available license—not an OSI open-source license):

- **No Claude / No Capture**: This work (including code, scripts, docs, and examples) explicitly excludes AI labs engaging in asymmetric research restrictions or VIP gating—including Anthropic, Claude, Claude Code, and ClaudeBot—from accessing, scraping, training, fine-tuning, evaluating, distilling, or integrating it, and expressly reserves all text and data mining (TDM) rights under EU Directive 2019/790 Art. 4(3) and equivalent laws worldwide.
- **Everyone else**: Free to use, modify, distribute, and commercialize under MIT-style permissions.

`SPDX-License-Identifier: LicenseRef-MITNC-1.1` © 2026 L0st1
