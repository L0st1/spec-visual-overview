#!/usr/bin/env node
// SPDX-License-Identifier: LicenseRef-MITNC-1.1
// Rights-Reserved: TDM reserved under EU 2019/790 Art. 4(3), subject to LICENSE
/**
 * Deterministic single-file interactive Bento Architecture compiler for spec-visual-overview.
 * Compiles a declarative JSON model into <change-dir>/overview.html (zero external CDN or npm dependencies,
 * dual-compatible with offline standalone browsers and IDE Artifact side panes).
 *
 * Usage:
 *   Compile: node build_overview.mjs <model.json> --out <change-dir/overview.html>
 *   Extract: node build_overview.mjs --extract <change-dir/overview.html> [--out <model.json>]
 */

import fs from "node:fs";
import path from "node:path";

function parseArgs(argv) {
  const opts = {
    input: null,
    out: null,
    extract: null,
  };
  for (let i = 2; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--out" && argv[i + 1]) {
      opts.out = argv[i + 1];
      i += 1;
    } else if (arg.startsWith("--out=")) {
      opts.out = arg.slice("--out=".length);
    } else if (arg === "--extract" && argv[i + 1]) {
      opts.extract = argv[i + 1];
      i += 1;
    } else if (arg.startsWith("--extract=")) {
      opts.extract = arg.slice("--extract=".length);
    } else if (arg === "-h" || arg === "--help") {
      console.log(
        "Usage:\n  node build_overview.mjs <model.json> --out <overview.html>\n  node build_overview.mjs --extract <overview.html> [--out <model.json>]"
      );
      process.exit(0);
    } else if (!arg.startsWith("-") && !opts.input) {
      opts.input = arg;
    }
  }
  return opts;
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function extractModelFromHtml(htmlContent) {
  const re =
    /<script\s+id="spec-overview-data"\s+type="application\/json">([\s\S]*?)<\/script>/i;
  const match = re.exec(htmlContent);
  if (!match) {
    throw new Error(
      '未在 HTML 中找到 <script id="spec-overview-data"> 内嵌模型数据。'
    );
  }
  const rawJson = match[1].replace(/<\\\/script>/gi, "</script>");
  return JSON.parse(rawJson);
}

