# 2026-07-10 综合 fact-drift 扫描 — Task Plan

## Task 1：plan launch + 2 task 并行调度

- **Files**: `.mavis/plans/t4-factdrift.yaml`
- **owner**: Mavis（orchestrator）
- **步骤**:
  1. 写 plan YAML（t1 path-redact-fix + t2 factdrift-audit 无 depends_on）
  2. 修 YAML 缩进错误（line 215 / 537 markdown code block 嵌套 `@'...'@` 让 yaml parser 误判）
  3. `mavis team plan run` 启动

## Task 2：t1 path-redact 落地（独立 worktree，独立分支）

- **Files**（worker 在 `codex/audit-t4-path-redact` worktree 操作）:
  - `server/server_inference.py:60-77`
  - `tests/backendState.test.py:86-121`（31 fixture + 测试名替换）
  - `tests/acceptanceDocs.test.ts`（source-grep 守护）
  - `tests/pathRedact.test.py`（行为守护，新文件）
  - `AGENTS.md` / `CLAUDE.md`（2026-07-10 增量段，仅追加）
- **assigned_to**: coder
- **verified_by**: verifier
- **状态**: producing，30min 内可能完成

## Task 3：t2 综合 fact-drift 扫描（owner 接管工作流）

- **Files**（owner 在 `codex/audit-t4-factdrift-report` worktree 操作）:
  - `.planning/2026-07-10-factdrift-scan/explanation.md`（已写）
  - `.planning/2026-07-10-factdrift-scan/findings.md`（已写）
  - `.planning/2026-07-10-factdrift-scan/progress.md`（已写）
  - `.planning/2026-07-10-factdrift-scan/task_plan.md`（本文件）
- **assigned_to**: verifier（worker 写 scan）
- **role**: verify-as-task（deliverable 即 verdict，无 verified_by）
- **owner 接管触发**: worker 把 deliverable 写到 plan output dir，未在仓库 worktree 内 commit
- **owner 接管步骤**:
  1. owner 用 Read 工具读 worker 的 deliverable.md（`C:\Users\lenovo\.mavis\plans\plan_48dccddd\outputs\t2-factdrift-audit\deliverable.md`）
  2. owner 创建独立 worktree `codex/audit-t4-factdrift-report`（基于 origin/main HEAD `3d8c2bd`）
  3. owner 写 4 份 planning docs（本 task 的 4 个文件）
  4. owner commit + push（power push timeout 300s，按 7-04 SOP 处理 schannel 抖动）
  5. owner 通知父 session（owner 自身）和 worker session（ack + accept verdict）

## Task 4:cycle decision（等 t1 verified_by 后做）

- **owner**: Mavis
- **输入**:
  - t2 deliverable（已 owner 落库）
  - t1 verified_by 报告（待 verifier 给）
- **决策**:
  - t2 accept（verdict 已入库，verdict = PASS，6 处新 drift 列为下一轮 input）
  - t1 accept（按 verified_by 报告，如 PASS）→ 下一轮合并 PR

## 不变量（贯穿全程）

- AGENTS.md / CLAUDE.md 主体不修改（仅追加 2026-07-10 增量段——owner 接管决策痕迹）
- 三档文档分工（quickstart / demo-day / cache demo runbook）不动
- baseline 数值（AMOS `b3c528cc9e20` mean Dice 0.924780 / FLARE `a717dacf42d3` 0.926）不动
- cache_key 7 字段不动
- 6 类指标（Dice / IoU / Pixel Accuracy / HD / HD95 / ASD）不动
- SSE B1-B4 真实实现不动（B1 / B2 / B4 已由 `76bb1ff` 补完；B3 由 `23e0c4d` 真实完成）
- AMOS 0117 演示口径决策不动（接受现状，不复跑）
- 不 commit `MEMORY.md` / `round*.md` / `deliverable.md` / `board.md` 等本地 round 笔记

## Self-Review Notes（写计划时自检）

- **覆盖**：6 处新 drift + 2 处已知历史漂移，全部对应一个或多个 section
- **占位**：无 TBD/TODO
- **类型一致**：所有 commit hash（`c98e703` / `34783bd` / `bfd6a23` / `23e0c4d` / `9d2d147` / `cf382db` / `a6dde28` / `76bb1ff` / `76390cc` / `7c46460` / `0d7c578` / `645854e` / `3d8c2bd` / `bc0b902` / `fac29f8`）真实在 git log 存在
- **DRY**：6 处 drift 不在 progress.md / task_plan.md 复述，只在 findings.md 详细描述
- **owner 接管决策显式标注**：在 explanation.md / progress.md 两处提到"owner 接管"，与 `findings.md` 元信息一致
