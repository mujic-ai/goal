# 30 · 任务拆解（一次做完）

> 用户要求：拆成多任务，**一次性全部做完**。
> 本文档把"做出 v1 全量"切成 **可独立交付的任务包**，给出**依赖关系、并行点、推荐顺序、待确认事项**。
>
> 默认假设：1 个全栈工程师 / 1 套 macOS 环境 / 上面已装好 Codex CLI。
>
> **原型对应文件**：每个阶段画板任务（T11~T19、T20）必须对照 [`AGENTS.md §3.1`](../AGENTS.md) 表格中的原型 jsx + css 实现，差异 ≤ 2px（见 T26 验收）。

---

## 1. 任务总览

```
┌──────────────────────────────────────────────────────────────────────┐
│ 阶段 A · 基础设施 (M0)                                                │
│  T01 项目骨架    T02 SQLite + 迁移   T03 IPC 框架   T04 Pinia + 路由  │
└────────────────────┬─────────────────────────────────────────────────┘
                     │
┌────────────────────▼─────────────────────────────────────────────────┐
│ 阶段 B · 数据 + AI 基础 (M1)                                          │
│  T05 数据模型 repos    T06 LLM SPI + Codex Provider                  │
│  T07 Prompt 模板渲染器 + LUI                                         │
└────────────────────┬─────────────────────────────────────────────────┘
                     │
┌────────────────────▼─────────────────────────────────────────────────┐
│ 阶段 C · Shell 与通用组件 (M2)                                        │
│  T08 Sidebar + Topbar    T09 Copilot 通用组件 + LUI 渲染             │
│  T10 设计令牌迁移 + Geist 字体                                        │
└────────────────────┬─────────────────────────────────────────────────┘
                     │
┌────────────────────▼─────────────────────────────────────────────────┐
│ 阶段 D · 阶段画板（依赖前 5 阶段图谱顺序）(M3)                         │
│  T11 01 Frame    T12 01b Focus     T13 02 Brainstorm                 │
│  T14 02b Generated   T15 02c Requirement Detail                      │
│  T16 03 Decide   T17 04 Architect  T18 05 Storyboard                 │
│  T19 06 Ship                                                         │
└────────────────────┬─────────────────────────────────────────────────┘
                     │
┌────────────────────▼─────────────────────────────────────────────────┐
│ 阶段 E · 收尾 (M4)                                                    │
│  T20 00 Overview   T21 文档生成器   T22 Preflight 校验               │
│  T23 设置页 + 配置项   T24 Seed 数据                                 │
│  T25 打包 DMG    T26 端到端测试 + 验收                               │
└──────────────────────────────────────────────────────────────────────┘
```

> **00 Overview 故意排在最后**：它依赖前面所有阶段的真实数据流，先有数据再做仪表板。

---

## 2. 阶段 A · 基础设施

### T01 · 项目骨架（半天）
- 创建 `atlas/` 仓库；electron-vite 模板初始化。
- TypeScript / ESLint / Prettier / Vitest / Playwright 配置。
- `src/{main,preload,renderer,shared}` 目录骨架。
- 主窗口 1440 × 920，`bg-canvas` 背景。
- `npm run dev` 起得来、空白页有 `Atlas` 字样。

**交付**：可启动的空 Electron 应用 + Vue 3 hello world。

### T02 · SQLite + 迁移（1 天）
- `better-sqlite3` 接入主进程。
- `kysely` 接入；`migrations/` 目录 + runner。
- 实现 [02-data-model.md §3](./02-data-model.md) 全部表。
- 单元测试：跑 0001..0003 迁移成功；插入/查询基础数据。

**交付**：本地 `~/Library/Application Support/Atlas/atlas.db` 自动创建并迁移。

### T03 · IPC 框架（半天）
- `src/shared/ipc-channels.ts` 定义全部通道（先空实现）。
- `preload/index.ts` 用 contextBridge 暴露 `window.atlas.*`。
- 主进程 `ipc:register` 帮助函数（带 zod 校验）。
- 渲染端 `api/` 薄封装。

**交付**：从渲染端能调通一个 `health:ping` 测试通道。

### T04 · Pinia + 路由（半天）
- 安装 Pinia + Vue Router。
- 路由表（[10-shell §5.2](./10-shell-and-copilot.md)）+ 全部 view 占位组件。
- Pinia stores 列出（[01-arch §3.2](./01-architecture.md)）骨架文件。

**交付**：sidebar 上 6 + 1 个阶段链接可点击切换 view 占位页。

---

