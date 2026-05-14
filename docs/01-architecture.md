# 01 · 技术架构

> 配套阅读：[00-prd.md](./00-prd.md)、[02-data-model.md](./02-data-model.md)、[03-llm-spi.md](./03-llm-spi.md)
>
> **原型对应文件**：本文档不直接对齐单一原型文件；但**所有渲染层（`src/renderer/`）的实现仍受根目录 [`AGENTS.md §2`](../AGENTS.md) 的视觉铁律约束**——即所有 UI 组件必须 1:1 对齐 `express-yourself-html/` 中对应模块的样式与交互。
> 主进程（`src/main/`）与 IPC 层不涉及视觉。

---

## 1. 总览

```
┌─────────────────────────────────────────────────────────────────┐
│                     Electron Application                         │
│                                                                  │
│  ┌────────────────────┐  IPC   ┌─────────────────────────────┐  │
│  │  Renderer (Vue 3)  │ <────> │  Main Process (Node)        │  │
│  │                    │        │                             │  │
│  │  - UI / Vue Flow   │        │  - SQLite (better-sqlite3)  │  │
│  │  - Pinia stores    │        │  - File I/O                 │  │
│  │  - LUI 渲染         │        │  - Codex CLI 子进程         │  │
│  │  - 路由(10 画板)    │        │  - Preflight 校验引擎       │  │
│  └────────────────────┘        │  - 文档生成器 (Markdown)    │  │
│         ▲                       │  - LLM SPI Registry         │  │
│         │ Preload Bridge        └─────────────────────────────┘  │
│         │ (contextBridge,                  │                     │
│         │  ipcRenderer 暴露)               │                     │
│         │                                  ▼                     │
│         │                       ┌─────────────────────┐          │
│         │                       │  ~/Library/.../     │          │
│         │                       │  atlas.db (SQLite)  │          │
│         │                       │  attachments/       │          │
│         │                       │  exports/           │          │
│         │                       └─────────────────────┘          │
│                                                                  │
│                                          │ child_process         │
│                                          ▼                       │
│                              ┌──────────────────────┐            │
│                              │  Codex CLI (本地)     │            │
│                              │  (或其他 LLMProvider) │            │
│                              └──────────────────────┘            │
└─────────────────────────────────────────────────────────────────┘
```

---

## 2. 技术栈

| 层 | 选型 | 理由 |
|---|---|---|
| App 容器 | **Electron 30+** | 桌面跨平台、Node + Chromium |
| 构建 | **electron-vite** | 快速 HMR、Vite 体验、官方推荐 |
| 主进程 | **Node 20 + TypeScript** | 与 Electron 同源 |
| 渲染进程 | **Vue 3 + TypeScript + Composition API** | 用户指定 |
| 状态管理 | **Pinia** | 用户指定 |
| 路由 | **Vue Router 4**（历史模式 hash） | 10 个画板互跳 |
| 图引擎 | **@vue-flow/core** + 自定义节点/边 | 用户指定，统一 02/04/05/00 |
| 数据库 | **better-sqlite3**（同步、嵌入式） | 主进程内最快、无服务、ACID |
| Schema 迁移 | **kysely** + 手写 migration 文件 | 类型安全 query builder + 显式迁移 |
| Markdown 渲染 | **markdown-it** + **shiki**（代码高亮） | 06 实现合同预览 |
| Markdown 生成 | 模板字符串 + handlebars 兼容轻量层 | 06 自动拼装文档 |
| 子进程 | Node `node:child_process` `spawn` | 调 Codex CLI |
| 流式 | 主→渲染：自定义 `IpcStream`（基于 `ipcMain.handle` + 多次 `send` 推送 chunk） | LLM streaming |
| 测试 | **Vitest**（单元）+ **Playwright**（端到端） | 标准 |
| 打包 | **electron-builder** | DMG，v1 仅 macOS [提议默认] |
| Lint / Format | ESLint + Prettier | 标准 |

---

## 3. 进程模型与目录结构

### 3.1 三进程职责
| 进程 | 职责 | 不做 |
|---|---|---|
| **Main** | 启动窗口、SQLite、文件、子进程、preflight、文档生成、LLM SPI | 不渲染 UI、不做业务校验之外的 UI 状态 |
| **Renderer** | UI、状态、Vue Flow、LUI、用户输入 | 不直接读 SQLite、不直接 spawn 子进程 |
| **Preload** | `contextBridge` 暴露受控 API（白名单） | 不写业务逻辑 |

