# 2026-07-09 文档综合巡检 — Findings

## 发现 1：`docs/local-cache-demo-runbook.md` 指向已删除的 `tools/seed_amos_cache.py`

**背景**：`docs/local-cache-demo-runbook.md` 第 97 行与第 103 行各引用了一次 `tools/seed_amos_cache.py`：

- L97：`手工 tools/seed_amos_cache.py 写入了 job_summary.json 后缓存才被识别`
- L103：`tools/seed_amos_cache.py 是新建脚本`

**事实**：`tools/seed_amos_cache.py` 已被 2026-06-01 起的 `tools/seed_demo_cache.py` 替换（升级到支持 AMOS + FLARE 双数据集缓存预热），当前 `tools/` 目录实际只有 `perf_no_cache_persistent.py` / `rewrite_flare22_historical_summary.py` / `seed_demo_cache.py` / `segmentation_metrics_summary.py` / `start_local_demo.py` 五个脚本，`seed_amos_cache.py` 不存在。

**修复**：两处 `tools/seed_amos_cache.py` 改为 `tools/seed_demo_cache.py`；第 103 行加一句"替换了仅 AMOS 版的 `tools/seed_amos_cache.py`"以保留升级历史。

**lesson**：脚本/工具类引用如果经历过升级但**未删除旧文件**（仅替换为新文件），新文件应在文档中替代旧文件，否则评审按文档复现时会找不到入口。`tests/acceptanceDocs.test.ts` 加 source-grep 守护：`docs/local-cache-demo-runbook.md` 必须包含 `seed_demo_cache.py`、不应包含 `seed_amos_cache.py`。

## 发现 2：`SEGMENTATION_RECENT_ROUNDS.md` 第 313 行与 2026-06-05 决策矛盾

**背景**：第 313 行「第 7 轮 — 本地缓存演示 7 步验证」结论段写着「AMOS 预热预测的 review 状态（stomach 0.556）属于 5 月 23 日历史推理结果，本次未重训，**复跑 AMOS 真实推理会得到更新更准的预测**」。

**事实**：这一描述与 2026-06-05 的 AMOS 0117 演示口径决策直接矛盾。该决策（在 `docs/local-cache-demo-runbook.md` 与 `.planning/next-round-candidates/findings.md` 第 35-39 行 / CLAUDE.md 第 32 行 / AGENTS.md 第 14 行有完整记录）明确：
- `stomach 0.556` 是 AMOS 0117 真实数据本身的硬骨头（胃边界模糊、形态多变，是医学影像公认难任务）
- 2026-05-23 那一轮本来就是 quality profile（`profile=quality` / `tile_step_size=0.5` / `disable_tta=false`），不是 fast / 早期权重
- 复跑同样的 quality 配置大概率得到几乎一样的结果
- 正式 AMOS 报告基线仍是 `b3c528cc9e20`（mean_dice 0.924780）

**修复**：第 313 行改为「决策（2026-06-05）：接受现状，不复跑 AMOS 0117；正式 AMOS 报告基线仍是 `b3c528cc9e20`（mean_dice 0.924780）。cache demo Phase A 命中 2026-05-23 quality profile 历史 review 预测 `009d4efdc5f6`（mean_dice 0.891、stomach 0.556）不替代正式质量基线；如需 quality 模式 AMOS 验证应直接调用 `b3c528cc9e20` 的现有 cache」。

**lesson**：6-05 决策本意是"接受现状、不复跑"，但 cache demo 章节（第 7 轮）写于 2026-06-01 — 决策之前，措辞漂移没人抓。这种"同一仓库内不同章节的决策时序错位"是文档综合巡检的价值。`tests/acceptanceDocs.test.ts` 加 source-grep 守护 `stomach 0.556` 和 `b3c528cc9e20` 字符串必须共存于 `SEGMENTATION_RECENT_ROUNDS.md`。

## 发现 3：`.planning/next-round-candidates/` 3 处"4 端点"漂移未收口

**背景**：`findings.md` 第 43 行 + `progress.md` 第 7 行 / 第 43 行 仍写「Smoke test 2026-06-06 验证 4 端点全过」。