## 3. 阶段 B · 数据 + AI 基础

### T05 · 数据 repos（1 天）
- 每个表写 repo（`projects / briefs / anchors / nodes / edges / requirements / req_sources / decisions / structure_* / page_* / acceptance_items / attachments / deliverable_docs / preflight_results / config_entries`）。
- 通用 patterns：`upsert / list / get / softDelete / withVersionCheck`。
- IPC handlers：CRUD 通道全部跑通（不带业务校验）。
- 单元测试：每个 repo 至少 3 用例（增、改、查）。

**交付**：可在 DevTools 中通过 `window.atlas.project.create({...})` 写读数据。

### T06 · LLM SPI + Codex Provider（1.5 天）
- `provider.ts` 接口、`registry.ts`、`codex.ts` 实现（[03-llm-spi.md](./03-llm-spi.md) 全文）。
- 子进程 spawn / abort / stdout 解析 / `JsonStreamParser`。
- IPC `llm:stream-*` + `llm:cancel`。
- 测试：mock CLI 子进程做端到端流式。

**交付**：从渲染端能 `window.atlas.llm.streamStart({ template:'_test', vars:{} })` 拿到 chunk 流。

### T07 · Prompt 模板 + LUI 套件（1 天）
- `src/main/prompt/render.ts` mustache 渲染器。
- 内置全部模板文件（[04-prompt-templates.md §2](./04-prompt-templates.md)）。
- `apply-ops` IPC：把 `writeOps[]` 路由到对应 repo（事务）。
- LUI 组件：`<AiSuggestion> <SelectionBadge> <ContextBar>`（[10-shell §4](./10-shell-and-copilot.md)）。

**交付**：在任意 view 测试调一个模板 → 流式渲染建议卡 → 采纳后写入 DB。

---

## 4. 阶段 C · Shell 与通用

### T08 · Sidebar + Topbar（1 天）
- `<Sidebar>`：rail-head / rail-project / 6+1 阶段时间线 / rail-foot。
- `<Topbar>`：kicker / title / sub / actions slot。
- `useShell` store + `useAutoSave` composable + `progressService`（按 [10-shell §2.3](./10-shell-and-copilot.md) 计算进度）。
- 路由切换时 sidebar active 同步。

**交付**：sidebar 与原型 1:1 视觉；时间机器/搜索按钮占位。

### T09 · Copilot 通用（1 天）
- `<Copilot>` 完整套件（header / context / message list / input）。
- `useCopilot` store：消息流式追加、suggestion writeOps 调用、selection badge。
- `<MessageList>` 虚拟滚动（vue-virtual-scroller）。
- 每阶段差异化的 contextLine / quickActions 由各 store 在 mount 时调用 `copilot.boot(stageId)`。

**交付**：在任一 view 跑通 Copilot 完整链路。

### T10 · 设计令牌 + Geist（半天）
- 把原型 `tokens.css / app.css / screens/*.css` 复制到 `renderer/styles/`。
- 引入 Geist woff2 到 `renderer/assets/fonts/`，本地加载（不走 Google Fonts）。
- 视觉对照原型截图调整像素差。

**交付**：所有静态样式与原型一致；字体本地化。

---

## 5. 阶段 D · 阶段画板

> 顺序：**01 → 02 → 02b → 02c → 03 → 04 → 05 → 06**。每个阶段独立交付。
> 不能跳过先做后面阶段（数据依赖）。

### T11 · 01 Frame（1 天）
- `<FrameView>` + `<FrameEditor>`（tiptap + 自定义 mark）+ `<CaseAnchorList>` + `<FrameFootBar>`。
- IPC：`frame:save-brief` / `frame:extract-anchors`（调 `frame/extract-anchors` 模板）。
- Copilot 启动消息 + 建议卡。
- 推进 02 校验。

### T12 · 01b Focus（半天）
- `<FrameFocusView>` 隐藏 Copilot；4 张 case-card；toolbar；foot bar。
- Esc 返回。

### T13 · 02 Brainstorm（2 天）
- `<BrainstormCanvas>` 用 vue-flow 自定义 6 列 lane + 8 类节点 + 自定义 sankey edge。
- 拖拽限制（仅 Y 方向 / 跨列对话框）。
- `<OutputDock> <RuleCard> <Minimap>` 浮动。
- IPC：`bs:upsert-node / bs:upsert-edge / bs:list-graph`。
- Copilot：`cluster-suggest / strong-conclusion / weak-conclusion`。