### 3.2 仓库目录
```
atlas/                              # Electron 应用根
├── package.json
├── electron.vite.config.ts
├── tsconfig.json
├── electron-builder.yml
├── src/
│   ├── main/                       # 主进程
│   │   ├── index.ts                # 入口
│   │   ├── window.ts               # BrowserWindow 创建
│   │   ├── ipc/                    # IPC handler 注册
│   │   │   ├── project.ts
│   │   │   ├── stage.ts
│   │   │   ├── llm.ts
│   │   │   ├── doc.ts
│   │   │   └── preflight.ts
│   │   ├── db/                     # SQLite 层
│   │   │   ├── connection.ts
│   │   │   ├── migrations/
│   │   │   └── repos/              # 每个实体一个 repo
│   │   ├── llm/                    # LLM SPI
│   │   │   ├── provider.ts         # interface LLMProvider
│   │   │   ├── codex.ts            # Codex CLI 实现
│   │   │   └── registry.ts
│   │   ├── doc/                    # 文档生成器
│   │   │   ├── implementation-contract.ts
│   │   │   ├── graph-document.ts
│   │   │   └── acceptance-checklist.ts
│   │   ├── preflight/
│   │   │   ├── rules.ts            # 7 条规则
│   │   │   └── runner.ts
│   │   └── seed/                   # 首次启动样例数据
│   │       └── reservation-v2.ts
│   ├── preload/
│   │   └── index.ts                # contextBridge.exposeInMainWorld('atlas', {...})
│   ├── renderer/                   # Vue 3
│   │   ├── index.html
│   │   ├── main.ts
│   │   ├── App.vue
│   │   ├── router.ts
│   │   ├── stores/                 # Pinia
│   │   │   ├── project.ts
│   │   │   ├── frame.ts
│   │   │   ├── brainstorm.ts
│   │   │   ├── decide.ts
│   │   │   ├── architect.ts
│   │   │   ├── storyboard.ts
│   │   │   ├── ship.ts
│   │   │   ├── overview.ts
│   │   │   └── copilot.ts          # LUI 状态：消息/建议卡/上下文
│   │   ├── components/
│   │   │   ├── shell/              # Sidebar / Topbar / Copilot 通用
│   │   │   ├── lui/                # 建议卡 / 消息泡 / 快捷指令
│   │   │   └── flow-nodes/         # vue-flow 自定义节点（按阶段）
│   │   ├── views/                  # 10 个画板
│   │   │   ├── OverviewView.vue
│   │   │   ├── FrameView.vue
│   │   │   ├── FrameFocusView.vue
│   │   │   ├── BrainstormView.vue
│   │   │   ├── GeneratedOutputView.vue
│   │   │   ├── RequirementDetailView.vue
│   │   │   ├── DecideView.vue
│   │   │   ├── ArchitectView.vue
│   │   │   ├── StoryboardView.vue
│   │   │   └── ShipView.vue
│   │   ├── styles/
│   │   │   ├── tokens.css          # 直接迁移自原型
│   │   │   ├── app.css
│   │   │   └── screens/            # 每阶段 css
│   │   └── api/                    # 调 window.atlas.* 的薄封装
│   │       ├── project.ts
│   │       └── llm.ts
│   └── shared/                     # 主/渲染共用类型
│       ├── ipc-channels.ts
│       ├── types/
│       │   ├── project.ts
│       │   ├── stage.ts
│       │   ├── node.ts
│       │   └── llm.ts
│       └── constants.ts
└── tests/
    ├── unit/
    └── e2e/
```

---

## 4. IPC 通信契约

### 4.1 命名约定
- 通道名：`{domain}:{action}`，例：`project:list`、`llm:stream-start`、`doc:generate-contract`。
- 全部用 `ipcMain.handle` + `ipcRenderer.invoke`（Promise 模型）。
- LLM 流式专门走 `llm:stream-chunk` event 推送 + `llm:stream-end`。
- 类型在 `src/shared/ipc-channels.ts` 集中声明，主/渲染共用，零字符串拼接。

### 4.2 通道清单（节选，完整在 `shared/ipc-channels.ts`）

| 通道 | 方向 | 入参 | 返回 |
|---|---|---|---|
| `project:list` | R→M | — | `Project[]` |
| `project:create` | R→M | `{ name }` | `Project` |
| `project:open` | R→M | `{ id }` | `ProjectFull` |
| `frame:save-brief` | R→M | `{ projectId, body }` | `{ savedAt }` |
| `frame:extract-anchors` | R→M | `{ projectId, body }` | `Anchor[]`（AI 同步） |
| `bs:upsert-node` | R→M | `Node` | `Node` |
| `bs:upsert-edge` | R→M | `Edge` | `Edge` |
| `bs:generate-outputs` | R→M | `{ projectId }` | `{ objectives, krs, ngs, requirements }` |
| `decide:lock-requirements` | R→M | `{ projectId, locked }` | `Requirement[]` |
| `arch:upsert-node` / `arch:upsert-edge` | R→M | `StructureNode` / `StructureEdge` | 同形 |
| `arch:autogen-from-contract` | R→M | `{ projectId }` | `{ nodes, edges }` |
| `sb:upsert-node` / `sb:upsert-edge` | R→M | `PageNode` / `FlowEdge` | 同形 |
| `doc:generate-contract` | R→M | `{ projectId }` | `{ markdown, outline }` |
| `doc:generate-graph` | R→M | `{ projectId }` | `GraphDocV2` |
| `doc:generate-acceptance` | R→M | `{ projectId }` | `{ markdown, items }` |
| `preflight:run` | R→M | `{ projectId }` | `PreflightReport` |
| `llm:stream-start` | R→M | `{ requestId, template, vars }` | `void` |
| `llm:stream-chunk` | M→R | `{ requestId, delta }` | event |
| `llm:stream-end` | M→R | `{ requestId, full, error? }` | event |
| `llm:cancel` | R→M | `{ requestId }` | `void` |
| `config:get` / `config:set` | R→M | `{ key, value? }` | `Value` |
| `attach:add` | R→M | `{ projectId, file }` | `Attachment` |

