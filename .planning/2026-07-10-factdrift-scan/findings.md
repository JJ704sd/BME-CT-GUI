# 2026-07-10 综合 fact-drift 扫描 — Findings

## 元信息

- **扫描范围**：`origin/main` HEAD `3d8c2bde20efc96bc3e759e31629992270c8b779` 往前 100 commit
- **扫描时间**：2026-07-10 13:00-13:25（Asia/Shanghai）
- **关键候选 commit**：`1662dc5` / `b96767d` / `c98e703` / `23e0c4d` / `76bb1ff` / `9d2d147` / `cf382db` / `7c46460` / `a6dde28` / 7-09 系列
- **扫描者**：plan `plan_48dccddd` 的 t2 verifier worker（`role: verify-as-task`，session `mvs_aa34a83b41734a0faa341126a3693fe8`）
- **owner 接管**：worker 因误读 `verify-as-task` 角色，把 deliverable 写到 plan output dir，owner 按 mavis-team skill 的"merge + cleanup"责任接管 commit 进仓库 worktree
- **排除**：path-redact（已由 t1 worker 处理）；7-09 audit findings 1-7 不重复，除非发现新维度
- **相关上下文**：7-09 audit findings 8 已 point 出 path-redact 这一首要未解决问题；本轮 extension 是扫描剩余项

## drift 类型分类

- **未做**：commit message 声称做了 X，源码实际不存在
- **部分做**：做了但不到 commit/docs 所称的范围
- **做了但描述错位**：实际改了别的 / 字段名 / 字段集合 / 测试名均与 claim 不一致
- **历史虚标当前已修**：commit 时点未做，但当前 `origin/main` 已有实现

## 发现 1：[c98e703] `tools/segmentation_metrics_summary.py` 没有实现 commit/docs 声称的 `surface_distances()` 共享口径与 HD95/ASD 完整字段

- **commit hash**: `c98e7036823b11c819b0c4501fbd0e5e54271dd8`
- **subject**: `feat: validation metrics extension + surface_distances 2 EDT`
- **声称改动**：commit message 写明：`tools/segmentation_metrics_summary.py`「复用 `surface_distances()` 合并函数，保证离线/在线口径完全一致」；`CLAUDE.md`、`CODE_MODULE_GUIDE.md`、`SEGMENTATION_METRICS_SUMMARY.md` 继续声称离线脚本复用 `server/main.py` 的 `surface_distances()`，并支持 Dice / IoU / Pixel Accuracy / HD / HD95 / ASD 6 类指标。
- **实际状态**：`tools/segmentation_metrics_summary.py` 当前未定义 `surface_distances()`，也未输出 `mean_hd` / `mean_hd95` / `mean_asd` 等在线 validation 字段；只有独立的 `hausdorff_distance()`，输出 `mean_hausdorff_distance` / `max_hausdorff_distance`。
- **drift 类型**：部分做（在线 backend/frontend 做了，离线工具未做到 commit/docs 所称的一致口径）
- **优先级**：**高**
- **证据**：
  - `git grep "def surface_distances" c98e703 -- tools/segmentation_metrics_summary.py` → 无命中
  - `git grep "def surface_distances" origin/main -- tools/segmentation_metrics_summary.py server/main.py` → 仅 `origin/main:server/main.py:422:def surface_distances(`
  - 实跑：离线 `compute_segmentation_metrics(...)` 输出 distance 相关 aggregate keys 为 `['hausdorff_definition', 'hausdorff_unit', 'max_hausdorff_distance', 'mean_hausdorff_distance']`；逐标签 keys 为 `hausdorff_distance`，无 `asd` / `hd95` / `hd`
  - `CLAUDE.md` 不变量条款明确：`tools/segmentation_metrics_summary.py` 的离线口径与 `server/main.py` 在线 validation 共用同一份 `surface_distances()` 实现
- **建议**：补 `tools/segmentation_metrics_summary.py` 的 `surface_distances()` / HD95 / ASD / 在线字段名兼容；或修正文档，明确离线脚本只是旧 Hausdorff-only 汇总，不是完整 6 类口径。**更推荐补脚本**并加 `tests/segmentationMetrics.test.py` 字段守护。
- **跟 CLAUDE.md 不变量的矛盾**：CLAUDE.md 写"共用 surface_distances 实现"是错的；要么 offline tool 跟齐，要么 CLAUDE.md 撤销这一句。

## 发现 2：[34783bd / bfd6a23] 多处文档声称 `label_taxonomy` 纳入 cache key，但当前不变量和源码均明确不纳入