### T14 · 02b Generated（1 天）
- `<GeneratedOutputView>`：`<ObjectiveTreePanel> <OutputAside>`。
- 进入页面调 `bs:generate-outputs`（主进程聚合，不写库）。
- 锁定输出 → drafts 落库。

### T15 · 02c Requirement Detail（1.5 天）
- `<RequirementDetailView>` 三栏：来源列表 / PRD 编辑器 / 侧栏。
- 字段 onBlur 防抖保存。
- 验收 checkbox / 附件 add（外链 + 文件路径选择）。
- Copilot：`prd-fill / acceptance-suggest`。
- 推进 03 校验。

### T16 · 03 Decide（1.5 天）
- `<DecideView>`：toolbar / 矩阵 / bundle 面板 / outputs 区。
- 卡片拖拽 → `imp/urg` 写库；method 切换。
- `锁定合同`：drafts → REQ + decisions 派生 + `lock-contract-句式` 模板调用。
- Copilot：`shared-source-detect / matrix-place`。

### T17 · 04 Architect（1.5 天）
- `<ArchitectView>` vue-flow + 5 类自定义节点 + 自定义边 + 5 chip palette。
- 自动布局（dagre）。
- IPC：`arch:upsert-* / arch:autogen-from-contract`。
- Copilot：`from-contract / trace-check`。

### T18 · 05 Storyboard（2 天）
- `<StoryboardView>` 左右两栏；vue-flow 6 类节点 + lane 配色边。
- 5 个内置 mini UI Vue 组件（OrderDetail / CancelRule / Submitting / Success / Blocked）。
- 选中页面持久化 + Copilot selection badge 联动。
- IPC：`sb:upsert-* / sb:select-page`。
- Copilot：`three-state / branch-fill / selected-page`。

### T19 · 06 Ship（1.5 天）
- `<ShipView>`：ready bar / tab / preview / outline。
- markdown-it + shiki 渲染。
- live-edit 标记。
- 文档与 preflight 接入（依赖 T21 / T22 完成接口；本任务先消费空数据接好链路）。

---

## 6. 阶段 E · 收尾

### T20 · 00 Overview（1 天）
- `<OverviewView>` 4 卡 strip + 星座图（vue-flow + 自绘 SVG path）+ blocker list + destination card。
- IPC `overview:summary` 聚合。
- Copilot 默认状态总结。

### T21 · 文档生成器（1.5 天）
- `src/main/doc/{contract, graph, acceptance}.ts`。
- 7 章节模板 + 幂等性保证。
- IPC `doc:generate-*`。
- 测试：seed 项目跑一遍生成，对比黄金 fixture。

### T22 · Preflight（1 天）
- 7 条规则 SQL/逻辑 + runner。
- IPC `preflight:run`。
- 接到 06 outline 与 各阶段推进按钮校验。

### T23 · 设置页（1 天）
- 路由 `/settings`，标签页：LLM / Prompt / 存储 / 编辑 / 交付 / 外观。
- 配置写 `config_entries` 表。
- LLM 标签页：探测 codex CLI 路径、模型参数、Provider 切换（v1 仅 codex）。
- Prompt 标签页：树形 + Monaco lite 编辑器。

### T24 · Seed 数据（半天）
- `src/main/seed/reservation-v2.ts` 写入完整 6 阶段数据（按 [02-data-model §8](./02-data-model.md)）。
- 设置页"重置示例项目"。

### T25 · 打包（半天）
- `electron-builder.yml` 配 macOS dmg + arm64。
- 验证打包后能启动；Codex CLI 路径仍可探测。

### T26 · 端到端 + 验收（1.5 天）
- Playwright 用例：从空项目 → 走完 6 阶段 → 06 导出 zip → 解压验证内容。
- 视觉验收：与原型截图比对（可用 Playwright `expect.toHaveScreenshot()`）。
- 性能：启动 ≤ 2s、阶段切换 ≤ 150ms（[00-prd §5.2](./00-prd.md)）。
- 修 bug 列表 → 提交 v1。

---

## 7. 依赖矩阵

| 任务 | 强依赖 |
|---|---|
| T01 | — |
| T02 | T01 |
| T03 | T01 |
| T04 | T01 |
| T05 | T02, T03 |
| T06 | T03 |
| T07 | T06, T05 |
| T08 | T04, T05 |
| T09 | T07, T08 |
| T10 | T01 |
| T11 | T05, T07, T08, T09, T10 |
| T12 | T11 |
| T13 | T11（数据模型） |
| T14 | T13 |
| T15 | T14 |
| T16 | T15 |
| T17 | T16 |
| T18 | T17 |
| T19 | T18 |
| T20 | T19（最后做） |
| T21 | T19 |
| T22 | T19 |
| T23 | T05, T07 |
| T24 | T05 |
| T25 | T19, T20, T21, T22, T23, T24 |
| T26 | T25 |

