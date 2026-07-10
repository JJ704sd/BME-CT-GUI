# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

> 顶部截至日期：本节底部列出最近一次同步的最新日期；下方"关键不变量（必读）"以下是累积的项目历史快照，仅追加、不修改。
> 最新同步：2026-07-09（综合巡检，详见底部 "2026-07-09 增量" 段）

本仓库是腹部 CT 多器官分割 GUI 原型 — React + TypeScript + Vite 前端，FastAPI + nnUNetv2 后端。目标作品：中国生物医学工程竞赛「呼吸-消化系统疾病」赛道。

## 关键不变量（必读）

这一节是该仓库最容易与其他项目混的反直觉事实，动手前先看完。

- **在线推理有两条运行位置**：`runtime_target=local`（开发保底）和 `runtime_target=server`（Linux 5-GPU / 5-fold soft ensemble）。`server` 创建 job 时只依赖 `SEGMENTATION_SERVER_*` env vars，**不应**被本地 Windows nnUNet 文件缺失阻断。
- **跨数据集标签语义由 `label_taxonomy` + `dataset_hint` 共同控制**：
  - `label_taxonomy ∈ {auto, AMOS22, FLARE22}` 是用户显式选项
  - `dataset_hint` 由前端 `loadReferenceCase()` 从 `referenceCase.dataset` 自动写入并随 job 提交（用户不直接改）
  - 后端优先级：`taxonomy_hint > dataset_hint > detect_dataset()`。`auto + dataset_hint=FLARE22` 强制 remap；上传自定义 NIfTI 时 `dataset_hint` 自动清空
  - **不要**把"AMOS / FLARE22 真实 unique IDs 不可分 → 误 remap"写成模型失败基线。这是 taxonomy 错位，已通过 `detect_dataset()` coverage 守卫 + `dataset_hint` 字段收口