### 4.3 安全
- `webPreferences`: `contextIsolation: true`、`nodeIntegration: false`、`sandbox: true`。
- Preload 暴露白名单 API，不暴露 `ipcRenderer` 原始对象。
- 所有 IPC 入参在主进程二次校验（zod schema）。
- 文件路径校验，禁止越界读取项目目录之外。

---

## 5. 数据流

### 5.1 写路径（用户编辑 → 持久化）
```
用户在 02 拖拽节点
  └─► Vue Flow 触发 onNodeDragStop
      └─► Pinia action: updateNodePosition
          └─► window.atlas.bs.upsertNode({ id, x, y })
              └─► IPC bs:upsert-node
                  └─► main: validate → repo.upsert → return updated
                      └─► Pinia 同步本地、触发反应式 UI
```

### 5.2 AI 流式
```
用户点击建议「建议聚类」
  └─► copilot store: startStream(template='02.cluster-suggest', vars)
      └─► window.atlas.llm.streamStart({ requestId, template, vars })
          └─► main: 渲染提示词 → spawn codex --quiet ...
              └─► child stdout chunk → ipcMain.send('llm:stream-chunk', ...)
                  └─► renderer: copilot store 接收并增量解析 LUI JSON
                      └─► UI 渐进出现建议卡 (suggestion stream pattern)
```

### 5.3 推进路径（阶段推进 + 校验）
```
用户在 03 点「锁定合同」
  └─► decide store: lockRequirements
      └─► IPC decide:lock-requirements (主进程 transaction)
          └─► repo: write REQ + 共享来源 + 解锁阶段 04
              └─► return { requirements, openedStage: 'architect' }
                  └─► router.push('/architect')
```

### 5.4 推进守卫
- 每个"推进到下一阶段"按钮在 store action 内先调 `preflight:check-stage(stageId)`，主进程返回 `ok | warnings | blockers`：
  - `ok` → 直接推进。
  - `warnings` → 弹出 LUI 提示，可继续。
  - `blockers` → 禁用按钮 + LUI 列出阻断项 + 跳转锚点。

---

## 6. 关键库版本约束

| 库 | 最低版本 | 备注 |
|---|---|---|
| electron | 30.x | contextBridge 稳定 |
| vue | 3.4+ | `<script setup>` 必备 |
| pinia | 2.1+ | composition store |
| @vue-flow/core | 1.40+ | 自定义节点 + edge handle 稳定 |
| @vue-flow/background, controls, minimap | 同上 | minimap 用于 02 |
| better-sqlite3 | 11.x | Node 20 兼容 |
| kysely | 0.27+ | TS 类型推导 |
| markdown-it | 14.x | |
| shiki | 1.x | 代码块高亮 |
| zod | 3.x | IPC 入参校验 |

---

## 7. 启动序列

```
1. main: app.whenReady
2. main: 初始化 SQLite（如不存在则新建 + 跑 migrations + seed 默认项目）
3. main: 探测 Codex CLI 路径（PATH 中找 `codex`，找不到弹窗提示）
4. main: 注册全部 IPC handler
5. main: createWindow → 加载 renderer
6. renderer: App.vue → 拉 project list → 默认打开最近项目 → router.push('/overview')
7. renderer: copilot store 订阅 llm:stream-* 事件
```

---

## 8. 错误处理与日志

- **统一错误类型**：`AtlasError` 含 `code / message / cause / hints[]`，IPC 抛出时保留原始 stack。
- **日志**：主进程用 `electron-log`，分级（debug/info/warn/error），落 `~/Library/Logs/Atlas/main.log`。
- **崩溃报告**：v1 仅本地日志，v2 可选 Sentry。
- **Codex CLI 错误**：超时（默认 120s）、非 0 退出、stdout JSON 解析失败 → 在 Copilot 的消息流中以 `msg-ai error` 形式呈现，附"重试 / 看日志"按钮。

---

## 9. 性能要点

| 关注点 | 策略 |
|---|---|
| SQLite 读 | 全部走 prepared statement，repo 层缓存 statement |
| 大量节点（02 桑基 100+ 节点） | Vue Flow 默认即可；超过 300 节点开启虚拟化 (v2) |
| Markdown 实时预览 | 增量解析 + Web Worker（v2 视情况） |
| AI 流式 | chunk 用 requestAnimationFrame 批量提交到 Pinia，避免每个 token 一次响应 |
| 启动 | preload 中先 `prepare` 主窗口背景色为 `--bg-canvas`，避免白屏闪烁 |

---

## 10. 打包与发布

- v1：`electron-builder` 出 macOS DMG（universal 或先 arm64）[提议默认]。
- 不签名（个人使用）；首次打开提示"打开方式 → 仍要打开"。
- 版本号 SemVer。
- v2：win nsis、linux AppImage、自动更新（`electron-updater`）。
