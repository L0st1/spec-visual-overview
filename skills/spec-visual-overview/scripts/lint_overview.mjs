#!/usr/bin/env node
// SPDX-License-Identifier: LicenseRef-MITNC-1.1
// Rights-Reserved: TDM reserved under EU 2019/790 Art. 4(3), subject to LICENSE
/**
 * Cognitive-load & architectural-integrity linter for spec-visual-overview.
 * Validates either compiled <change-dir>/overview.html (via embedded #spec-overview-data JSON)
 * or raw <model.json>.
 *
 * Usage:
 *   node lint_overview.mjs <path/to/overview.html|model.json> [--format text|json]
 */

import fs from "node:fs";
import path from "node:path";

const VALID_STATUSES = new Set(["added", "modified", "removed", "unchanged"]);

function parseArgs(argv) {
  const opts = { files: [], format: "text" };
  for (let i = 2; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--format" && argv[i + 1]) {
      opts.format = argv[i + 1];
      i += 1;
    } else if (arg.startsWith("--format=")) {
      opts.format = arg.slice("--format=".length);
    } else if (arg === "-h" || arg === "--help") {
      console.log(
        "Usage: node lint_overview.mjs <overview.html|model.json> [--format text|json]"
      );
      process.exit(0);
    } else if (!arg.startsWith("-")) {
      opts.files.push(arg);
    }
  }
  return opts;
}

function loadModel(absPath) {
  const raw = fs.readFileSync(absPath, "utf8");
  if (absPath.toLowerCase().endsWith(".json")) {
    return JSON.parse(raw);
  }
  const re =
    /<script\s+id="spec-overview-data"\s+type="application\/json">([\s\S]*?)<\/script>/i;
  const match = re.exec(raw);
  if (!match) {
    throw new Error(
      '未在 HTML 中检测到 <script id="spec-overview-data">，请使用 build_overview.mjs 编译生成 overview.html。'
    );
  }
  return JSON.parse(match[1].replace(/<\\\/script>/gi, "</script>"));
}