- **预测缓存 ≠ validation 缓存**：`cached-real-nnunetv2` 只复用 NIfTI 预测结果，validation 按当前请求标签重算。cache_key 7 字段（与 `server/main.py:1880 build_prediction_cache_key()` 实际实现保持一致）：`input_sha256 + checkpoint_sha256 + checkpoint_dataset_name + checkpoint_configuration + labels_source + runtime_target + inference_options`，缺一不可。**`label_taxonomy` / `dataset_hint` 不在 cache_key 中**——它们只影响 validation 阶段的标签解释，不影响 NIfTI 预测结果；同一 CT 切换 taxonomy 仍会命中同一 cache slot，只是重算 validation
- **`quality` 是正式报告路径**，`fast` 仅作预览 / 演示候选（本地 AMOS 0117 fast mean Dice=0.777，对 label 14/15 有假阳性）
- **本地缓存演示前置**：`SEGMENTATION_REFERENCE_CASES_JSON=examples/reference_cases.json`（4 例模板：AMOS 0117 / FLARE22 Tr 0009 / WORD 占位 / AbdomenCT-1K 占位），否则 `/api/samples` 只返回内置 `amos_0117`，FLARE22 Tr 0009 不会出现
- **AMOS 服务器轮次 0.076 不是模型失败基线**：是 AMOS 原生标签被自动误 remap 到 FLARE22，已在 auto taxonomy 边界加固中收口，待服务器窗口复跑确认 `remap_applied=false` 后才能纳入正式质量基线
- **质量评估口径以 6 类医学影像指标为准**：`mean_dice` / `min_dice` / `foreground_dice`、`mean_iou` / `min_iou` / `foreground_iou`、`pixel_accuracy` / `mean_pixel_accuracy` / `min_pixel_accuracy` / `foreground_pixel_accuracy`、`mean_hd` / `max_hd` / `foreground_hd`、`mean_hd95` / `max_hd95` / `foreground_hd95`、`mean_asd` / `max_asd` / `foreground_asd`，加 `surface_distance_unit="mm"` 和 `spacing=[sx, sy, sz]`。逐标签还有 `pixel_accuracy` / `asd` / `hd` / `hd95` 4 列。`tools/segmentation_metrics_summary.py` 的离线口径与 `server/main.py` 在线 validation 共用同一份 `surface_distances()` 实现；新增指标时必须同时改 backend（计算 + serialize）、`inferenceClient.ts`（白名单 + 类型）、`exportReport.ts`（HTML 报告模板）三处，不要只改一处
- **`surface_distances()` 2 EDT 是单 label 性能不变量**：每个 label 在 1 次 crop + 2 次 `distance_transform_edt`（预测→参考、参考→预测）后用 value 数组派生 `asd` / `hd` / `hd95`。新写 `compute_*_metrics` 时不应回退到 6 EDT 模式；旧 `average_surface_distance` / `hausdorff_95` / `hausdorff_distance_full` 仅保留供回归测试对照，不再走主路径。AMOS 0117 quality cache hit validation 实测 38.86s → 16.78s（约 2.3× 加速）
- **HTML 报告输出路径是临床报告而非仪表板**：`src/report/exportReport.ts` 在 2026-06-04 第一轮美化和 2026-06-05 临床报告风格重构之后，输出结构由"卡片堆叠"升级为"封面 + 摘要 + TOC + 8 段章节 + 公式 tip + 严重度分布图 + caption/footnote + A4 打印页眉页码"。新增视觉/CSS 块（`.cover` / `.exec-summary` / `.toc` / `.formula-tip` / `.dist-chart` / `.table-caption` / `.footnotes` / `.legend` / `.historical-banner` / `.spacing-bar` / `.severity-{high,medium,low}` / `.organ-list-details`）必须有对应 `tests/imagingLogic.test.ts` source-grep 断言保护。`.remap-banner` 顶部警告条 CSS 已在 2026-06-07 清理（remap 信息改走 `.tag.tag-progress` + 摘要列表内联文字，更对齐 6-05 临床报告风格）；不要复活这个类，改 UI 表达。改 exportReport.ts 时**不要**回退到 6-04 之前那种"工程 dump"风格。后续若新增 validation 字段（`remap_applied` / `taxonomy_match` / `dataset_hint` / `historical` / `label_taxonomy` / `quantification`），必须同时改 `inferenceClient.ts normalizeValidation` 白名单 + `exportReport.ts` 模板 + `tests/imagingLogic.test.ts` source-grep 三处
- **AGENTS.md 是只读 agent 指令文件**：自动权限会拒绝直接覆盖；如需统一中文主体、修订编码风格或调整 PR 规范，必须**先取得用户单独授权**。CLAUDE.md 与 AGENTS.md 的分工：CLAUDE.md 放本仓库特定的非显然事实，AGENTS.md 放跨项目共享的工作流规范
- **2026-06-06 演示当天收口不变量**（已落地）：
  - **B1 SSE 进度百分比不再随资源快照心跳回退到旧值**：`src/main.tsx:infereneTimeline` 的百分比追踪以 `event.percent` 存在为强信号，未带 `percent` 的心跳事件不覆盖当前进度；`tests/imagingLogic.test.ts` 守护。**2026-06-06 `76bb1ff` 补完**：6-06 `23e0c4d` 只在文档/commit 写了此条，源码实际未做；同日 `76bb1ff` 真正实现 `parsed.heartbeat && parsed.progress === 0` 守护并补 source-grep 守护。
  - **B2 取消 job 后 SSE 不会再有 progress 事件**：`cancel_job()` 在 `EventSourceHandler` 关闭后写入取消状态；前端不把 cancel 后的心跳误显示为"还在跑"。**2026-06-06 `76bb1ff` 补完**：6-06 `23e0c4d` 虚标；同日 `76bb1ff` 真正实现 `inferenceStatusRef` 镜像 + SSE onmessage 入口 `status === "cancelled"` 早退。
  - **B3 后端模型状态可对外暴露**：FastAPI `/api/health` 的 `model_state` 字段从内部变量提升为可被状态栏读取的稳定 JSON 字段；`tests/backendState.test.py` 守护 4 字段（`status` / `checkpoint_sha256` / `mode` / `missing`）。**2026-06-06 真实完成**。
  - **B4 浏览器 SSE 事件源具备基础异常重试**：`createInferenceEventSource` 暴露 `onretry` / `retryCount` 字段；单次断连后自动退避重连（200ms→2s 指数退避，最多 3 次），不再让网络抖动直接打断演示。**2026-06-06 `76bb1ff` 补完**：6-06 `23e0c4d` 虚标；同日 `76bb1ff` 真正抽出 `src/inference/createInferenceEventSource.ts` 工具并接入 main.tsx。
  - **`tools/start_local_demo.py` 是演示启动的唯一入口**：setenv + spawn backend/frontend + 健康检查 + 打印 URL，幂等可重跑；前置约束已固化到 `docs/demo-day-checklist.md`。
  - **server 模式 gating 6 路径**：`runtime_target=server` 创建 job 时只检查 `SEGMENTATION_SERVER_*` 6 个路径（`server_evaluate_full.py` / `server_dataset.json` / `server_nnunet_raw` / `server_nnunet_preprocessed` / `server_nnunet_results` / `server_output_root`），不被本地 Windows nnUNet 文件缺失阻断；`runtime_target=local` 才检查 `dataset.json / plans.json / checkpoint_best.pth / nnUNetv2_python` 4 个本地文件，两组检查互斥。`server/main.py:1537-1604 get_model_state(runtime_target)` 接受 `runtime_target` 参数切换。
  - **AMOS 0117 演示口径（2026-06-05 决策）**：cache hit `aea4e7cdbaf0` 命中的是 2026-05-23 quality profile 真实推理 `009d4efdc5f6`（review 状态，stomach Dice 0.556、mean_dice 0.891），是数据本身硬骨头（stomach 在 AMOS 0117 的边界模糊），复跑 quality 不会显著改善；正式 AMOS 报告基线仍是 `b3c528cc9e20`（mean_dice 0.924780）。决策：接受现状，不复跑 AMOS 0117。