- **commit hash**: `34783bd...`、`bfd6a23...` 后续文档沿用；当前 `origin/main` 仍可见
- **subject**: `docs: update 9 documentation files and add next-round planning` / `docs: sync 9 core docs and label-taxonomy planning with dataset_hint`
- **声称改动**：`CODE_MODULE_GUIDE.md:72/195/257`、`REVIEW.md:2594`、`.planning/label-taxonomy-server-validation/*`、`deployment-packages/server-runtime-quickstart-20260531.md:106` 等写「`label_taxonomy` 参数已纳入缓存 key」。
- **实际状态**：当前 `server/main.py:1964-1977 build_prediction_cache_key()` payload 只有 7 字段：`input_sha256`、`checkpoint_sha256`、`checkpoint_dataset_name`、`checkpoint_configuration`、`labels_source`、`runtime_target`、`inference_options`。`label_taxonomy` / `dataset_hint` 不在 cache key 中；`CLAUDE.md` 也明确这是当前不变量。
- **drift 类型**：**做了但描述错位**（文档旧语义与当前设计相反）
- **优先级**：**高**
- **证据**：
  - `server/main.py:1967-1975` payload 没有 `label_taxonomy`
  - 实跑：同一 `model_state` 仅改变 `label_taxonomy` from `AMOS22` to `FLARE22`，`build_prediction_cache_key('input', ...)` 两次 SHA256 完全相同
  - `grep` 命中：`CODE_MODULE_GUIDE.md:72`、`:195`、`:257`、`REVIEW.md:2594` 把 7 字段错误写成「输入 SHA-256、模型 dataset、profile、label_taxonomy、runtime_target、postprocess、device」
- **建议**：按 `CLAUDE.md` 当前不变量修文档：`label_taxonomy` / `dataset_hint` 只影响 validation 标签解释，不影响 NIfTI 预测缓存；同一 CT 切 taxonomy 应命中同 cache slot 并重算 validation。**不要改源码**把 taxonomy 塞进 cache key，除非先推翻当前缓存不变量。

## 发现 3：[23e0c4d] `/api/health.model_state` 字段与测试名是虚标；实际字段是 `model_status`，且无 `checkpoint_sha256`

- **commit hash**: `23e0c4dbbc5a5b19a9ae39511a6b348835922d62`
- **subject**: `feat: demo-day wrapup — B1-B4 fixes + start_local_demo + server gating 6 paths`
- **声称改动**：commit/docs 多处写 B3「`/api/health.model_state` 4 字段外露」，字段含 `status` / `checkpoint_sha256` / `mode` / `missing`，并由 `tests/backendState.test.py::test_health_exposes_model_state_for_gui_status_bar` 守护。
- **实际状态**：`/api/health` 返回 key 是 `model_status`，不是 `model_state`；其中只有 `status` / `mode` / `missing`，没有 `checkpoint_sha256`；测试文件没有声称的 test 名，实际相关测试是 `test_health_and_models_expose_server_runtime_config()`。
- **drift 类型**：部分做（模型状态确实外露，但字段名、字段集合、测试名均与 claim 不一致）
- **优先级**：**中**
- **证据**：
  - `git show 23e0c4d:server/main.py | Select-String '"model_status": model_state'` 命中 health response
  - `NO literal key model_state in 23e0c4d:server/main.py`
  - `NO claimed test name "test_health_exposes_model_state_for_gui_status_bar" in 23e0c4d:tests/backendState.test.py`
  - 当前实跑 `server.main.health()`：keys 为 `['has_checkpoint', 'has_debug_label', 'has_debug_original', 'mode', 'model_config_detected', 'model_status', 'nnunet_results', 'status']`；`'model_state' in h` 为 `False`，`'model_status' in h` 为 `True`；`model_status` 中匹配 claimed 4 字段只返回 `['missing', 'mode', 'status']`
  - 当前 `tests/backendState.test.py:295-327` 断言 `health["model_status"]`
- **建议**：二选一：
  - **A（修文档风险低）**：把文档改为 `/api/health.model_status`，去掉 `checkpoint_sha256` 和错误 test 名
  - **B（修改源码）**：在 API 增加兼容 alias `model_state` + `checkpoint_sha256` 并补真实测试
  - 考虑前端当前使用 `model_status`（grep `src/main.tsx` 确认），A 风险更低。

## 发现 4：[9d2d147 / cf382db / a6dde28] 6-13 / 6-27 文档声称 5 个本地 nnUNet env override 已落地，但源码直到 7-09 `0d7c578` 才补上

