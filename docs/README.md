# Atlas · Clarification Workbench — 文档导航

> 本目录是 **Atlas 桌面工作台** 的设计与实现说明集。所有文档面向"按视觉原型 1:1 实现一个 Electron 单机应用"这件事。
> 视觉原型源代码在 `express-yourself-html/` 下，本目录是它的 **PRD + 架构 + 任务拆解**。
>
> **任何 AI 代理在动手前必须先读根目录 [`AGENTS.md`](../AGENTS.md)**——其中规定了"所有样式与交互必须 1:1 对齐 `express-yourself-html/`"的铁律，以及每份文档对应的原型文件清单。

---

## 阅读路径

| 角色 | 推荐顺序 |
|---|---|
| **PM / 想了解我们要做什么** | `00-prd` → `_appendix-original-spec` → 各阶段模块 |
| **架构师 / 想理解整体技术方案** | `00-prd` → `01-architecture` → `02-data-model` → `03-llm-spi` |
| **前端 / 实现一个阶段** | `00-prd` → `10-shell-and-copilot` → 对应 `1x-stage-xx-*.md` |
| **后端 / DB / IPC** | `01-architecture` → `02-data-model` → `03-llm-spi` |
| **AI / 提示词** | `03-llm-spi` → `04-prompt-templates` |
| **执行 / 拆任务排期** | `30-task-breakdown` |

---

## 文档清单

### 横向（适用于所有阶段）

| 编号 | 文档 | 作用 |
|---|---|---|
| 00 | [00-prd.md](./00-prd.md) | 产品 PRD：定位、范围、非目标、成功标准 |
| 01 | [01-architecture.md](./01-architecture.md) | 技术架构：Electron + Vue3 + SQLite + IPC |
| 02 | [02-data-model.md](./02-data-model.md) | 数据模型 + SQLite schema + 来源链查询 |
| 03 | [03-llm-spi.md](./03-llm-spi.md) | LLM 抽象层 + Codex CLI Provider + Claude Code 预留 |
| 04 | [04-prompt-templates.md](./04-prompt-templates.md) | 提示词模板库 + 输出 schema + LUI 渲染 |

### 模块（一个文件一个模块/阶段）

| 编号 | 文档 | 阶段 | 视觉原型 |
|---|---|---|---|
| 10 | [10-shell-and-copilot.md](./10-shell-and-copilot.md) | 三栏外壳 + AI Copilot 通用设计 | `src/shell.jsx` |
| 11 | [11-stage-00-overview.md](./11-stage-00-overview.md) | 00 全景图 | `screens/overview.jsx` |
| 12 | [12-stage-01-frame.md](./12-stage-01-frame.md) | 01 立目标 + 01b 立案复核 | `screens/frame.jsx` |
| 13 | [13-stage-02-brainstorm.md](./13-stage-02-brainstorm.md) | 02 归纳 + 02b 生成 + 02c 写需求 | `screens/brainstorm.jsx` + `requirement-detail.jsx` |
| 14 | [14-stage-03-decide.md](./14-stage-03-decide.md) | 03 评审锁定 | `screens/decide.jsx` |
| 15 | [15-stage-04-architect.md](./15-stage-04-architect.md) | 04 画结构 | `screens/architect.jsx` |
| 16 | [16-stage-05-storyboard.md](./16-stage-05-storyboard.md) | 05 串动线 | `screens/storyboard.jsx` |
| 17 | [17-stage-06-ship.md](./17-stage-06-ship.md) | 06 交付 | `screens/ship.jsx` |

### 执行

| 编号 | 文档 | 作用 |
|---|---|---|
| 30 | [30-task-breakdown.md](./30-task-breakdown.md) | 拆成多任务、依赖关系、推荐顺序、并行点 |

### 附录

| 文件 | 作用 |
|---|---|
| [_appendix-original-spec.md](./_appendix-original-spec.md) | 原型视觉规范快照（PM 终稿 + 全部 10 画板的逐屏描述） |

---

## 关键约定

### 默认值与待确认项约定
- 凡未由用户明确指定、由本设计采用的默认值，文档内显式标注 **`[提议默认]`**。
- 凡需用户后续拍板的事项，统一汇集在 [30-task-breakdown.md 末尾](./30-task-breakdown.md) 的"待确认事项"。

### 命名约定
- **阶段 ID**：`overview / frame / brainstorm / decide / architect / storyboard / handoff`（与原型 `STAGES` 完全一致）。
- **画板编号**：`00 / 01 / 01b / 02 / 02b / 02c / 03 / 04 / 05 / 06`（10 个画板）。
- **数据对象 ID 前缀**：`M / S / C / G / O / KR / NG / Q / R / D / REQ / P / A / R / S / E`（详见 [02-data-model.md](./02-data-model.md)）。
- **配色变量**：以 `iris / amber / green / rose / teal` 为语义色，全部用 `oklch()`，与原型 `tokens.css` 一致。

### 技术约束（来自用户回答）
1. **Electron 桌面单机应用**，仅适配桌面（1440 × 920 起步），仅 macOS v1 [提议默认]。
2. **个人工作台**：无协作、无权限、无评论。
3. **后端 = Electron 主进程**（Node + better-sqlite3），无外部服务依赖。
4. **前端 = Vue 3 + TypeScript + Pinia + Vue Flow**。
5. **LLM = 本地 Codex CLI**（[`@openai/codex`](https://github.com/openai/codex) [提议默认]，通过子进程调用），SPI 抽象层预留 Claude Code 等其他 Provider。
6. **完全按视觉稿实现**（深色 oklch 配色、Geist 字体、所有动效与连线粗细）。
7. **可配置化**：详见 [00-prd.md](./00-prd.md) 配置项清单。