- **2026-06-11 启动操作手册独立化**：把"线下实时启动"从 `docs/demo-day-checklist.md` 中拆出，独立成 `docs/quickstart-launch-guide.md`（10 章：TL;DR / 前置确认 / 标准启动前台+后台 / 启动选项 / 验证 / 停服 / 手工回退 / 局域网 / 一页速记卡 / 相关文档）；与 `demo-day-checklist.md`（演示当天）和 `local-cache-demo-runbook.md`（cache demo 复跑）形成三档分工。任何时候要起 GUI → 走 quickstart；演示当天 → 走 checklist；cache demo → 走 runbook。`tools/start_local_demo.py` 用 `Start-Process` 后台启动而非阻塞前台，是为了避免自动化/SSH 断开场景被 bash 工具超时连带 kill 整个进程组。9 份核心文档同步补索引；新 planning 主题 `.planning/2026-06-11-launch-guide-and-doc-sync/` 4 份文档落地。

## 安全 / 隐私边界（必读）

不提交真实 CT / NIfTI / checkpoint / 私有 registry / `.env` / 日志 / 推理输出。`.gitignore` 屏蔽 `nnunetv2_files/`、`server/work/`、`*.nii`、`*.nii.gz`、`*.pth`。局域网和远程优先 LAN / Tailscale / WireGuard；公网入口必须鉴权 + HTTPS + 大文件上传限制 + SSE 反代参数，不要长期开放未授权 CORS 或裸露后端端口。

## 常用命令

```bash
# 前端
npm install
npm run dev                 # 127.0.0.1:5173
npm run dev:lan             # 0.0.0.0:5173 局域网
npm run build               # tsc + vite build
npm run preview

# 后端（先激活 D:\BME2026\BME_CT_Seg\nnunet_env）
python -m uvicorn server.main:app --host 127.0.0.1 --port 8000

# 测试
# ⚠️ npm test 必须在已激活 venv 的 shell 里跑（PowerShell 默认 `python` 指向系统 Python，
#    系统 Python 没装 nibabel，tests/backendState.test.py 会在 import nibabel 时挂）。
#    没激活时跑：`& "D:\BME2026\BME_CT_Seg\nnunet_env\Scripts\Activate.ps1"`，或单测直接用
#    `& "D:\BME2026\BME_CT_Seg\nnunet_env\Scripts\python.exe" tests/<name>.test.py`。
npm test                                                    # 全跑（node + python + playwright）
node tests/<name>.test.ts                                   # 单个 .ts（viewerLogic / imagingLogic / quantification / acceptanceDocs / perfTool / layoutRegression / browserLayout 等）
python tests/<name>.test.py                                 # 单个 .py（backendState / segmentationMetrics）

# 离线指标
python tools/segmentation_metrics_summary.py --prediction <p.nii.gz> --reference <r.nii.gz> --checkpoint checkpoint_best.pth --labels-json validation_summary.json --sample-id <id> --output-dir <dir> --stem <name>
```