---

## 8. 推荐顺序与并行点

**关键路径**（最长链）：
T01 → T02 → T05 → T07 → T09 → T11 → T13 → T14 → T15 → T16 → T17 → T18 → T19 → T21+T22 → T20 → T25 → T26

**可并行**：
- T03 / T04 / T10 与 T02 并行。
- T06 与 T05 并行。
- T08 与 T09 并行（前者样式占多，后者交互占多）。
- T21 / T22 / T23 / T24 在 T19 完成后并行。

**单人节奏估算**：约 **20-25 个工作日** 出 v1（包含调试 / 视觉对齐 / 测试）。

---

## 9. 待确认事项（所有 `[提议默认]` 集中清单）

> 这是用户后续可一句话推翻的事项汇总。

| 编号 | 事项 | 提议默认 | 影响 |
|---|---|---|---|
| Q1 | Codex CLI 是哪个？ | OpenAI 官方 `@openai/codex` | 子进程参数与 `--json-output` 假设 |
| Q2 | Codex CLI 调用模式 | `exec --quiet --json-output -`（stdin/stdout 流式） | LLM SPI 实现 |
| Q3 | 后端宿主 | Electron 主进程内 Node + better-sqlite3，无外部服务 | 全栈拓扑 |
| Q4 | 图引擎 | vue-flow 统一 02 / 04 / 05 / 00；03 absolute 卡片 | 工程量 |
| Q5 | 打包目标 | macOS DMG（arm64 优先）v1；win/linux 留 v2 | 打包脚本与签名策略 |
| Q6 | 多项目支持 | 是（Sidebar 项目切换 + projects 表） | schema |
| Q7 | 主题 | 仅暗色 | 跳过亮色实现 |
| Q8 | 多 flow per project（05） | v1 仅 single flow | flow_id 列预留但不用 |
| Q9 | mini UI 渲染 | v1 文字描述 + 5 个内置 Vue 组件；v2 让 LLM 输出 HTML 用 iframe sandbox | LLM 模板与节点卡 |
| Q10 | 应用菜单/快捷键 | ⌘O / ⌘1..⌘6 / Esc / N / ⌘S / ⌘K(占位) | 菜单 native 项 |
| Q11 | 历史草稿 / 时间机器 | 占位；v2 做版本快照 | UI 与表设计 |
| Q12 | 导入 PRD / 导出 OpenAPI / 推 GitHub | 占位 | 不影响主链路 |
| Q13 | 1:1 视觉还原 | 是（包括连线粗细按权重、所有动效） | 验收标准 |
| Q14 | 三个交付文档 schema | 暂按原型示例锁定，留 schema 版本号便于演进 | 文档生成器 |
| Q15 | Codex 模型参数（model/temperature/max_tokens） | 透传，不限定 | 设置页字段 |
| Q16 | 视觉差异容忍度 | ≤ 2px | 验收 |

---

## 10. 我接下来还想问的（影响实现细节但目前没卡住）

1. **Codex CLI 的真实调用接口**：是 `codex exec --quiet --json-output -` 还是别的？如果实际是 `codex chat --stream` 之类，请给一行示例命令，我会同步更新 `03-llm-spi.md` 中的 [Q1 / Q2]。
2. **是否要做应用菜单 native（File / Edit / View / Help）**：v1 简化只有窗口标题栏 + 我们自己的 Sidebar 行不行？
3. **`auto-saved · 14:22` 文案区的"Yutian Tang · Owner"**：v1 是否就硬写"You · Owner"，还是开放设置项？
4. **Codex CLI 不可用时**：Atlas 是否仍允许用户离线编辑（手动操作所有节点 / 写 PRD），只是 Copilot 灰显？提议**是**。
5. **配置存储位置**：`~/Library/Application Support/Atlas/atlas.db` 之外，是否需要单独 `config.json` 暴露给用户外部编辑？提议**只在 SQLite 里存**。
6. **是否需要导入老项目数据格式**（如从 Notion / 飞书 markdown）？提议 v2 再说。
7. **02 的 brief → M0 自动生成**：把 brief 摘要写入 02 material 列后，是否允许用户在 02 删除 M0？提议允许（但 sidebar 进度会回退）。

回复一句话即可，我会把对应章节同步更新。
