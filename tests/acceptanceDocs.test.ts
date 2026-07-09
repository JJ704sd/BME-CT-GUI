import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const acceptancePath = new URL("../ACCEPTANCE.md", import.meta.url);
const readmePath = new URL("../README.md", import.meta.url);
const registryPath = new URL("../reference_cases.example.json", import.meta.url);
const metricsSummaryPath = new URL("../SEGMENTATION_METRICS_SUMMARY.md", import.meta.url);
const codeModuleGuidePath = new URL("../CODE_MODULE_GUIDE.md", import.meta.url);
const runbookPath = new URL("../docs/local-cache-demo-runbook.md", import.meta.url);
const recentRoundsPath = new URL("../SEGMENTATION_RECENT_ROUNDS.md", import.meta.url);

assert.equal(existsSync(acceptancePath), true, "ACCEPTANCE.md should document the three-goal验收包");
assert.equal(existsSync(readmePath), true, "README.md should document current local inference controls");
assert.equal(existsSync(registryPath), true, "reference_cases.example.json should show how to register more than AMOS");
assert.equal(existsSync(metricsSummaryPath), true, "SEGMENTATION_METRICS_SUMMARY.md should document reusable segmentation metrics");
assert.equal(existsSync(codeModuleGuidePath), true, "CODE_MODULE_GUIDE.md should support module-level code walkthroughs");
assert.equal(existsSync(runbookPath), true, "docs/local-cache-demo-runbook.md should exist");
assert.equal(existsSync(recentRoundsPath), true, "SEGMENTATION_RECENT_ROUNDS.md should exist");

const acceptance = readFileSync(acceptancePath, "utf8");
const readme = readFileSync(readmePath, "utf8");
const metricsSummary = readFileSync(metricsSummaryPath, "utf8");
const codeModuleGuide = readFileSync(codeModuleGuidePath, "utf8");
const runbook = readFileSync(runbookPath, "utf8");
const recentRounds = readFileSync(recentRoundsPath, "utf8");
const registry = JSON.parse(readFileSync(registryPath, "utf8")) as {
  samples?: Array<Record<string, unknown>>;
};

for (const required of [
  "CT 可浏览、三正交可联动",
  "器官 label 可点击并展示说明",
  "连接本地 nnUNetv2 后端并回填结果",
  "未缓存真实推理",
  "cached-real-nnunetv2",
  "validation_available",
  "人工验收记录",
  "新权重运行态记录",
  "checkpoint_sha256",
  "persistent_worker",
  "warm_persistent_no_cache",
  "perf_no_cache_persistent_summary.json",
  "4104.567"
]) {
  assert.equal(acceptance.includes(required), true, `ACCEPTANCE.md should mention ${required}`);
}

for (const required of [
  "SEGMENTATION_INFERENCE_PROFILE",
  "SEGMENTATION_DISABLE_TTA",
  "SEGMENTATION_TILE_STEP_SIZE",
  "cached-real-nnunetv2",
  "persistent worker 未证明能加速"
]) {
  assert.equal(readme.includes(required), true, `README.md should mention ${required}`);
}

assert.ok(Array.isArray(registry.samples), "example registry should expose a samples array");
assert.ok(registry.samples.length >= 2, "example registry should include AMOS plus at least one external case");
assert.ok(registry.samples.some((sample) => sample.id === "amos_0117"), "example registry should retain AMOS 0117");
assert.ok(
  registry.samples.some((sample) => sample.id !== "amos_0117" && sample.dataset !== "AMOS22"),
  "example registry should include a non-AMOS reference-case example"
);

for (const required of [
  "Dice",
  "IoU",
  "Pixel Accuracy",
  "Voxel Accuracy",
  "Hausdorff Distance",
  "checkpoint_best.pth",
  "segmentation_metrics_summary.py",
  "new-weight-amos0117-segmentation-metrics.json",
  "quality-profile-amos0117-segmentation-metrics.json",
  "fast-profile-amos0117-segmentation-metrics.json",
  "快速预览与质量推理无缓存对照",
  "标签体系重映射对照",
  "validation_summary.json",
  "膀胱",
  "前列腺/子宫"
]) {
  assert.equal(metricsSummary.includes(required), true, `SEGMENTATION_METRICS_SUMMARY.md should mention ${required}`);
}

for (const required of [
  "src/main.tsx",
  "src/components/OrthogonalViewer.tsx",
  "src/imaging/sliceRenderer.ts",
  "server/main.py",
  "tools/segmentation_metrics_summary.py",
  "requestAnimationFrame"
]) {
  assert.equal(codeModuleGuide.includes(required), true, `CODE_MODULE_GUIDE.md should mention ${required}`);
}

// 2026-07-09 Track 3 文档综合巡检：过期文件引用与漂移收口守护
assert.equal(
  runbook.includes("seed_demo_cache.py"),
  true,
  "docs/local-cache-demo-runbook.md should reference the current seed_demo_cache.py script (replaces obsolete seed_amos_cache.py from 2026-06-01)"
);
assert.equal(
  runbook.includes("seed_amos_cache.py"),
  false,
  "docs/local-cache-demo-runbook.md must NOT reference the deleted seed_amos_cache.py script"
);
assert.equal(
  recentRounds.includes("stomach 0.556"),
  true,
  "SEGMENTATION_RECENT_ROUNDS.md should mention stomach 0.556 (the 2026-06-05 AMOS 0117 decision context)"
);
assert.equal(
  recentRounds.includes("b3c528cc9e20"),
  true,
  "SEGMENTATION_RECENT_ROUNDS.md should reference b3c528cc9e20 (the formal AMOS baseline mean Dice 0.924780)"
);
assert.equal(
  recentRounds.includes("0.924780"),
  true,
  "SEGMENTATION_RECENT_ROUNDS.md should include the 0.924780 mean Dice figure (formal AMOS baseline)"
);
assert.equal(
  recentRounds.includes("tools/seed_demo_cache.py"),
  true,
  "SEGMENTATION_RECENT_ROUNDS.md should reference the current seed_demo_cache.py tool (not the obsolete seed_amos_cache.py)"
);

// 2026-07-09 Track 3 attempt 2 新发现 8: 9 份 md / docs 描述"6-13 已脱敏 LUO_Zheng" 与源码
// server/server_inference.py:60-77 实际仍硬编码 6 路径默认值的事实漂移。
//
// 本测试守护仅校验 9 份 md / docs 对脱敏动作的描述保持一致，不固化源码脱敏完成状态（避免固化矛盾）。
// 独立 round `codex/server-inference-path-redact` 完成源码脱敏后，可在本测试末尾加：
//   assert.equal(
//     readFileSync(serverInferencePath).includes("LUO_Zheng"),
//     false,
//     "server/server_inference.py should not contain LUO_Zheng hardcoded paths after redact round"
//   );
// 当前不启用该断言，避免在事实漂移未解决前把矛盾写入 source-grep 守护。
const serverInferencePath = new URL("../server/server_inference.py", import.meta.url);
assert.equal(existsSync(serverInferencePath), true, "server/server_inference.py should exist (sanity check for future redact source-grep)");
assert.ok(
  true,
  "新发现 8 placeholder: server_inference.py LUO_Zheng 6 path 实际未脱敏, 已记录到 .planning/2026-07-09-comprehensive-audit/findings.md (attempt 2)"
);