Python venv 在 `D:\BME2026\BME_CT_Seg\nnunet_env`（fastapi / uvicorn / python-multipart / numpy / nibabel 已装）。`npm test` 的完整套件顺序与单测名见 `package.json` 的 `scripts.test`。

## 架构（高层）

**前端 `src/`**：
- `main.tsx` — 主界面编排（大文件，新可测试逻辑优先下沉到独立模块）
- `components/OrthogonalViewer.tsx` — Axial / Sagittal / Coronal 联动 + mask 叠加 + 器官拾取
- `imaging/voxelMapping.ts` — 纯几何 / 坐标模块，体素-切片-屏幕映射。改动配 `tests/imagingLogic.test.ts`
- `imaging/sliceRenderer.ts` — NIfTI 切片 → data URL 渲染
- `imaging/quantification.ts` — 纯前端 CPU 量化（体积、截面积、包围盒等）
- `inference/inferenceClient.ts` — 与 FastAPI 通信：创建 job、SSE、下载 NIfTI、规范化 `/api/models` label 表、白名单 + 透传 6 类验证指标
- `report/exportReport.ts` — HTML / JSON（`schema_version 1.1`，含 `quantification`）/ PDF；3 个 metric group（Dice/IoU、Pixel Accuracy、HD/HD95/ASD）+ 4 列逐标签；6-05 临床报告风格（封面 + 摘要 + TOC + 8 段章节 + 公式 tip + 严重度分布图 + caption/footnote）；6-04 视觉/信息层（色阶图例、remap/historical 警告条、taxonomy 展示位、spacing 可视化、aiFindings 严重度排序、器官列表折叠、列固定/排序）
- `data/organDetails.ts` — 15 器官 label / 颜色 / 中英文说明
- `viewerLogic.ts` / `organLayerLogic.ts` / `referenceCases.ts` — 主界面可拆出的纯 UI 逻辑

**后端 `server/`**：
- `main.py` — FastAPI 主入口，job 生命周期 / SSE / 取消 / 缓存 / validation（含 `surface_distances()` 2 EDT）/ 结果下载
- `taxonomy.py` — 跨数据集标签检测 + 自动 remap（核心：`detect_dataset()` 0.85 守卫、`validate_against_custom_label()`）
- `server_inference.py` — 服务器 5-GPU / 5-fold 编排
- `persistent_nnunet_worker.py` — 常驻 worker 实验路径

**测试 `tests/`**：`.test.ts` 直接用 `node:assert`，不依赖 jest/vitest runner；`.test.py` 用 stdlib unittest；`browserLayout.test.ts` 用 playwright。

**部署与设计材料**：
- `deployment-packages/server-runtime-package-20260531.zip` — Ubuntu 服务器最小后端更新包（不含真实数据），配套 `server-runtime-quickstart-20260531.md`
- `docs/superpowers/specs/<date>-<topic>-design.md` 与 `docs/superpowers/plans/<date>-<topic>.md` — 重大变更的设计 / 实施计划
- `docs/competition/BME_COMPETITION_GUIDE.md` — 竞赛报告写作指南（关键发现、组织形式、禁词）
- `docs/local-cache-demo-runbook.md` — 本地缓存演示 7 步复跑手册
- `docs/quickstart-launch-guide.md` — 任何时候要把 GUI 起来的最简操作手册（与 demo-day-checklist / local-cache-demo-runbook 形成三档文档分工）

## 文档协作（变更同步清单）

涉及推理质量 / 缓存 / taxonomy / 量化 / 报告 / 局域网 / 服务器 runtime / 验收的改动，**必须**评估是否同步：

- `README.md` — GitHub 仓库首页展示版（项目亮点 / 截图 / 能力速览 / 文档导航）
- `README.zh-CN.md` — 工程详版（本地运行 / 服务器部署 / API 概览 / 限制 / 三大目标进度），原 `README.md` 在 2026-06-11 拆分
- `ACCEPTANCE.md` — 验收口径
- `REVIEW.md` — 完整 review
- `SEGMENTATION_EXPERIMENT_COMPARISON.md` / `SEGMENTATION_METRICS_SUMMARY.md` / `SEGMENTATION_RECENT_ROUNDS.md` — 实验 / 指标 / 轮次
- `CODE_MODULE_GUIDE.md` — 模块讲解材料
- `docs/local-cache-demo-runbook.md` — 缓存演示复跑
- `docs/competition/BME_COMPETITION_GUIDE.md` — 报告写作指南
- `.planning/<topic>/{explanation,findings,progress,task_plan}.md` — 当前主题的 planning 4 文档

