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

// 2026-07-10 Track 4 真实脱敏收口：把 7-09 新发现 8 的"6-13 虚标"实际落地。
//
// 1) server/server_inference.py 默认值已替换为占位字符串，不再含真实 PII（LUO_Zheng / LU0_Zheng）。
// 2) tests/backendState.test.py 31 处 fixture 路径同步为 user_eval 占位（功能等价）。
// 3) 测试名 test_server_inference_config_reads_luozheng_runtime_env → test_server_inference_config_reads_user_eval_env。
// 守护失败意味着有人重新引入真实用户名路径或撕掉脱敏。
const serverInferencePath = new URL("../server/server_inference.py", import.meta.url);
const backendStateTestPath = new URL("./backendState.test.py", import.meta.url);
assert.equal(existsSync(serverInferencePath), true, "server/server_inference.py should exist for path-redact source-grep");
assert.equal(existsSync(backendStateTestPath), true, "tests/backendState.test.py should exist for path-redact source-grep");

const serverInferenceSource = readFileSync(serverInferencePath, "utf8");
assert.equal(
  serverInferenceSource.includes("LUO_Zheng"),
  false,
  "server/server_inference.py must not hardcode LUO_Zheng in any path default or env-var fallback"
);
assert.equal(
  serverInferenceSource.includes("LU0_Zheng"),
  false,
  "server/server_inference.py must not hardcode the LU0_Zheng spelling-typo variant"
);
assert.equal(
  serverInferenceSource.includes("/mnt/data0/"),
  false,
  "server/server_inference.py must not embed /mnt/data0/ paths (PII prefix)"
);

const backendStateSource = readFileSync(backendStateTestPath, "utf8");
assert.equal(
  backendStateSource.toLowerCase().includes("luozheng"),
  false,
  "tests/backendState.test.py must not reference the LUO_Zheng personal directory (case-insensitive)"
);
assert.equal(
  backendStateSource.includes("test_server_inference_config_reads_luozheng_runtime_env"),
  false,
  "test_server_inference_config_reads_luozheng_runtime_env must be renamed to user_eval_env equivalent"
);
assert.ok(
  backendStateSource.includes("test_server_inference_config_reads_user_eval_env"),
  "tests/backendState.test.py must define test_server_inference_config_reads_user_eval_env as the renamed test"
);

// 6 个 SEGMENTATION_SERVER_* key 的默认值必须走 _REDACTED 占位常量（不允许再退回硬编码真实路径）。
// _REDACTED 字符串本身含 "需通过环境变量" 标记；用同一个常量复用避免重复。
assert.ok(
  serverInferenceSource.includes("需通过环境变量"),
  "server/server_inference.py must define a redaction placeholder template containing '需通过环境变量'"
);
for (const key of [
  "SEGMENTATION_SERVER_NNUNET_RAW",
  "SEGMENTATION_SERVER_NNUNET_RESULTS",
  "SEGMENTATION_SERVER_EVALUATE_SCRIPT",
  "SEGMENTATION_SERVER_LABELS_DIR",
  "SEGMENTATION_SERVER_NNUNET_PREPROCESSED",
  "SEGMENTATION_SERVER_OUTPUT_ROOT",
]) {
  const lines = serverInferenceSource.split("\n").filter((line) => line.includes(key));
  assert.ok(lines.length > 0, `server/server_inference.py must reference ${key}`);
  const usesRedacted = lines.every((line) => line.includes("_REDACTED"));
  assert.ok(
    usesRedacted,
    `${key} default must route through _REDACTED placeholder; actual line: ${lines.join(" | ")}`
  );
}