- **commit hash**: `9d2d147680dcb57df4045316d1ad8d078465dd74`、`cf382db3d1c21acc28ed3180ce4673e350b9eda5`、`a6dde283500fa001f61b51abb0c3fc1ec73c311f`
- **subject**: 6-13 doc consistency pass / 6-27 doc consistency pass / AGENTS sync 6-13 增量
- **声称改动**：`.planning/2026-06-13-doc-consistency-pass/findings.md:23` 和 6-27 同步到 9 份 md 的段落声称已添加 `SEGMENTATION_NNUNET_RAW` / `_PREPROCESSED` / `_RESULTS` / `_PYTHON` / `_FILES` env var override。
- **实际状态**：在 `cf382db` 时点，`server/main.py` 仍是 `NNUNET_FILES = ROOT / "nnunetv2_files"`、`NNUNET_RESULTS = PROJECT_ROOT / "nnUNet_results"`、`NNUNET_PYTHON_COMMAND = PROJECT_ROOT / "nnunet_env" / ...` 等硬编码；无 `_resolve_nnunet_path`。当前 `origin/main` 已由 7-09 `0d7c578` 补上 `_resolve_nnunet_path()`，因此这是历史 fact-drift，当前代码已修。
- **drift 类型**：**历史虚标当前已修**
- **优先级**：**中**（历史，当前已修）
- **证据**：
  - `git grep "SEGMENTATION_NNUNET" 9d2d147 -- ...` 只在 docs / planning / RUN_ON_OTHER_PC 出现，`server/main.py` 无实现
  - `git show cf382db:server/main.py | Select-String ...` 显示硬编码常量
  - 当前 `server/main.py:43-65` / `:99-102` 有 `_resolve_nnunet_path()` 和 5 个 env override
- **建议**：在新 audit 报告中记录为「历史虚标已由 `0d7c578` 修复」即可；**无需再改源码**。与 path-redact 处理对称：在 `AGENTS.md` / `CLAUDE.md` 2026-07-10 增量段（建议新增）追加一行事实标注。

## 发现 5：[76390cc 后仍残留] "4 端点 / 4 个端点" 漂移变体仍存在于当前非历史文档

- **commit hash**: 主要相关 `23e0c4d`、`9d2d147`、`76390cc`、`7c46460`
- **subject**: start_local_demo / 6-13 doc consistency / 7-09 fix 4 端点漂移
- **声称改动**：7-09 `76390cc` 和 `.planning/2026-07-09-comprehensive-audit` 声称已把 `.planning/next-round-candidates/` 3 处「4 端点」改为 1 端点 `/api/samples` 口径。
- **实际状态**：`grep "4 端点"` 的确收口了那 3 处，但「4 个端点」变体仍在当前非历史文档里：`CODE_MODULE_GUIDE.md:78`、`.planning/next-round-candidates/explanation.md:25`、`.planning/next-round-candidates/findings.md:96`、`.planning/next-round-candidates/task_plan.md:58`、`.planning/label-taxonomy-server-validation/task_plan.md:53`。`tools/start_local_demo.py:80-91` / `156-175` 实际只轮询 `/api/samples`。
- **drift 类型**：部分做（只 grep 到「4 端点」，漏了「4 个端点」和 `/api/health` / `/api/models` 枚举变体）
- **优先级**：**中**
- **证据**：
  - `grep "4 个端点|/api/health.*?/api/samples.*?/api/models|前端 HTTP 200"` 命中当前 `CODE_MODULE_GUIDE.md:78` 和 `.planning/next-round-candidates/*` 多处
  - `tools/start_local_demo.py:80-91` 只构造 `url = http://127.0.0.1:{backend_port}/api/samples` 并返回 `data["samples"]`
  - `tools/start_local_demo.py:156-175` 成功后只打印 `Verify with: curl .../api/samples`
- **建议**：
  1. 保留 `.planning/2026-06-06-demo-day-wrapup/` 和 `.planning/2026-06-13-doc-consistency-pass/` 的历史快照/修正记录（不改）
  2. **修当前讲解材料与 next-round-candidates 非历史条目**，把「轮询 4 个端点」改为「启动后采样 `/api/samples` 校验 4 例参考病例」
  3. 把 `tests/acceptanceDocs.test.ts` 的 source-grep 扩展为 `4\s*个?\s*端点|/api/health.*?/api/samples.*?/api/models|前端 HTTP 200`

## 发现 6：[645854e 后仍残留] `.remap-banner` 已从源码清理，但多份当前文档仍声称它是活跃 UI / source-grep 守护对象