function lintSingleFile(filePath) {
  const absPath = path.resolve(filePath);
  const findings = [];
  const push = (severity, ruleId, message, hint) => {
    findings.push({ severity, ruleId, message, ...(hint ? { hint } : {}) });
  };

  if (!fs.existsSync(absPath)) {
    push("error", "file/exists", `文件不存在：${absPath}`);
    return buildReport(filePath, findings);
  }

  let model;
  try {
    model = loadModel(absPath);
  } catch (err) {
    push(
      "error",
      "model/parse",
      err instanceof Error ? err.message : String(err)
    );
    return buildReport(filePath, findings);
  }

  if (!model.title || typeof model.title !== "string" || !model.title.trim()) {
    push("error", "model/title", "缺少非空 title 字段。");
  }
  if (!model.goal || typeof model.goal !== "string" || !model.goal.trim()) {
    push("error", "model/goal", "缺少非空 goal（一句话核心目标）。");
  } else if (model.goal.trim().length > 130) {
    push(
      "warn",
      "cognitive/goal-length",
      `一句话目标过长（当前 ${model.goal.trim().length} 字，建议 ≤ 100 字）。`
    );
  }

  const layers = Array.isArray(model.layers) ? model.layers : [];
  if (layers.length < 2 || layers.length > 6) {
    push(
      "error",
      "cognitive/layer-count",
      `分层数量应控制在 2 ~ 6 层之间（推荐 3 ~ 5 层），当前为 ${layers.length} 层。`
    );
  }

  const nodeIds = new Set();
  const allNodes = [];

  layers.forEach((layer, lIdx) => {
    const lName = layer.title || `Layer#${lIdx + 1}`;
    if (!layer.title || !String(layer.title).trim()) {
      push("error", "layer/title", `第 ${lIdx + 1} 层缺少 title。`);
    }
    const nodes = Array.isArray(layer.nodes) ? layer.nodes : [];
    if (nodes.length === 0) {
      push("error", "cognitive/card-density", `分层「${lName}」内没有任何模块卡片。`);
    } else if (nodes.length > 6) {
      push(
        "error",
        "cognitive/card-density",
        `分层「${lName}」顶层卡片过多（${nodes.length} 张 > 上限 6 张），请聚合卡片或将内部细项收纳进 submap 下钻。`
      );
    }

    nodes.forEach((node) => {
      if (!node.id || typeof node.id !== "string") {
        push("error", "node/id", `分层「${lName}」存在缺少字符串 id 的卡片。`);
        return;
      }
      if (nodeIds.has(node.id)) {
        push("error", "node/duplicate-id", `存在重复的节点 id "${node.id}"。`);
      }
      nodeIds.add(node.id);
      allNodes.push(node);
    });
  });

  if (allNodes.length > 16) {
    push(
      "error",
      "cognitive/total-cards",
      `首屏顶层卡片总数过多（${allNodes.length} 张 > 16 张），会导致阅读过载；请控制在 6 ~ 14 张并使用 submap 承载子结构。`
    );
  } else if (allNodes.length > 14) {
    push(
      "warn",
      "cognitive/total-cards",
      `首屏顶层卡片已有 ${allNodes.length} 张，建议精简在 14 张以内以保持一眼扫清。`
    );
  }

  let unchangedCount = 0;
  let addedCount = 0;
  let deltaCount = 0;

  allNodes.forEach((node) => {
    const title = String(node.title || "").trim();
    const subtitle = String(node.subtitle || "").trim();

    if (!title) {
      push("error", "node/title", `节点 "${node.id}" 缺少 title。`);
    } else {
      if (title.length > 34) {
        push(
          "error",
          "cognitive/card-text-length",
          `节点 "${node.id}" 标题过长（${title.length} 字 > 34 字）："${title}"；画布卡片只当路标，请把说明移入 inspector。`
        );
      } else if (title.length > 24) {
        push(
          "warn",
          "cognitive/card-text-length",
          `节点 "${node.id}" 标题略长（${title.length} 字，建议 ≤ 24 字）。`
        );
      }
      if (/(?:[A-Za-z0-9_-]+\/){2,}[A-Za-z0-9_.-]+\.[A-Za-z0-9]+/.test(title + " " + subtitle)) {
        push(
          "error",
          "cognitive/no-path-on-card",
          `节点 "${node.id}" 的画布标题或一句话定位中塞入了源码文件路径；路径必须移入 inspector.exactLayer.files。`
        );
      }
    }

    if (!subtitle) {
      push("error", "node/subtitle", `节点 "${node.id}" 缺少一句话定位 subtitle。`);
    } else if (subtitle.length > 72) {
      push(
        "error",
        "cognitive/card-text-length",
        `节点 "${node.id}" 的 subtitle 过长（${subtitle.length} 字 > 72 字），违反「卡片不塞说明书」原则。`
      );
    } else if (subtitle.length > 52) {
      push(
        "warn",
        "cognitive/card-text-length",
        `节点 "${node.id}" 的 subtitle 偏长（${subtitle.length} 字，建议 ≤ 52 字）。`
      );
    }

    if (!VALID_STATUSES.has(node.status)) {
      push(
        "error",
        "node/status",
        `节点 "${node.id}" 的 status "${node.status}" 非法（允许：added | modified | removed | unchanged）。`
      );
    } else {
      if (node.status === "unchanged") unchangedCount += 1;
      if (node.status === "added") addedCount += 1;
      if (node.status !== "unchanged") deltaCount += 1;
    }

    const insp = node.inspector;
    if (!insp || typeof insp !== "object") {
      push("error", "inspector/missing", `节点 "${node.id}" 缺少 inspector 详情对象。`);
    } else {
      if (!insp.summary || !String(insp.summary).trim()) {
        push("error", "inspector/summary", `节点 "${node.id}" 缺少 inspector.summary。`);
      }
      if (!Array.isArray(insp.points) || insp.points.length === 0) {
        push("error", "inspector/points", `节点 "${node.id}" 的 inspector.points 至少需包含 1 条要点。`);
      }
      if (
        (node.status === "added" || node.status === "modified") &&
        (!insp.deltaDetail || !String(insp.deltaDetail).trim())
      ) {
        push(
          "error",
          "inspector/delta-detail",
          `新增/改造节点 "${node.id}" 必须填写 inspector.deltaDetail 以说明本次改后具体效果。`
        );
      }
      const exact = insp.exactLayer || {};
      const hasFiles = Array.isArray(exact.files) && exact.files.length > 0;
      const hasContracts =
        Array.isArray(exact.contracts) && exact.contracts.length > 0;
      if (!hasFiles && !hasContracts) {
        push(
          "error",
          "inspector/exact-layer",
          `节点 "${node.id}" 的 inspector.exactLayer 必须至少提供 files 或 contracts 之一。`
        );
      }
    }

    for (const dir of ["upstream", "downstream"]) {
      const arr = node[dir];
      if (arr === undefined) continue;
      if (!Array.isArray(arr)) {
        push("error", "graph/neighbors", `节点 "${node.id}" 的 ${dir} 必须是数组。`);
        continue;
      }
      for (const targetId of arr) {
        if (targetId === node.id) {
          push("error", "graph/self-loop", `节点 "${node.id}" 的 ${dir} 不应指向自身。`);
        } else if (!nodeIds.has(targetId)) {
          push(
            "error",
            "graph/dangling-neighbor",
            `节点 "${node.id}" 的 ${dir} 引用了不存在的节点 "${targetId}"。`
          );
        }
      }
    }
  });

  if (allNodes.length > 0) {
    if (unchangedCount === 0) {
      push(
        "error",
        "structure/missing-full-context",
        "全图缺少 unchanged 既有上下游基座节点；必须同时展现本次变更在完整系统架构中的真实上下文位置。"
      );
    }
    if (deltaCount === 0) {
      push(
        "error",
        "structure/missing-delta",
        "全图没有任何 added / modified / removed 变更节点，无法体现改后效果。"
      );
    } else if (addedCount === 0) {
      push(
        "warn",
        "structure/no-added-node",
        "当前未标记任何 status='added' 的新增节点；若本次变更包含新增模块、表或核心子系统，请标记为 added 以突出改后新增效果。"
      );
    }
  }

  const flows = Array.isArray(model.flows) ? model.flows : [];
  if (flows.length < 2) {
    push(
      "error",
      "flows/count",
      `至少需定义 2 条故事流聚光灯（flows）来演示改后运行链路，当前仅有 ${flows.length} 条。`
    );
  }
  flows.forEach((f, idx) => {
    const fName = f.label || f.id || `Flow#${idx + 1}`;
    if (!f.id || !f.label) {
      push("error", "flows/meta", `故事流 #${idx + 1} 必须包含非空 id 与 label。`);
    }
    const steps = Array.isArray(f.steps) ? f.steps : [];
    if (steps.length < 2 || steps.length > 8) {
      push(
        "error",
        "flows/steps-count",
        `故事流「${fName}」步骤数应在 2 ~ 8 步之间，当前为 ${steps.length} 步。`
      );
    }
    steps.forEach((s, sIdx) => {
      if (!nodeIds.has(s.nodeId)) {
        push(
          "error",
          "flows/dangling-step",
          `故事流「${fName}」第 ${sIdx + 1} 步引用了不存在的 nodeId "${s.nodeId}"。`
        );
      }
      if (!s.badge || !s.note) {
        push(
          "error",
          "flows/step-content",
          `故事流「${fName}」第 ${sIdx + 1} 步必须同时提供 badge（如 "① 入口"）与 note 说明。`
        );
      }
    });
  });

  return buildReport(filePath, findings);
}

