# 2026-07-09 文档综合巡检 — Task Plan

## Task 1: 过期文件引用修正

**Files:**
- Modify: `docs/local-cache-demo-runbook.md`（第 97 行 + 第 103 行）

- [x] **Step 1:** 第 97 行 `tools/seed_amos_cache.py` → `tools/seed_demo_cache.py`
- [x] **Step 2:** 第 103 行 `tools/seed_amos_cache.py` → `tools/seed_demo_cache.py`，并加一句"替换了仅 AMOS 版的 `tools/seed_amos_cache.py`"
- [x] **Step 3:** commit 1

## Task 2: AGENTS.md / CLAUDE.md 顶部截至日期 + 底部增量段

**Files:**
- Modify: `AGENTS.md`
- Modify: `CLAUDE.md`

按 red line 第 1 条：「本次只追加增量段（顶部"截至 YYYY-MM-DD" + 时间戳增量段），不改主体」。

- [x] **Step 1:** AGENTS.md 顶部加 `> 顶部截至日期` 标记 + `> 最新同步：2026-07-09` 时间戳
- [x] **Step 2:** CLAUDE.md 顶部加 `> 顶部截至日期` 标记 + `> 最新同步：2026-07-09` 时间戳
- [x] **Step 3:** AGENTS.md 底部追加 `2026-07-09 增量 — Track 3 文档综合巡检与漂移收口` 段
- [x] **Step 4:** CLAUDE.md 底部追加 `2026-07-09 增量 — Track 3 文档综合巡检与漂移收口` 段
- [x] **Step 5:** commit 1（与 Task 1 合并）

## Task 3: `SEGMENTATION_RECENT_ROUNDS.md` 漂移 + Markdown + 日期

**Files:**
- Modify: `SEGMENTATION_RECENT_ROUNDS.md`

- [x] **Step 1:** 第 5 行「最近更新：2026-06-13」→ 2026-06-27（HEAD 7c46460）
- [x] **Step 2:** 第 232 行表格分隔符 `||---|` → `|---|---|`
- [x] **Step 3:** 第 313 行「复跑 AMOS 真实推理会得到更新更准的预测」→ 6-05 决策口径「接受现状，不复跑 AMOS 0117；正式 AMOS 报告基线仍是 b3c528cc9e20 mean Dice 0.924780」
- [x] **Step 4:** commit 2

## Task 4: `.planning/next-round-candidates/` 3 处"4 端点"漂移收口

**Files:**
- Modify: `.planning/next-round-candidates/findings.md`
- Modify: `.planning/next-round-candidates/progress.md`

- [x] **Step 1:** findings.md 第 43 行「Smoke test 2026-06-06 验证 4 端点全过」→ 1 端点 4 例参考病例校验口径
- [x] **Step 2:** progress.md 第 7 行同样修正
- [x] **Step 3:** progress.md 第 43 行同样修正
- [x] **Step 4:** commit 2（与 Task 3 合并）

## Task 5: 新增 `.planning/2026-07-09-comprehensive-audit/` 4 份文档

**Files:**
- Create: `.planning/2026-07-09-comprehensive-audit/explanation.md`
- Create: `.planning/2026-07-09-comprehensive-audit/findings.md`
- Create: `.planning/2026-07-09-comprehensive-audit/progress.md`
- Create: `.planning/2026-07-09-comprehensive-audit/task_plan.md`（本文档）

- [x] **Step 1:** 写 explanation.md（项目背景 + 范围/不在范围 + 工作环境 + 不变量 + 期望产物）
- [x] **Step 2:** 写 findings.md（7 处发现的描述 + 修复 + lesson）
- [x] **Step 3:** 写 progress.md（时间线 + 完成项 + 自动验证）
- [x] **Step 4:** 写 task_plan.md（本文档，5 个 Task）
- [x] **Step 5:** commit 3

## Task 6: `tests/acceptanceDocs.test.ts` source-grep 守护

**Files:**
- Modify: `tests/acceptanceDocs.test.ts`

- [x] **Step 1:** 加 `runbookPath` / `recentRoundsPath` 引用
- [x] **Step 2:** 加 4 条断言：
  - `runbook.includes("seed_demo_cache.py")` 为 true
  - `runbook.includes("seed_amos_cache.py")` 为 false（已删除脚本不应再被引用）
  - `recentRounds.includes("stomach 0.556")` 为 true（与 6-05 决策口径一致）
  - `recentRounds.includes("b3c528cc9e20")` 为 true（正式 AMOS 基线）
- [x] **Step 3:** commit 4

## Task 7: 自动验证

- [x] **Step 1:** `node tests/acceptanceDocs.test.ts` 全过
- [x] **Step 2:** `npm test` 全过
- [x] **Step 3:** `git status` 检查无未提交残留
- [x] **Step 4:** 4 个 commit 全部 push 到 `origin/codex/audit-t3-docs`

## Task 8: 交付与通知

- [x] **Step 1:** 写 `deliverable.md`（中文，5 个要点）
- [x] **Step 2:** 更新 `board.md` 追加 done entry
- [x] **Step 3:** `mavis communication send --to mvs_97034c40671b43d1aca56da30dbe4698` 通知父 session

---

## Self-Review Notes（写计划时自检）

- **覆盖**：6 处发现全部对应一个或多个 Task；red line 8 项全部显式标注为"不动"
- **占位**：无 TBD/TODO；"替换仅 AMOS 版"等历史信息以括号明确标记
- **类型一致**：commit hash（`7c46460` / `9d2d147` / `94f6f93` / `76390cc`）全部在 git log 真实存在
- **DRY**：4 端点措辞统一在 Task 4 一次性收口，不在每个 Task 里复述
- **red line 第 1 条约束**：AGENTS.md / CLAUDE.md 仅追加顶部截至日期标记 + 底部增量段，主体不改（Task 2 Step 1-4 严格遵循）