**事实**：6-13 doc consistency pass 把"4 端点"措辞统一为"启动后采样 `/api/samples`（最多 15s）校验 4 例参考病例（AMOS 0117 / FLARE22 Tr 0009 / WORD / AbdomenCT-1K）已就绪"；但 commit `7c46460 docs(planning): record 6-27 decision to defer 4 next-round candidates`（2026-06-27）创建 / 更新 `.planning/next-round-candidates/` 时复用了旧措辞。

**修复**：3 处"Smoke test 4 端点全过"改为同一口径。

**lesson**：2026-06-06 demo-day-wrapup 的 planning 历史快照按 6-13 findings.md 说明保留不动（"那是事实快照"）；但 6-13 之后创建 / 更新的 planning（next-round-candidates）应使用修正后口径。planning 主题的时序需要与 9 份核心 md 措辞同步。

## 发现 4：`SEGMENTATION_RECENT_ROUNDS.md` Markdown 表格错误

**背景**：第 232 行表格分隔符写为 `||---|`（第二列起手 `|` 缺少第一列的 `|`），导致 markdown 渲染器可能把 `||---|` 之前的列识别错位。

**修复**：`||---|` → `|---|---|`。

## 发现 5：`SEGMENTATION_RECENT_ROUNDS.md` 顶部日期过期

**背景**：第 5 行「最近更新：2026-06-13」与仓库 HEAD `7c46460`（2026-06-27）相差 14 天。

**修复**：改为「最近更新：2026-06-27（仓库 HEAD `7c46460` 提交日期；上一轮实质内容同步为 2026-06-13 doc consistency pass）」，既保留 doc consistency pass 作为实质内容同步标记，又对齐 HEAD commit 日期。

## 发现 6：AGENTS.md / CLAUDE.md 顶部缺失截至日期标记

**背景**：AGENTS.md 顶部"截至 2026-06-13"是主体描述一部分（按 red line 第 1 条不可修改）；CLAUDE.md 顶部**完全没有**截至日期标记。6-13 doc consistency pass 之后的两轮文档变更（6-13 doc-consistency-pass / 6-27 next-round-candidates 提交）已过时。

**修复**（按 red line 第 1 条仅追加、不改主体）：
- AGENTS.md / CLAUDE.md 顶部插入 `> 顶部截至日期` 标记 + `> 最新同步：2026-07-09` 时间戳
- AGENTS.md / CLAUDE.md 底部追加 `2026-07-09 增量` 段，记录本轮 6 处漂移修正的最小描述

## 发现 7：6-06 demo-day-wrapup planning 历史快照保留"4 端点"

**背景**：`.planning/2026-06-06-demo-day-wrapup/{explanation.md, task_plan.md, progress.md}` 仍写"4 端点全过"等措辞。

**事实**：6-13 doc consistency pass 的 `findings.md` 第 11 行明确："本轮把所有'4 端点 smoke test'措辞统一改为... `tools/start_local_demo.py` 代码本身**不动**"。并进一步说明 `.planning/2026-06-06-demo-day-wrapup/` 历史快照"不修改 6-06 当天的 planning 历史记录（那是事实快照），只在 findings.md 里说明'6-13 发现'"。

**修复**：保留 6-06 demo-day-wrapup 中"4 端点"措辞不动（仅在 6-13 doc-consistency-pass/findings.md 已记录漂移发现）；本轮新增的 `.planning/2026-07-09-comprehensive-audit/` 不重复 6-13 的 lesson。

## 发现 8：9 份 md / docs 描述"6-13 已脱敏 LUO_Zheng"，但 `server/server_inference.py` 实际仍硬编码 6 路径默认值

**背景**：本轮第二次通读 + t2-backend-audit 验证后新发现。9 份核心 md（README.md / README.zh-CN.md / AGENTS.md / CLAUDE.md / ACCEPTANCE.md / REVIEW.md / CODE_MODULE_GUIDE.md / SEGMENTATION_EXPERIMENT_COMPARISON.md / SEGMENTATION_METRICS_SUMMARY.md）+ `docs/competition/BME_COMPETITION_GUIDE.md` / `.planning/2026-06-13-doc-consistency-pass/{findings,explanation,task_plan}.md` / `.planning/2026-07-09-comprehensive-audit/explanation.md` 都在描述"6-13 doc consistency pass（commit `9d2d147` / `cf382db`）已经把 `server/server_inference.py` 6 个 server 路径默认值从 `/mnt/data0/LUO_Zheng/...` 改为 `<需设置 SEGMENTATION_SERVER_* 环境变量>` 占位符，并把 `tests/backendState.test.py` 31 处 fixture 替换为 `user_eval`"。