function buildReport(filePath, findings) {
  const errorCount = findings.filter((f) => f.severity === "error").length;
  const warnCount = findings.filter((f) => f.severity === "warn").length;
  return { filePath, errorCount, warnCount, findings };
}

function main() {
  const opts = parseArgs(process.argv);
  if (opts.files.length === 0) {
    console.error("Error: 请指定 overview.html 或 model.json 文件路径。");
    process.exit(1);
  }

  const reports = opts.files.map((f) => lintSingleFile(f));
  const totalErrors = reports.reduce((acc, r) => acc + r.errorCount, 0);
  const totalWarns = reports.reduce((acc, r) => acc + r.warnCount, 0);

  if (opts.format === "json") {
    process.stdout.write(
      `${JSON.stringify(
        { errorCount: totalErrors, warnCount: totalWarns, reports },
        null,
        2
      )}\n`
    );
  } else {
    for (const r of reports) {
      if (r.findings.length === 0) {
        console.log(`✓ ${r.filePath} — 0 findings`);
      } else {
        console.log(
          `${r.errorCount > 0 ? "✗" : "!"} ${r.filePath} — ${r.errorCount} error(s), ${r.warnCount} warn(s)`
        );
        for (const f of r.findings) {
          console.log(`  [${f.severity}] ${f.ruleId} — ${f.message}`);
          if (f.hint) console.log(`    hint: ${f.hint}`);
        }
      }
    }
  }

  process.exit(totalErrors > 0 ? 1 : 0);
}

main();