- **commit hash**: `645854ea3f50a0d96156043a7f3e867d22d0ef71` 及后续 docs sync
- **subject**: `refactor(exportReport): remove dead remap-banner CSS + add 6-04 source-grep guards`
- **声称改动**：`645854e` 声称删除 `.remap-banner` CSS，并更新 CLAUDE 不变量为「不要复活」。
- **实际状态**：源码 / tests 与 CLAUDE 已对齐：`src/report/exportReport.ts` 无 `.remap-banner`；`tests/imagingLogic.test.ts:593-609` 明确注释 remap-banner 已移除，并只守护 `legend` / `historical-banner` / `spacing-bar` / `severity-*` / `organ-list-details`。但 `AGENTS.md:19`、`ACCEPTANCE.md:25/27`、`CODE_MODULE_GUIDE.md:24/26`、`README.zh-CN.md:41/43`、`REVIEW.md:59/61`、`SEGMENTATION_EXPERIMENT_COMPARISON.md:36`、`SEGMENTATION_RECENT_ROUNDS.md:146/161` 仍描述 `.remap-banner` 是 remap_applied 顶部警告条或 source-grep 守护对象。
- **drift 类型**：部分做（源码清理与 CLAUDE 已做，但其他 current docs 未同步）
- **优先级**：**中**
- **证据**：
  - `git grep "remap-banner" origin/main -- src/report/exportReport.ts tests/imagingLogic.test.ts` 仅命中 `tests/imagingLogic.test.ts:594` 注释
  - 同一 grep 对 docs 命中多份当前文档仍称 `.remap-banner.remap-on/off` 或「新增 source-grep 断言保护 4 个新 class（`.legend` / `.remap-banner` / ...）」
- **建议**：
  1. 统一改为 `.tag.tag-progress` + 摘要 inline copy（与 `CLAUDE.md` 6-07 清理决策一致）
  2. `tests/acceptanceDocs.test.ts` source-grep 守护列表改为当前 7 个 6-04 visual classes（去掉 `.remap-banner`）
  3. 若保留历史描述，应明确「6-04 曾有，6-07 已移除」
  4. 注：本工作与 `CLAUDE.md` 关键不变量条款（"不要复活 `.remap-banner`"）一致

## 已知但不计为本轮新发现

### A. [23e0c4d] B1 / B2 / B4 虚标已由 [76bb1ff] 补完

- **状态**：确认历史 fact-drift 存在，但当前已在 `76bb1ff` 实现并在核心文档承认，不作为新的未解决项
- **证据**：`23e0c4d:src/main.tsx` SSE onmessage 先 `setProgress(parsed.progress)`，没有 `createInferenceEventSource`、`onretry`、`retryCount`、`inferenceStatusRef`；`76bb1ff` 后 `src/inference/createInferenceEventSource.ts` 存在，`src/main.tsx` 有 `inferenceStatusRef.current.status === "cancelled"` 和 `parsed.heartbeat && parsed.progress === 0`；`tests/imagingLogic.test.ts` 有 11 条 source-grep 守护

### B. path-redact / LUO_Zheng 6 server path

- **状态**：按任务要求排除；已在 7-09 audit finding 8 记录，另由 t1 worker 处理

## 扫描方法论

- `git log --oneline origin/main -100` 列最近 100 commit
- `git show -s --format=... <hash>` 抽高风险 commit message
- `git log --numstat origin/main -100` 找单 commit 多文件 / 混合 docs+source 改动
- `git grep -n <pattern> <commit> -- <paths>` 对 commit 后状态做 source / docs / test 可见性检查
- `git show <hash>:<file> | Select-String ...` 对关键 claim 做历史状态核验
- 对 cache key / health / offline metrics 额外跑只读 Python 片段，用真实函数输出验证字段行为
- 未运行 build / test：本任务为只读 fact-drift 扫描，没有改项目代码

## 下一步建议（owner decision）

| 发现 # | 优先级 | 是否本轮动 | 触发条件 |
|---|---|---|---|
| 1. offline metrics surface_distances | 高 | 否，下一轮 | 用户报告"评测数字跟 online 不一致" |
| 2. label_taxonomy cache_key 文档 | 高 | 否，**建议独立 round** `codex/cache-key-doc-drift-fix` 收口 5+ 处文档 | 任何重构 cache key 7 字段时 |
| 3. health.model_status 字段虚标 | 中 | 否，下一轮 | 用户报告前端 status bar 字段对不上 |
| 4. 5 nnUNet env override 历史虚标 | 中 | 否（已修）| 建议本轮在 AGENTS.md / CLAUDE.md 2026-07-10 增量段追加事实标注 |
| 5. 4 端点措辞残留 | 中 | **本轮可小修** | 仅 doc / planning / test source-grep 扩展 |
| 6. remap-banner 文档残留 | 中 | **本轮可小修** | 仅 doc / planning / test source-grep 改 7 visual classes |

owner 在本轮已接管 t2 verifier 的 verdict 落库（commit + push）。以上 6 条的具体修复是下一轮 `codex/factdrift-round2` 范围（用户触发后启动）。
