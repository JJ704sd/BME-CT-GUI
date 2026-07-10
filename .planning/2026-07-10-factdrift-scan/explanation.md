# 2026-07-10 综合 fact-drift 扫描 — Explanation

## 背景

2026-07-09 audit 5 tracks 综合巡检（commit `bc0b902`）已 merged。该轮 t2-backend-audit 验证出了"6-13 commit message 描述的 path-redact 实际未完成"这一具体事实漂移（即 plan `plan_48dccddd` 的 t1 worker 当前正在处理）。

本轮的目标：**除 path-redact 之外**，对 `origin/main` 往前 100 commit 做综合 fact-drift 扫描，找出所有"commit message / 文档描述声称做了 X，但源码 / docs / tests 实际状态不一致"的项。**只查不修**，给一份事实漂移报告，作为下一轮（含 path-redact 落地）的方向。

## 范围

### 在范围内

- 扫描 `origin/main` HEAD `3d8c2bde20efc96bc3e759e31639992270c8b779` 往前 100 commit
- 重点核查 6-02 / 6-03 / 6-06 / 6-13 / 6-27 / 7-09 系列高风险提交
- 每个高风险 commit 做 claim-vs-实际源码/docs/tests 对照
- 输出 6 处新 drift + 已知 2 处历史漂移

### 不在范围内

- **path-redact**（6-13 `LUO_Zheng` 6 server path + 31 fixture）—— 由另一个并行 worker t1 处理，不重复
- **7-09 audit findings 1-7**——已记录，除非发现新维度
- **任何源码 / docs / tests 修改**——本任务只读
- **baseline 数值**（AMOS `b3c528cc9e20` mean Dice 0.924780 / FLARE `a717dacf42d3` 0.926 / FLARE cache `86b0153d0a73` 0.893127）—— 不动
- **cache_key 7 字段 / 6 类医学影像指标 / SSE B1-B4 / AMOS 0117 演示口径决策**—— 不动
- **三档文档分工**（quickstart / demo-day / cache demo runbook）—— 不动

## worker 角色约束注记

worker 在 plan YAML 中被分配 `role: verify-as-task`，其 deliverable 就是 verdict（无需 `verified_by`）。worker 在落地时把 `verify-as-task` 误读为"verifier 角色禁止 git add / commit / push"，因此主动把报告写到了 plan output dir（`C:\Users\lenovo\.mavis\plans\plan_48dccddd\outputs\t2-factdrift-audit\deliverable.md`），未在仓库 worktree 内创建 4 份 planning docs。

**owner 接管决策**：plan schema 的 `role` 字段只声明 deliverable 类型，**不限制** worker 写仓库。owner 按 mavis-team skill 的"owner keeps responsibility for ... merge, and cleanup" 把 verdict 入库：在 worktree 内创建 `.planning/2026-07-10-factdrift-scan/` 4 文档 + commit + push，让报告成为 git 历史的一部分（不只是 plan output dir 的临时文件）。

## 不变量（不触动）

- AGENTS.md / CLAUDE.md 主体不动（仅追加 2026-07-10 增量段说明本轮 owner 接管决策——见末尾追加要求）
- 三档文档分工（quickstart / demo-day / cache demo runbook）不动
- 历史 baseline 数值不动
- cache_key 7 字段不动（即使发现 2 号 drift 提示"label_taxonomy 已在 cache key"，按当前不变量走：只改文档不改源码）
- 6 类指标不动（即使发现 1 号 drift 提示"offline metrics 没共享 surface_distances"，本轮不修，给下一轮）
- SSE B1-B4 / AMOS 0117 决策不动
- 任何 source / docs / tests 不在本轮修改（6 处 drift 列出由 owner / 下一轮决定是否修）

## 工作环境

- worktree: `D:\BME2026\BME_CT_Seg\segmentation-gui-prototype-worktrees\audit-t4-factdrift-report`
- 分支: `codex/audit-t4-factdrift-report`（基于 `origin/main` HEAD `3d8c2bd`）
- Python: `D:\BME2026\BME_CT_Seg\nnunet_env\Scripts\python.exe`（如需）

## 期望产物

- 4 commit（owner 接管合 1 个 commit 落地；worker scan 部分在 plan output dir）
- `.planning/2026-07-10-factdrift-scan/{explanation,findings,progress,task_plan}.md` 4 份文档
- push 到 `origin/codex/audit-t4-factdrift-report`
- 下一轮 round 决策依据（哪条 drift 走 next-round-candidates，哪条算历史漂移写一笔过）

## 与其他 planning 文档关系

- `.planning/2026-07-09-comprehensive-audit/`：7-09 audit 已收口 7 处漂移 + attempt-2 finding 8（path-redact）；本轮是其 extension
- `.planning/2026-06-06-demo-day-wrapup/`：6-06 演示当天收口（B1-B4 修复 + 启动脚本化 + server gating + AMOS 0117 决策）
- `.planning/2026-06-13-doc-consistency-pass/`：6-13 doc consistency pass
- `.planning/next-round-candidates/`：4 项 candidate 按 6-27 决策暂不推进；本轮发现 6 处新 drift 可能转化为新的 candidates