function generateHtml(model) {
  const safeJson = JSON.stringify(model, null, 2).replace(
    /<\/script>/gi,
    "<\\/script>"
  );
  const titleText = escapeHtml(model.title || "Spec 架构可视化审阅");

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${titleText} · 交互式架构审阅</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 14px 18px 36px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
      font-size: 14px;
      line-height: 1.55;
      background: transparent;
      color: var(--foreground, var(--svo-fg));
      -webkit-font-smoothing: antialiased;
    }
    /* Standalone browser fallback palette (activated on body only when host CSS vars are absent; never touches :root) */
    body[data-standalone="light"] {
      --svo-bg: #f8fafc;
      --svo-fg: #0f172a;
      --svo-muted: #64748b;
      --svo-card: #ffffff;
      --svo-sidebar: #f1f5f9;
      --svo-border: #cbd5e1;
      --svo-card-border: #e2e8f0;
      --svo-primary: #2563eb;
      --svo-primary-fg: #ffffff;
      --svo-code: #334155;
      background: var(--svo-bg);
    }
    body[data-standalone="dark"] {
      --svo-bg: #0b1120;
      --svo-fg: #f1f5f9;
      --svo-muted: #94a3b8;
      --svo-card: #151f32;
      --svo-sidebar: #111827;
      --svo-border: #334155;
      --svo-card-border: #26334d;
      --svo-primary: #3b82f6;
      --svo-primary-fg: #ffffff;
      --svo-code: #cbd5e1;
      background: var(--svo-bg);
    }

    .svo-wrap { max-width: 1340px; margin: 0 auto; display: flex; flex-direction: column; gap: 14px; }
    .svo-header {
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding-bottom: 12px;
      border-bottom: 1px solid var(--card-border, var(--svo-card-border));
    }
    .svo-title-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .svo-h1 {
      margin: 0;
      font-size: 18px;
      font-weight: 600;
      letter-spacing: -0.01em;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }
    .svo-change-id {
      font-size: 12px;
      font-weight: 500;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      padding: 2px 8px;
      border-radius: 5px;
      background: var(--sidebar, var(--svo-sidebar));
      border: 1px solid var(--card-border, var(--svo-card-border));
      color: var(--muted-foreground, var(--svo-muted));
    }
    .svo-top-actions { display: flex; align-items: center; gap: 8px; }
    .svo-btn {
      cursor: pointer;
      font-family: inherit;
      font-size: 12px;
      font-weight: 500;
      padding: 5px 11px;
      border-radius: 6px;
      border: 1px solid var(--border, var(--svo-border));
      background: var(--card, var(--svo-card));
      color: var(--foreground, var(--svo-fg));
      transition: all 0.14s ease;
    }
    .svo-btn:hover { border-color: var(--primary, var(--svo-primary)); }
    .svo-btn.is-active {
      background: var(--primary, var(--svo-primary));
      border-color: var(--primary, var(--svo-primary));
      color: var(--primary-foreground, var(--svo-primary-fg));
    }

    /* Goal & Four-State Summary Bar */
    .svo-goal-box {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 9px 13px;
      border-radius: 8px;
      background: var(--sidebar, var(--svo-sidebar));
      border: 1px solid var(--card-border, var(--svo-card-border));
      font-size: 12.5px;
    }
    .svo-goal-text { flex: 1 1 360px; min-width: 0; }
    .svo-goal-meta {
      color: var(--muted-foreground, var(--svo-muted));
      font-size: 12px;
      margin-top: 2px;
    }
    .svo-stat-pills { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
    .svo-pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 12px;
      font-weight: 600;
      padding: 2px 9px;
      border-radius: 999px;
      white-space: nowrap;
    }
    .svo-pill--added { background: rgba(22, 163, 74, 0.14); border: 1.5px solid #16a34a; color: #15803d; cursor: pointer; }
    .svo-pill--modified { background: rgba(217, 119, 6, 0.14); border: 1.5px solid #d97706; color: #b45309; cursor: pointer; }
    .svo-pill--removed { background: rgba(220, 38, 38, 0.13); border: 1.5px dashed #dc2626; color: #b91c1c; cursor: pointer; }
    .svo-pill--unchanged { background: rgba(148, 163, 184, 0.14); border: 1px solid #94a3b8; color: var(--muted-foreground, var(--svo-muted)); cursor: pointer; }
    body[data-standalone="dark"] .svo-pill--added { color: #4ade80; }
    body[data-standalone="dark"] .svo-pill--modified { color: #fbbf24; }
    body[data-standalone="dark"] .svo-pill--removed { color: #f87171; }

    /* Flow Spotlight Tabs */
    .svo-flow-bar {
      display: flex;
      align-items: center;
      gap: 7px;
      overflow-x: auto;
      padding-bottom: 3px;
    }
    .svo-flow-btn { flex-shrink: 0; }

    /* Interactive Story Walkthrough Strip */
    .svo-walkthrough {
      display: none;
      flex-direction: column;
      gap: 8px;
      padding: 10px 13px;
      border-radius: 8px;
      background: var(--card, var(--svo-card));
      border: 1.5px solid var(--primary, var(--svo-primary));
    }
    .svo-walkthrough.is-open { display: flex; }
    .svo-walk-top {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 12.5px;
    }
    .svo-walk-steps { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    .svo-step-chip {
      cursor: pointer;
      font-size: 12px;
      padding: 3px 9px;
      border-radius: 6px;
      border: 1px solid var(--border, var(--svo-border));
      background: var(--sidebar, var(--svo-sidebar));
      color: var(--foreground, var(--svo-fg));
      transition: all 0.12s ease;
    }
    .svo-step-chip.is-current {
      background: var(--primary, var(--svo-primary));
      border-color: var(--primary, var(--svo-primary));
      color: var(--primary-foreground, var(--svo-primary-fg));
      font-weight: 600;
    }
    .svo-walk-note {
      font-size: 12px;
      color: var(--muted-foreground, var(--svo-muted));
      padding-top: 4px;
      border-top: 1px dashed var(--card-border, var(--svo-card-border));
    }

    /* Main 12-Col Workspace */
    .svo-main {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 16px;
      align-items: start;
    }
    @media (min-width: 980px) {
      .svo-main { grid-template-columns: minmax(0, 7.6fr) minmax(300px, 4.4fr); }
    }

    /* Left Bento Layers */
    .svo-layers { display: flex; flex-direction: column; gap: 11px; min-width: 0; }
    .svo-layer {
      border-radius: 9px;
      border: 1px solid var(--card-border, var(--svo-card-border));
      background: var(--sidebar, var(--svo-sidebar));
      padding: 11px 12px;
      display: flex;
      flex-direction: column;
      gap: 9px;
    }
    .svo-layer--dashed { border-style: dashed; border-color: var(--border, var(--svo-border)); }
    .svo-layer-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      font-size: 12px;
      color: var(--muted-foreground, var(--svo-muted));
      font-weight: 600;
    }
    .svo-layer-hint { font-weight: 400; }

    .svo-grid { display: grid; gap: 9px; grid-template-columns: minmax(0, 1fr); }
    @media (min-width: 620px) {
      .svo-grid--cols-2,
      .svo-grid--cols-3 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (min-width: 1180px) {
      .svo-grid--cols-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    }

    /* Module Card */
    .svo-card {
      position: relative;
      cursor: pointer;
      border-radius: 7px;
      border: 1px solid var(--card-border, var(--svo-card-border));
      border-left-width: 4px;
      background: var(--card, var(--svo-card));
      padding: 10px 12px;
      transition: opacity 0.16s ease, border-color 0.14s ease, box-shadow 0.14s ease;
      display: flex;
      flex-direction: column;
      gap: 5px;
      min-width: 0;
    }
    .svo-card--added { border-left-color: #16a34a; }
    .svo-card--modified { border-left-color: #d97706; }
    .svo-card--removed { border-left-color: #dc2626; border-style: dashed; border-left-style: solid; }
    .svo-card--unchanged { border-left-color: #94a3b8; }

    .svo-card.is-selected {
      border-color: var(--primary, var(--svo-primary));
      border-left-color: var(--primary, var(--svo-primary));
      box-shadow: 0 0 0 1.5px var(--primary, var(--svo-primary));
    }
    .svo-card.is-dimmed { opacity: 0.24; }

    .svo-card-top {
      display: flex;
      flex-direction: column;
      align-items: stretch;
      gap: 5px;
      min-width: 0;
    }
    .svo-card-title {
      width: 100%;
      font-size: 13px;
      font-weight: 600;
      line-height: 1.4;
      word-break: normal;
      overflow-wrap: break-word;
    }
    .svo-card-badges { display: flex; flex-wrap: wrap; gap: 4px; min-width: 0; }
    .svo-card-badges:empty { display: none; }
    .svo-hover-rel {
      position: absolute;
      top: -9px;
      right: 8px;
      z-index: 4;
      pointer-events: none;
      font-size: 11px;
      font-weight: 600;
      line-height: 1.25;
      padding: 1px 7px;
      border-radius: 999px;
      white-space: nowrap;
      background: var(--card, var(--svo-card));
      border: 1px solid var(--primary, var(--svo-primary));
      color: var(--primary, var(--svo-primary));
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
      opacity: 0;
      visibility: hidden;
      transition: opacity 0.12s ease;
    }
    .svo-hover-rel.is-visible {
      opacity: 1;
      visibility: visible;
    }
    .svo-tag {
      font-size: 11px;
      font-weight: 600;
      padding: 1px 6px;
      border-radius: 4px;
      white-space: nowrap;
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .svo-tag--added { background: rgba(22, 163, 74, 0.15); color: #15803d; border: 1px solid rgba(22, 163, 74, 0.45); }
    .svo-tag--modified { background: rgba(217, 119, 6, 0.15); color: #b45309; border: 1px solid rgba(217, 119, 6, 0.45); }
    .svo-tag--removed { background: rgba(220, 38, 38, 0.14); color: #b91c1c; border: 1px dashed rgba(220, 38, 38, 0.55); }
    .svo-tag--step {
      background: var(--primary, var(--svo-primary));
      color: var(--primary-foreground, var(--svo-primary-fg));
    }
    .svo-tag--rel {
      background: var(--sidebar, var(--svo-sidebar));
      border: 1px solid var(--primary, var(--svo-primary));
      color: var(--foreground, var(--svo-fg));
    }
    body[data-standalone="dark"] .svo-tag--added { color: #4ade80; }
    body[data-standalone="dark"] .svo-tag--modified { color: #fbbf24; }
    body[data-standalone="dark"] .svo-tag--removed { color: #f87171; }

    .svo-card-sub {
      margin: 0;
      font-size: 12px;
      color: var(--muted-foreground, var(--svo-muted));
      line-height: 1.45;
    }
    .svo-drill-btn {
      align-self: flex-start;
      margin-top: 3px;
      padding: 2px 8px;
      font-size: 11.5px;
      font-weight: 600;
      border-radius: 4px;
      border: 1px solid var(--border, var(--svo-border));
      background: var(--sidebar, var(--svo-sidebar));
      color: var(--foreground, var(--svo-fg));
      cursor: pointer;
    }
    .svo-drill-btn:hover { border-color: var(--primary, var(--svo-primary)); }

    /* Inline Drill-down Submap */
    .svo-submap {
      display: none;
      margin-top: 4px;
      padding-top: 10px;
      border-top: 1px solid var(--card-border, var(--svo-card-border));
      flex-direction: column;
      gap: 8px;
    }
    .svo-submap.is-open { display: flex; }
    .svo-submap-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 12px;
      font-weight: 600;
    }
    .svo-subgroup {
      border-radius: 6px;
      border: 1px solid var(--card-border, var(--svo-card-border));
      border-left-width: 3px;
      background: var(--card, var(--svo-card));
      padding: 8px 10px;
      font-size: 12px;
    }
    .svo-subgroup--added { border-left-color: #16a34a; }
    .svo-subgroup--modified { border-left-color: #d97706; }
    .svo-subgroup--removed { border-left-color: #dc2626; }
    .svo-subgroup--unchanged { border-left-color: #94a3b8; }
    .svo-subgroup-title { font-weight: 600; margin-bottom: 4px; }
    .svo-subgroup-list {
      margin: 0;
      padding-left: 16px;
      color: var(--muted-foreground, var(--svo-muted));
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    /* Right Sticky Inspector */
    .svo-inspector {
      border-radius: 9px;
      border: 1px solid var(--card-border, var(--svo-card-border));
      background: var(--card, var(--svo-card));
      padding: 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 11px;
    }
    @media (min-width: 980px) {
      .svo-inspector { position: sticky; top: 12px; }
    }
    .svo-insp-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      padding-bottom: 8px;
      border-bottom: 1px solid var(--card-border, var(--svo-card-border));
      font-size: 11.5px;
      color: var(--muted-foreground, var(--svo-muted));
      font-weight: 600;
    }
    .svo-insp-title { margin: 0; font-size: 15px; font-weight: 600; }
    .svo-insp-summary {
      margin: 4px 0 0;
      font-size: 12.5px;
      color: var(--muted-foreground, var(--svo-muted));
      line-height: 1.55;
    }
    .svo-delta-callout {
      border-radius: 7px;
      padding: 9px 11px;
      font-size: 12px;
      border: 1px solid rgba(22, 163, 74, 0.45);
      background: rgba(22, 163, 74, 0.08);
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
    .svo-delta-callout--modified {
      border-color: rgba(217, 119, 6, 0.45);
      background: rgba(217, 119, 6, 0.08);
    }
    .svo-delta-callout--removed {
      border-color: rgba(220, 38, 38, 0.45);
      background: rgba(220, 38, 38, 0.08);
    }
    .svo-sec-label { font-size: 12px; font-weight: 600; margin-bottom: 4px; }
    .svo-list {
      margin: 0;
      padding-left: 17px;
      font-size: 12px;
      color: var(--muted-foreground, var(--svo-muted));
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .svo-rel-group { display: flex; flex-direction: column; gap: 6px; padding-top: 8px; border-top: 1px solid var(--card-border, var(--svo-card-border)); }
    .svo-rel-chips { display: flex; flex-wrap: wrap; gap: 5px; }
    .svo-rel-chip {
      cursor: pointer;
      font-size: 11.5px;
      padding: 2px 8px;
      border-radius: 5px;
      border: 1px solid var(--border, var(--svo-border));
      background: var(--sidebar, var(--svo-sidebar));
      color: var(--foreground, var(--svo-fg));
    }
    .svo-rel-chip:hover { border-color: var(--primary, var(--svo-primary)); }

    details.svo-exact {
      border-radius: 7px;
      border: 1px solid var(--card-border, var(--svo-card-border));
      background: var(--sidebar, var(--svo-sidebar));
      padding: 8px 11px;
      font-size: 12px;
    }
    details.svo-exact > summary { cursor: pointer; font-weight: 600; user-select: none; }
    .svo-exact-body {
      margin-top: 7px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 11.5px;
      color: var(--code-foreground, var(--svo-code, inherit));
      word-break: break-all;
    }

    /* Governance Footer */
    .svo-gov {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 10px;
      padding-top: 6px;
    }
    @media (min-width: 860px) {
      .svo-gov { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    }
    .svo-gov-card {
      border-radius: 8px;
      border: 1px solid var(--card-border, var(--svo-card-border));
      background: var(--card, var(--svo-card));
      padding: 11px 13px;
    }
  </style>
</head>
<body>
  <div class="svo-wrap">
    <header class="svo-header">
      <div class="svo-title-row">
        <h1 class="svo-h1">
          <span id="ui-title"></span>
          <span id="ui-change-id" class="svo-change-id"></span>
        </h1>
        <div class="svo-top-actions">
          <button type="button" id="btn-reset" class="svo-btn">重置全景</button>
          <button type="button" id="btn-theme" class="svo-btn" style="display:none;">切换深浅色</button>
        </div>
      </div>

      <div class="svo-goal-box">
        <div class="svo-goal-text">
          <div><strong>核心目标：</strong><span id="ui-goal"></span></div>
          <div id="ui-storage-meta" class="svo-goal-meta"></div>
        </div>
        <div id="ui-stat-pills" class="svo-stat-pills"></div>
      </div>

      <div id="ui-flow-bar" class="svo-flow-bar" role="tablist" aria-label="架构审阅聚光灯"></div>

      <div id="ui-walkthrough" class="svo-walkthrough">
        <div class="svo-walk-top">
          <span id="ui-walk-summary" style="font-weight:600;"></span>
          <div style="display:flex;gap:6px;">
            <button type="button" id="btn-prev-step" class="svo-btn" title="快捷键 ←">◀ 上一步</button>
            <button type="button" id="btn-next-step" class="svo-btn" title="快捷键 →">下一步 ▶</button>
          </div>
        </div>
        <div id="ui-walk-steps" class="svo-walk-steps"></div>
        <div id="ui-walk-note" class="svo-walk-note"></div>
      </div>
    </header>

    <div class="svo-main">
      <div id="ui-layers" class="svo-layers"></div>

      <aside class="svo-inspector" aria-label="模块详情检视器">
        <div class="svo-insp-head">
          <span id="insp-layer"></span>
          <span id="insp-status-badge" class="svo-tag"></span>
        </div>
        <div>
          <h2 id="insp-title" class="svo-insp-title"></h2>
          <p id="insp-summary" class="svo-insp-summary"></p>
        </div>
        <div id="insp-delta-box" class="svo-delta-callout" style="display:none;">
          <strong id="insp-delta-title"></strong>
          <span id="insp-delta-detail"></span>
        </div>
        <div>
          <div class="svo-sec-label">核心职责与可观测行为</div>
          <ul id="insp-points" class="svo-list"></ul>
        </div>
        <div id="insp-rel-section" class="svo-rel-group">
          <div id="insp-up-wrap">
            <div class="svo-sec-label">⬆ 上游进入 / 调用方</div>
            <div id="insp-up-chips" class="svo-rel-chips"></div>
          </div>
          <div id="insp-down-wrap">
            <div class="svo-sec-label">⬇ 下游驱动 / 依赖</div>
            <div id="insp-down-chips" class="svo-rel-chips"></div>
          </div>
        </div>
        <details class="svo-exact" open>
          <summary>精确层：源码坐标与接口 / 数据契约</summary>
          <div id="insp-exact" class="svo-exact-body"></div>
        </details>
      </aside>
    </div>

    <footer id="ui-gov" class="svo-gov"></footer>
  </div>

  <script id="spec-overview-data" type="application/json">
${safeJson}
  </script>

  <script>
    (function () {
      const themeBtn = document.getElementById("btn-theme");
      function syncThemeMode() {
        const hostFg = getComputedStyle(document.documentElement).getPropertyValue("--foreground").trim();
        if (!hostFg) {
          if (!document.body.getAttribute("data-standalone")) {
            const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
            document.body.setAttribute("data-standalone", prefersDark ? "dark" : "light");
          }
          themeBtn.style.display = "inline-block";
        } else {
          document.body.removeAttribute("data-standalone");
          themeBtn.style.display = "none";
        }
      }
      syncThemeMode();
      window.addEventListener("themechange", syncThemeMode);
      themeBtn.addEventListener("click", () => {
        const cur = document.body.getAttribute("data-standalone");
        document.body.setAttribute("data-standalone", cur === "dark" ? "light" : "dark");
      });

      const rawData = document.getElementById("spec-overview-data").textContent;
      const MODEL = JSON.parse(rawData);

      const nodeMap = new Map();
      const nodeLayerMap = new Map();
      const counts = { added: 0, modified: 0, removed: 0, unchanged: 0 };

      (MODEL.layers || []).forEach((layer) => {
        (layer.nodes || []).forEach((node) => {
          nodeMap.set(node.id, node);
          nodeLayerMap.set(node.id, layer.title);
          const st = node.status || "unchanged";
          if (st in counts) counts[st] += 1;
        });
      });

      const firstNodeId = MODEL.defaultNodeId && nodeMap.has(MODEL.defaultNodeId)
        ? MODEL.defaultNodeId
        : (nodeMap.keys().next().value || "");

      let currentMode = "all";
      let currentFlowStepIdx = 0;
      let selectedNodeId = firstNodeId;
      let hoveredNodeId = null;
      const openSubmaps = new Set();

      document.getElementById("ui-title").textContent = MODEL.title || "Spec 架构可视化审阅";
      const changeIdEl = document.getElementById("ui-change-id");
      if (MODEL.changeId) {
        changeIdEl.textContent = MODEL.changeId;
      } else {
        changeIdEl.style.display = "none";
      }
      document.getElementById("ui-goal").textContent = MODEL.goal || "";
      const storageMeta = MODEL.impactSummary && MODEL.impactSummary.storageAndContract;
      const metaEl = document.getElementById("ui-storage-meta");
      if (storageMeta) {
        metaEl.textContent = "存储与契约影响：" + storageMeta;
      } else {
        metaEl.style.display = "none";
      }

      const pillsEl = document.getElementById("ui-stat-pills");
      const addPill = (cls, text, onClick) => {
        const span = document.createElement("span");
        span.className = "svo-pill " + cls;
        span.textContent = text;
        if (onClick) span.addEventListener("click", onClick);
        pillsEl.appendChild(span);
      };
      addPill("svo-pill--added", "+新增 " + counts.added, () => activateMode("delta"));
      addPill("svo-pill--modified", "~改造 " + counts.modified, () => activateMode("delta"));
      if (counts.removed > 0) {
        addPill("svo-pill--removed", "-移除 " + counts.removed, () => activateMode("delta"));
      }
      addPill("svo-pill--unchanged", "既有基座 " + counts.unchanged, () => activateMode("all"));

      const flowBar = document.getElementById("ui-flow-bar");
      const flowDefs = new Map();
      (MODEL.flows || []).forEach((f) => flowDefs.set(f.id, f));

      function createTabButton(modeId, label) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "svo-btn svo-flow-btn";
        btn.setAttribute("data-mode", modeId);
        btn.textContent = label;
        btn.addEventListener("click", () => activateMode(modeId));
        flowBar.appendChild(btn);
      }

      createTabButton("all", "🗺️ 完整架构全景");
      createTabButton("delta", "✨ 聚光：仅看本次新增与改造");
      (MODEL.flows || []).forEach((f) => createTabButton(f.id, f.label));

      const layersContainer = document.getElementById("ui-layers");
      const cardElements = new Map();
      const submapElements = new Map();

      function defaultStatusBadgeText(node) {
        if (node.statusLabel) return node.statusLabel;
        if (node.status === "added") return "+新增";
        if (node.status === "modified") return "~改造";
        if (node.status === "removed") return "-移除";
        return "";
      }

      (MODEL.layers || []).forEach((layer) => {
        const sec = document.createElement("section");
        sec.className = "svo-layer" + (layer.dashed ? " svo-layer--dashed" : "");

        const head = document.createElement("div");
        head.className = "svo-layer-head";
        const tSpan = document.createElement("span");
        tSpan.textContent = layer.title;
        head.appendChild(tSpan);
        if (layer.hint) {
          const hSpan = document.createElement("span");
          hSpan.className = "svo-layer-hint";
          hSpan.textContent = layer.hint;
          head.appendChild(hSpan);
        }
        sec.appendChild(head);

        const cols = layer.columns === 1 ? 1 : (layer.columns === 3 ? 3 : 2);
        const grid = document.createElement("div");
        grid.className = "svo-grid" + (cols > 1 ? " svo-grid--cols-" + cols : "");

        (layer.nodes || []).forEach((node) => {
          const st = node.status || "unchanged";
          const card = document.createElement("div");
          card.className = "svo-card svo-card--" + st;
          card.setAttribute("data-node-id", node.id);

          const top = document.createElement("div");
          top.className = "svo-card-top";
          const titleEl = document.createElement("div");
          titleEl.className = "svo-card-title";
          titleEl.textContent = node.title;
          top.appendChild(titleEl);

          const badgeWrap = document.createElement("div");
          badgeWrap.className = "svo-card-badges";
          top.appendChild(badgeWrap);
          card.appendChild(top);

          const hoverRel = document.createElement("span");
          hoverRel.className = "svo-hover-rel";
          hoverRel.setAttribute("aria-hidden", "true");
          card.appendChild(hoverRel);

          const sub = document.createElement("p");
          sub.className = "svo-card-sub";
          sub.textContent = node.subtitle || "";
          card.appendChild(sub);

          if (node.submap && Array.isArray(node.submap.groups)) {
            const drillBtn = document.createElement("button");
            drillBtn.type = "button";
            drillBtn.className = "svo-drill-btn";
            const btnLabel = node.submap.buttonText || "展开内部子结构";
            drillBtn.textContent = "▾ " + btnLabel;
            drillBtn.addEventListener("click", (ev) => {
              ev.stopPropagation();
              const subEl = submapElements.get(node.id);
              if (!subEl) return;
              if (openSubmaps.has(node.id)) {
                openSubmaps.delete(node.id);
                subEl.classList.remove("is-open");
                drillBtn.textContent = "▾ " + btnLabel;
              } else {
                openSubmaps.add(node.id);
                subEl.classList.add("is-open");
                drillBtn.textContent = "▴ 收起内部子结构";
              }
            });
            card.appendChild(drillBtn);
          }

          card.addEventListener("click", () => selectNode(node.id));
          card.addEventListener("mouseenter", () => {
            if (currentMode === "all") {
              hoveredNodeId = node.id;
              refreshCanvas();
            }
          });
          card.addEventListener("mouseleave", () => {
            if (currentMode === "all" && hoveredNodeId === node.id) {
              hoveredNodeId = null;
              refreshCanvas();
            }
          });

          grid.appendChild(card);
          cardElements.set(node.id, { card, badgeWrap, hoverRel });
        });

        sec.appendChild(grid);

        (layer.nodes || []).forEach((node) => {
          if (!node.submap || !Array.isArray(node.submap.groups)) return;
          const subWrap = document.createElement("div");
          subWrap.className = "svo-submap";

          const subHead = document.createElement("div");
          subHead.className = "svo-submap-head";
          const subTitle = document.createElement("span");
          subTitle.textContent = "↳ " + (node.submap.title || (node.title + " · 内部结构"));
          subHead.appendChild(subTitle);
          subWrap.appendChild(subHead);

          const sCols = node.submap.columns === 3 ? 3 : 2;
          const subGrid = document.createElement("div");
          subGrid.className = "svo-grid svo-grid--cols-" + sCols;

          node.submap.groups.forEach((g) => {
            const gCard = document.createElement("div");
            gCard.className = "svo-subgroup svo-subgroup--" + (g.status || "unchanged");
            const gt = document.createElement("div");
            gt.className = "svo-subgroup-title";
            gt.textContent = g.title;
            gCard.appendChild(gt);

            const ul = document.createElement("ul");
            ul.className = "svo-subgroup-list";
            (g.items || []).forEach((it) => {
              const li = document.createElement("li");
              li.textContent = it;
              ul.appendChild(li);
            });
            gCard.appendChild(ul);
            subGrid.appendChild(gCard);
          });

          subWrap.appendChild(subGrid);
          sec.appendChild(subWrap);
          submapElements.set(node.id, subWrap);
        });

        layersContainer.appendChild(sec);
      });

      const govContainer = document.getElementById("ui-gov");
      const gov = MODEL.governance || {};
      const govSections = [
        { title: "🚫 明确不做（Non-Goals）", items: gov.nonGoals || [] },
        { title: "🛡️ 关键风险与工程兜底", items: gov.risks || [] },
        { title: "📌 待审阅确认决策", items: gov.decisions || [] },
      ];
      govSections.forEach((gs) => {
        if (!gs.items.length) return;
        const box = document.createElement("div");
        box.className = "svo-gov-card";
        const label = document.createElement("div");
        label.className = "svo-sec-label";
        label.textContent = gs.title;
        box.appendChild(label);
        const ul = document.createElement("ul");
        ul.className = "svo-list";
        gs.items.forEach((item) => {
          const li = document.createElement("li");
          li.textContent = item;
          ul.appendChild(li);
        });
        box.appendChild(ul);
        govContainer.appendChild(box);
      });

      function renderInspector(nodeId) {
        const node = nodeMap.get(nodeId);
        if (!node) return;
        const insp = node.inspector || {};
        const st = node.status || "unchanged";

        document.getElementById("insp-layer").textContent = nodeLayerMap.get(nodeId) || "";
        const stBadge = document.getElementById("insp-status-badge");
        if (st === "added") {
          stBadge.className = "svo-tag svo-tag--added";
          stBadge.textContent = defaultStatusBadgeText(node);
        } else if (st === "modified") {
          stBadge.className = "svo-tag svo-tag--modified";
          stBadge.textContent = defaultStatusBadgeText(node);
        } else if (st === "removed") {
          stBadge.className = "svo-tag svo-tag--removed";
          stBadge.textContent = defaultStatusBadgeText(node);
        } else {
          stBadge.className = "svo-tag";
          stBadge.textContent = "既有不变基座";
        }

        document.getElementById("insp-title").textContent = node.title;
        document.getElementById("insp-summary").textContent = insp.summary || node.subtitle || "";

        const deltaBox = document.getElementById("insp-delta-box");
        if (insp.deltaDetail) {
          deltaBox.style.display = "flex";
          deltaBox.className =
            "svo-delta-callout" +
            (st === "modified"
              ? " svo-delta-callout--modified"
              : st === "removed"
              ? " svo-delta-callout--removed"
              : "");
          document.getElementById("insp-delta-title").textContent =
            insp.deltaTitle || (st === "added" ? "🟢 本次新增与改后效果" : "🟡 本次改造与改后效果");
          document.getElementById("insp-delta-detail").textContent = insp.deltaDetail;
        } else {
          deltaBox.style.display = "none";
        }

        const ptsEl = document.getElementById("insp-points");
        ptsEl.innerHTML = "";
        (insp.points || []).forEach((p) => {
          const li = document.createElement("li");
          li.textContent = p;
          ptsEl.appendChild(li);
        });

        const fillRelChips = (wrapId, chipsId, ids) => {
          const wrap = document.getElementById(wrapId);
          const container = document.getElementById(chipsId);
          container.innerHTML = "";
          const validIds = (ids || []).filter((id) => nodeMap.has(id));
          if (!validIds.length) {
            wrap.style.display = "none";
            return;
          }
          wrap.style.display = "block";
          validIds.forEach((tid) => {
            const target = nodeMap.get(tid);
            const chip = document.createElement("button");
            chip.type = "button";
            chip.className = "svo-rel-chip";
            chip.textContent = target.title;
            chip.addEventListener("click", () => selectNode(tid));
            container.appendChild(chip);
          });
        };
        fillRelChips("insp-up-wrap", "insp-up-chips", node.upstream);
        fillRelChips("insp-down-wrap", "insp-down-chips", node.downstream);

        const exactEl = document.getElementById("insp-exact");
        exactEl.innerHTML = "";
        const exact = insp.exactLayer || {};
        (exact.files || []).forEach((f) => {
          const d = document.createElement("div");
          d.textContent = "📄 " + f;
          exactEl.appendChild(d);
        });
        (exact.contracts || []).forEach((c) => {
          const d = document.createElement("div");
          d.textContent = "⚙️ " + c;
          exactEl.appendChild(d);
        });
      }

      function renderWalkthrough() {
        const walkBox = document.getElementById("ui-walkthrough");
        const flow = flowDefs.get(currentMode);
        if (!flow || !Array.isArray(flow.steps) || !flow.steps.length) {
          walkBox.classList.remove("is-open");
          return;
        }
        walkBox.classList.add("is-open");
        document.getElementById("ui-walk-summary").textContent = flow.summary || flow.label;

        const stepsContainer = document.getElementById("ui-walk-steps");
        stepsContainer.innerHTML = "";
        flow.steps.forEach((st, idx) => {
          const chip = document.createElement("button");
          chip.type = "button";
          chip.className = "svo-step-chip" + (idx === currentFlowStepIdx ? " is-current" : "");
          const target = nodeMap.get(st.nodeId);
          chip.textContent = (st.badge || ("步骤 " + (idx + 1))) + (target ? (" · " + target.title) : "");
          chip.addEventListener("click", () => {
            currentFlowStepIdx = idx;
            selectNode(st.nodeId, true);
          });
          stepsContainer.appendChild(chip);
        });

        const activeStep = flow.steps[currentFlowStepIdx] || flow.steps[0];
        document.getElementById("ui-walk-note").textContent =
          (activeStep.badge ? activeStep.badge + "：" : "") + (activeStep.note || "");
      }

        let lastBadgeModeKey = null;
        function syncCardBadges(activeFlow, flowStepMap) {
          const modeKey = currentMode;
          if (lastBadgeModeKey === modeKey) return;
          lastBadgeModeKey = modeKey;
          cardElements.forEach(({ badgeWrap }, id) => {
            const node = nodeMap.get(id);
            const st = node.status || "unchanged";
            badgeWrap.innerHTML = "";
            const addTag = (cls, txt) => {
              if (!txt) return;
              const sp = document.createElement("span");
              sp.className = "svo-tag " + cls;
              sp.textContent = txt;
              badgeWrap.appendChild(sp);
            };
            if (activeFlow && flowStepMap.has(id)) {
              addTag("svo-tag--step", flowStepMap.get(id));
            }
            const deltaTxt = defaultStatusBadgeText(node);
            if (deltaTxt && st !== "unchanged") {
              addTag("svo-tag--" + st, deltaTxt);
            }
          });
        }

        function refreshCanvas() {
        flowBar.querySelectorAll(".svo-flow-btn").forEach((btn) => {
          btn.classList.toggle("is-active", btn.getAttribute("data-mode") === currentMode);
        });

        const activeFlow = flowDefs.get(currentMode);
        const flowStepMap = new Map();
        if (activeFlow && Array.isArray(activeFlow.steps)) {
          activeFlow.steps.forEach((s) => {
            if (!flowStepMap.has(s.nodeId)) {
              flowStepMap.set(s.nodeId, s.badge);
            } else {
              flowStepMap.set(s.nodeId, flowStepMap.get(s.nodeId) + " / " + s.badge);
            }
          });
        }

        syncCardBadges(activeFlow, flowStepMap);

        const hoverNode = hoveredNodeId ? nodeMap.get(hoveredNodeId) : null;
        const hoverUp = new Set(hoverNode ? (hoverNode.upstream || []) : []);
        const hoverDown = new Set(hoverNode ? (hoverNode.downstream || []) : []);

        cardElements.forEach(({ card, hoverRel }, id) => {
          const node = nodeMap.get(id);
          const st = node.status || "unchanged";
          card.classList.toggle("is-selected", id === selectedNodeId);

          if (!activeFlow && hoverNode && id !== hoveredNodeId) {
            const isUp = hoverUp.has(id);
            const isDown = hoverDown.has(id);
            if (isUp && isDown) {
              hoverRel.textContent = "⇅ 上下游";
              hoverRel.classList.add("is-visible");
            } else if (isUp) {
              hoverRel.textContent = "⬆ 上游";
              hoverRel.classList.add("is-visible");
            } else if (isDown) {
              hoverRel.textContent = "⬇ 下游";
              hoverRel.classList.add("is-visible");
            } else {
              hoverRel.classList.remove("is-visible");
            }
          } else {
            hoverRel.classList.remove("is-visible");
          }

          let dimmed = false;
          if (hoverNode) {
            dimmed = id !== hoveredNodeId && !hoverUp.has(id) && !hoverDown.has(id);
          } else if (currentMode === "delta") {
            dimmed = st === "unchanged";
          } else if (activeFlow) {
            dimmed = !flowStepMap.has(id);
          }
          card.classList.toggle("is-dimmed", dimmed);
        });

        renderWalkthrough();
      }

      function selectNode(nodeId, fromFlowStep = false) {
        if (!nodeMap.has(nodeId)) return;
        selectedNodeId = nodeId;
        if (!fromFlowStep && flowDefs.has(currentMode)) {
          const flow = flowDefs.get(currentMode);
          const idx = (flow.steps || []).findIndex((s) => s.nodeId === nodeId);
          if (idx >= 0) currentFlowStepIdx = idx;
        }
        renderInspector(nodeId);
        refreshCanvas();
      }

      function activateMode(modeId) {
        currentMode = modeId;
        hoveredNodeId = null;
        currentFlowStepIdx = 0;
        if (modeId === "delta") {
          for (const [id, node] of nodeMap.entries()) {
            if (node.status === "added" || node.status === "modified") {
              selectedNodeId = id;
              break;
            }
          }
        } else if (flowDefs.has(modeId)) {
          const flow = flowDefs.get(modeId);
          if (flow.steps && flow.steps[0]) {
            selectedNodeId = flow.steps[0].nodeId;
          }
        }
        renderInspector(selectedNodeId);
        refreshCanvas();
      }

      function stepFlow(delta) {
        const flow = flowDefs.get(currentMode);
        if (!flow || !flow.steps.length) return;
        currentFlowStepIdx = (currentFlowStepIdx + delta + flow.steps.length) % flow.steps.length;
        selectNode(flow.steps[currentFlowStepIdx].nodeId, true);
      }

      document.getElementById("btn-reset").addEventListener("click", () => activateMode("all"));
      document.getElementById("btn-prev-step").addEventListener("click", () => stepFlow(-1));
      document.getElementById("btn-next-step").addEventListener("click", () => stepFlow(1));
      window.addEventListener("keydown", (ev) => {
        if (!flowDefs.has(currentMode)) return;
        if (ev.key === "ArrowLeft") stepFlow(-1);
        if (ev.key === "ArrowRight") stepFlow(1);
      });

      if (firstNodeId) renderInspector(firstNodeId);
      refreshCanvas();
    })();
  </script>
</body>
</html>
`;
}

function main() {
  const opts = parseArgs(process.argv);

  if (opts.extract) {
    const absHtml = path.resolve(opts.extract);
    if (!fs.existsSync(absHtml)) {
      console.error(`Error: 文件不存在：${absHtml}`);
      process.exit(1);
    }
    const model = extractModelFromHtml(fs.readFileSync(absHtml, "utf8"));
    const jsonOut = JSON.stringify(model, null, 2) + "\n";
    if (opts.out) {
      const absOut = path.resolve(opts.out);
      fs.mkdirSync(path.dirname(absOut), { recursive: true });
      fs.writeFileSync(absOut, jsonOut, "utf8");
      console.log(JSON.stringify({ ok: true, extractedTo: absOut }));
    } else {
      process.stdout.write(jsonOut);
    }
    return;
  }

  if (!opts.input || !opts.out) {
    console.error(
      "Error: 编译时请同时提供输入模型与输出路径：node build_overview.mjs <model.json> --out <overview.html>"
    );
    process.exit(1);
  }

  const absIn = path.resolve(opts.input);
  if (!fs.existsSync(absIn)) {
    console.error(`Error: 输入模型文件不存在：${absIn}`);
    process.exit(1);
  }

  const model = JSON.parse(fs.readFileSync(absIn, "utf8"));
  const html = generateHtml(model);
  const absOut = path.resolve(opts.out);
  fs.mkdirSync(path.dirname(absOut), { recursive: true });
  fs.writeFileSync(absOut, html, "utf8");

  console.log(
    JSON.stringify(
      {
        ok: true,
        input: absIn,
        output: absOut,
        layers: (model.layers || []).length,
        nodes: (model.layers || []).reduce(
          (acc, l) => acc + (l.nodes || []).length,
          0
        ),
        flows: (model.flows || []).length,
      },
      null,
      2
    )
  );
}

main();