涉及质量评估指标（Dice / IoU / Pixel Accuracy / HD / HD95 / ASD）字段新增或计算路径变更，**还**必须评估是否同步：

- `src/inference/inferenceClient.ts` 的 `ValidationSummary` / `LabelMetric` 白名单与类型定义
- `src/report/exportReport.ts` 的 HTML 报告 metric group 与逐标签列
- `tools/segmentation_metrics_summary.py` 的离线指标（必须与后端在线口径一致）
- `tests/backendState.test.py` 验证新字段在 SSE / job state / cached 链路里被透传
- `tests/imagingLogic.test.ts` 验证前端能解析新字段

## 当前重点

读 `SEGMENTATION_RECENT_ROUNDS.md` 顶部拿当前活跃 `.planning/` 主题。**不要**假设本文件或 README 的"当前状态"节是新鲜的——它们会在一周内过时；先看 `SEGMENTATION_RECENT_ROUNDS.md`。

## 其他约定

编码风格 / 命名 / 提交 / PR / 测试规范等常规约定 → 见 `AGENTS.md`，不要在 CLAUDE.md 重复维护。

2026-07-09 增量 — Track 3 文档综合巡检与漂移收口：

- **过期文件引用修正**：`docs/local-cache-demo-runbook.md` 中两处指向已删除的 `tools/seed_amos_cache.py`，改为 2026-06-01 起实际存在的 `tools/seed_demo_cache.py`。
- **`SEGMENTATION_RECENT_ROUNDS.md` 与 6-05 决策矛盾的旧措辞修正**：第 313 行「第 7 轮 — 本地缓存演示 7 步验证」结论段「复跑 AMOS 真实推理会得到更新更准的预测」与 2026-06-05 决策（`stomach 0.556` 是数据本身硬骨头、接受现状、不复跑 AMOS 0117）矛盾。修正为「**决策（2026-06-05）**：接受现状，不复跑 AMOS 0117；正式 AMOS 报告基线仍是 `b3c528cc9e20`（mean_dice 0.924780）」。
- **`SEGMENTATION_RECENT_ROUNDS.md` Markdown 表格错误**：第 232 行表格分隔符 `||---|` 修正为 `|---|---|`。
- **`.planning/next-round-candidates/` 内 4 端点漂移未收口**：`findings.md` 第 43 行、`progress.md` 第 7 行 / 第 43 行 仍写「Smoke test 4 端点全过」，与 6-13 doc consistency pass 收口的「启动后采样 `/api/samples`（最多 15s）校验 4 例参考病例（AMOS 0117 / FLARE22 Tr 0009 / WORD / AbdomenCT-1K）已就绪」口径不一致。修正为同一口径（保持 6-06 demo-day-wrapup 历史快照不动）。
- **过期日期**：`SEGMENTATION_RECENT_ROUNDS.md` 顶部「最近更新：2026-06-13」更新到 2026-06-27（仓库 HEAD `7c46460` 提交日期）。
- **三档文档分工（quickstart / demo-day / cache demo runbook）保持不变**：本次未触动三档分工本身，只在 runbook 内部修正过期脚本引用。
- **不变量不变**：不修改任何推理 / 缓存 / SSE / validation / 报告代码；不改变历史 AMOS / FLARE baseline（`b3c528cc9e20` mean Dice 0.924780、`a717dacf42d3` mean Dice 0.926、`86b0153d0a73` mean Dice 0.893127）；cache_key 7 字段、6 类医学影像指标、SSE B1-B4 真实完成描述、AMOS 0117 演示口径决策本身均不动。
- 新 planning 主题：`.planning/2026-07-09-comprehensive-audit/` 4 份文档落地。
- `tests/acceptanceDocs.test.ts` 新增 source-grep 守护上述过期修正，防止后续重构回滚。
- **新发现 8（attempt 2 追加）**：t2-backend-audit 在 2026-07-09 验证源码后确认 `server/server_inference.py:60-77` 实际仍硬编码 6 个 `LUO_Zheng` 路径默认值，未完成脱敏；但 9 份核心 md / docs / `.planning/2026-06-13-doc-consistency-pass/` 均描述"6-13 doc consistency pass 已完成 LUO_Zheng 脱敏"。这是与 6-06 `23e0c4d` 虚标模式一致的事实漂移。**本轮按 Track 3 文档巡检范围不修源码**（red line 第 1 条仅允许 AGENTS.md / CLAUDE.md 仅追加）；建议独立 round `codex/server-inference-path-redact` 处理（6 处默认值 + 31 处 fixture + 测试名）。

