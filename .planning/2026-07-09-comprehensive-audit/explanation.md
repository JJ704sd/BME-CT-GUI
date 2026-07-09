# 2026-07-09 文档综合巡检与漂移收口 — Explanation

## 背景

BME 2026「呼吸-消化系统疾病」赛道提交包（`segmentation-submission-20260613/`）已在 2026-06-13 完成 doc consistency pass（commit `9d2d147`），把 9 份核心 md 中"4 端点 smoke test"漂移收口为"启动后采样 `/api/samples`（最多 15s）校验 4 例参考病例（AMOS 0117 / FLARE22 Tr 0009 / WORD / AbdomenCT-1K）已就绪"，并加了 5 个本地 nnUNet env var override（`SEGMENTATION_NNUNET_RAW` / `_PREPROCESSED` / `_RESULTS` / `_PYTHON` / `_FILES`）、6 个 server 路径默认值脱敏（`/mnt/data0/LUO_Zheng/...` → `<需设置 SEGMENTATION_SERVER_* 环境变量>`）、新增 `RUN_ON_OTHER_PC.md` 评审手册、规划主题 `.planning/2026-06-13-doc-consistency-pass/`。

之后 2026-06-27 的 commit `7c46460 docs(planning): record 6-27 decision to defer 4 next-round candidates` 把 4 个高优先级后续任务（高分辨率 CT 推理优化 / 5-fold 提分 / 服务器 AMOS/FLARE 显式 taxonomy 复跑 / 跨数据集 cache 链路产品化）记入 `.planning/next-round-candidates/`，明确这些任务暂时不启动。

本轮（2026-07-09 Track 3 综合巡检）是从 6-13 doc consistency pass 之后第一次对仓库**整体文档状态**做的查漏补缺，**不引入新功能**，只做：
- 过期文件引用修正（指向已删除的 `tools/seed_amos_cache.py`）
- 漂移措辞收口（`SEGMENTATION_RECENT_ROUNDS.md` 与 6-05 决策矛盾的旧结论；`.planning/next-round-candidates/` 中 3 处"4 端点"漂移）
- Markdown 表格错误修复（`SEGMENTATION_RECENT_ROUNDS.md` 第 232 行 `||---|`）
- 过期日期更新（`SEGMENTATION_RECENT_ROUNDS.md` 顶部"最近更新：2026-06-13"）
- AGENTS.md / CLAUDE.md 顶部"截至 YYYY-MM-DD"标记 + 底部 "2026-07-09 增量"段（按 red line 第 1 条"只追加增量段，不改主体"）
- `tests/acceptanceDocs.test.ts` 新增 source-grep 守护

## 范围与不在范围

### 在范围内
- 9 份核心 md：`README.md` / `README.zh-CN.md` / `AGENTS.md` / `CLAUDE.md` / `ACCEPTANCE.md` / `REVIEW.md` / `CODE_MODULE_GUIDE.md` / `SEGMENTATION_EXPERIMENT_COMPARISON.md` / `SEGMENTATION_METRICS_SUMMARY.md` / `SEGMENTATION_RECENT_ROUNDS.md`
- 散落文档：`docs/quickstart-launch-guide.md` / `docs/demo-day-checklist.md` / `docs/local-cache-demo-runbook.md` / `RUN_ON_OTHER_PC.md` / `docs/competition/BME_COMPETITION_GUIDE.md` / `docs/superpowers/specs/*` / `docs/superpowers/plans/*`
- 全部 `.planning/<topic>/` 4 份文档
- `reference_cases.example.json` / `examples/reference_cases.json` 与 md 描述一致性核对
- `tests/acceptanceDocs.test.ts` source-grep 守护

### 不在范围内（保留历史快照不动）
- `.planning/2026-06-06-demo-day-wrapup/` 中的"4 端点"措辞（事实快照，按 6-13 findings.md 说明保留不动）
- `.planning/2026-06-13-doc-consistency-pass/` 自身的"4 端点"措辞（修正记录本身）
- `REVIEW.md` 主体（191KB，本轮不动；如需后续单独巡检）
- 三档文档分工本身（quickstart / demo-day / cache demo runbook）
- baseline 数值（`b3c528cc9e20` mean Dice 0.924780 / `a717dacf42d3` mean Dice 0.926 / `86b0153d0a73` mean Dice 0.893127）
- cache_key 7 字段措辞
- 6 类医学影像指标措辞（Dice / IoU / Pixel Accuracy / HD / HD95 / ASD）
- SSE B1-B4 措辞（`76bb1ff` 是真实补完，`23e0c4d` 是 B3 真实完成）
- AMOS 0117 演示口径决策本身（stomach 0.556 是数据硬骨头、不复跑）
- 任何推理 / 缓存 / SSE / validation / 报告代码

## 工作环境

- worktree 分支：`codex/audit-t3-docs`（基于 `origin/main`，HEAD `7c46460`）
- PowerShell 5.1：写 .md 用 Read/Edit/Write 工具（不用 `Set-Content -Encoding utf8`，避免 UTF-8 BOM）
- 本主题 worktree 不重叠其他 track（`t1-frontend-audit` / `t2-backend-audit` / `t4-tests-audit` / `t5-deploy-audit` 各自独立）

## 不变量

- 不修改 AGENTS.md / CLAUDE.md 主体，仅追加顶部截至日期标记 + 底部 "2026-07-09 增量"段
- 不触动三档文档分工（quickstart / demo-day / cache demo runbook）
- 不触动 baseline 数值、cache_key 7 字段、6 类指标、SSE B1-B4、AMOS 0117 演示口径决策
- 不引入新功能；不修改任何 .ts / .py / .tsx 业务代码

## 期望产物

- 4 个 commit（每类改动 1 commit），`docs:` 前缀
- `.planning/2026-07-09-comprehensive-audit/` 4 份文档落地
- `tests/acceptanceDocs.test.ts` source-grep 守护过期修正
- `deliverable.md` 中文，含改了哪些文件 / 漂移收口 / 过期修正 / 新增 planning / 测试结果 / commit hash + 远程分支
- `npm test` + `node tests/acceptanceDocs.test.ts` 全过
- push + 通知父 session