**事实**（t2-backend-audit 实测验证，2026-07-09 board.md entry）：
- `server/server_inference.py:60-77` 实际仍硬编码 6 个路径默认值：
  - L60: `SEGMENTATION_SERVER_NNUNET_RAW` → `/mnt/data0/LUO_Zheng/nnUNet_raw`
  - L61: `SEGMENTATION_SERVER_NNUNET_RESULTS` → `/mnt/data0/LUO_Zheng/nnUNet_results`
  - L70: `SEGMENTATION_SERVER_EVALUATE_SCRIPT` → `/mnt/data0/LU0_Zheng/evaluate_full.py`
  - L71: `SEGMENTATION_SERVER_LABELS_DIR` → `/mnt/data0/LUO_Zheng/amos22/amos22/labelsVa`
  - L75: `SEGMENTATION_SERVER_NNUNET_PREPROCESSED` → `/mnt/data0/LU0_Zheng/nnUNet_preprocessed`
  - L77: `SEGMENTATION_SERVER_OUTPUT_ROOT` → `/mnt/data0/LUO_Zheng/result/gui_jobs`
- `tests/backendState.test.py:86-121` 测试名仍是 `test_server_inference_config_reads_luozheng_runtime_env`（未替换为 `user_eval`），断言 hardcoded path 仍命中。
- 这是与 6-06 `23e0c4d` 虚标模式一致的事实漂移：**commit 描述已落地但源码实际未改**。

**修复范围限制**（按 red line 第 1 条 + Track 3 文档巡检范围）：
- 本轮**不修源码**（`server/server_inference.py` 路径默认值改写属于业务代码变更，超出 Track 3 文档巡检范围）
- 本轮**不改 9 份核心 md / docs 中描述"6-13 已脱敏"的主体措辞**（red line 第 1 条只约束 AGENTS.md / CLAUDE.md 主体，对其他文档保守不触动；且这些描述作为 6-13 commit message 的历史引用，删除会破坏 git 历史完整性）
- 仅在 AGENTS.md / CLAUDE.md 2026-07-09 增量段（已合规的"仅追加"位置）追加一行事实标注："6-13 commit 描述的 LUO_Zheng 6 路径脱敏**实际未完成**，源码仍硬编码（t2-backend-audit 验证）；建议独立 round `codex/server-inference-path-redact` 专门处理，与 6 处默认值脱敏 + 31 处 fixture 同步替换 + `tests/backendState.test.py:86-121` 测试名替换一并落地"

**lesson**：与 6-06 `23e0c4d` 虚标模式一样 — "commit message 与文档描述脱敏完成 ≠ 源码实际改完"。本次新增的 source-grep 守护**故意不**断言"`server/server_inference.py` 不含 `LUO_Zheng`"，避免固化这个事实漂移；守护方向改为：当未来 round 真做了源码脱敏后，可以单独加这个断言来固化完成状态。

## 不在本轮修复的过期内容

- README.md 标题/小标题英文（如「项目亮点」「快速上手（≤ 30 秒）」「核心架构」「项目截图」「文档导航」等）：这是 GitHub 仓库首页展示版，按 2026-06-11 拆分定位保留英文（README.md / README.zh-CN.md 双轨制）。
- README.zh-CN.md 第 7 行「截至 2026-06-05」：描述 6-05 时点的项目状态快照，合理保留。
- REVIEW.md 主体（191KB）：未在本轮巡检范围；如需后续单独巡检可做 Track 6 主题。

## 测试结果

- `node tests/acceptanceDocs.test.ts` 全过（含本轮新增 source-grep 守护）
- `grep "4 端点"` 在 `docs/` 和 `.planning/next-round-candidates/` 修改后 0 命中（保留在 `.planning/2026-06-06-demo-day-wrapup/` 历史快照与 6-13 doc-consistency-pass 修正记录中）
- `git log` 中所有 commit hash（`7c46460` / `9d2d147` / `a6dde28` / `cf382db` / `23e0c4d` / `76bb1ff`）真实存在
- `tools/seed_demo_cache.py` 文件存在，`tools/seed_amos_cache.py` 不存在