2026-07-10 增量 — Track 4 path-redact 真实落地（补 6-13 虚标 + 7-09 新发现 8）：

- **独立 round `codex/audit-t4-path-redact` 在 worktree 上提交 4 个 commit 真实改源码**（不是只改 commit 描述 / 文档）：
  - `8c4e1ef` fix(server): 落地 6 个 server 路径默认值脱敏（补 6-13 虚标） — 改 `server/server_inference.py:60-77` 共 6 处默认值（`SEGMENTATION_SERVER_NNUNET_RAW` / `_RESULTS` / `_PREPROCESSED` / `_EVALUATE_SCRIPT` / `_LABELS_DIR` / `_OUTPUT_ROOT`）从 `mnt/data0/<personal>/...` 改为 `_REDACTED` 占位常量。占位字符串 `<需通过环境变量 SEGMENTATION_SERVER_{KEY} 显式设置；默认值已脱敏>` 含"需通过环境变量"语义标记，部署时必须显式 export；未设置时占位字符串被传给 `Path()`，后续操作因路径不存在而失败，是预期的 fail-closed 行为。
  - `68d17de` test(backend): 同步 31 fixture 路径到 user_eval + 替换测试名 — 改 `tests/backendState.test.py` 共 31 处 fixture 字面量中的个人目录段 `LUO_Zheng` → `user_eval`（7+7 env var 段 / 7 断言段 / 3 mock 段 / 3 input/output dir 段 / 3 evaluate command args 段 / 1 docstring 段），功能等价；测试函数 `test_server_inference_config_reads_luozheng_runtime_env` → `test_server_inference_config_reads_user_eval_env`。
  - `6d5ce6f` test: source-grep 守护 server_inference.py 无 LUO_Zheng 字面量 — 改 `tests/acceptanceDocs.test.ts` 把 7-09 attempt 2 末尾的占位 `assert.ok(true, "...placeholder...")` 替换为真实 source-grep 守护：5 类断言（LUO_Zheng / LU0_Zheng / `/mnt/data0/` 前缀 / backendState.test.py case-insensitive luozheng / 旧测试名消失 + 新测试名出现）+ 6 个 `SEGMENTATION_SERVER_*` key 引用行必须走 `_REDACTED` 常量 + `_REDACTED` 字符串必须含"需通过环境变量"标记。
  - `3d47b8a` test: 加 pathRedact.test.py 行为守护 — 新增 `tests/pathRedact.test.py` 共 6 项 unittest（2 项 source-grep 双重校验 + 4 项 helper 自检：clean file pass / LUO_Zheng 检测 / LU0_Zheng 拼写 typo 检测 / mavis-trash 清理钩子）；tearDown 优先 `mavis-trash` 走回收站，CLI 不可用时退回 `shutil.rmtree` 兜底。
- **执行结果**：`npm test` exit 0（10 个测试套件全过），`npm run build` tsc + vite build 干净（dist 392.91 kB），`python tests/pathRedact.test.py` 6/6 PASS，runtime 0.033s。
- **branch 状态**：4 commits ahead of `origin/main`，待 push 到 `origin/codex/audit-t4-path-redact`。
- **不变量保持**：不修改任何推理 / 缓存 / SSE / validation / 报告代码（`server/main.py` / `server/taxonomy.py` / `src/main.tsx` / `src/inference/inferenceClient.ts` / `src/report/exportReport.ts` 全未触）；不改变历史 AMOS / FLARE baseline（`b3c528cc9e20` mean Dice 0.924780 / `a717dacf42d3` 0.926 / `86b0153d0a73` 0.893127）；cache_key 7 字段、6 类医学影像指标、SSE B1-B4 真实完成描述、AMOS 0117 演示口径决策本身均不动；三档文档分工（quickstart / demo-day / cache demo runbook）保持不变。
- **本轮 AGENTS.md / CLAUDE.md 仅追加**：上文 7-09 attempt 2 段保留不动（事实漂移记录仍有效，作为历史快照），新增 2026-07-10 增量段报告真实落地结果。
