# 00 · Atlas 产品 PRD（任务描述）

> 本文档定义"我们要做什么"。技术怎么做请看 [01-architecture.md](./01-architecture.md)。
> 视觉细节以 `_appendix-original-spec.md` + 各阶段模块文档为准。
>
> **原型对应文件**：本 PRD 覆盖范围 = 全部 10 画板。逐屏对应文件清单见根目录 [`AGENTS.md §3`](../AGENTS.md)。
> 实现时**所有 UI 必须 1:1 对齐 `express-yourself-html/`**，差异容忍 ≤ 2px（详见 §5.2）。

---

## 1. 一句话定位

**Atlas 是一个 AI 副驾常驻的 6 阶段需求澄清桌面工作台**，把模糊想法逐级澄清成 AI 可直接实现的"实现合同 + 验收清单 + 下一轮 Prompt"，所有下游产物都能反查到最初的材料来源。

形态：**Electron 单机桌面应用，本地 SQLite 存储，本地 Codex CLI 提供 AI 能力。**

---

## 2. 目标用户与场景

### 2.1 用户
- **个人 PM / 个人独立开发者 / 单兵作战的产品负责人**。无协作、无团队、无审批流。

### 2.2 典型场景
1. **从一句话开始**：用户脑海里只有"我想做 v2 的取消策略"，把它丢进 01 写作框。
2. **抽证据归纳**：在 02 桑基工作台逐步丢材料、归类、命名目标，让 AI 协助把零散信息编织成 OKR + 需求草案。
3. **细化与评审**：02b/02c 写需求 PRD；03 用矩阵复核优先级，锁定 REQ。
4. **画结构与动线**：04 把 REQ 落到表/服务/接口/规则/事件；05 把 REQ 落到页面/动作/请求/条件/状态。
5. **导出给 AI**：06 自动拼出 3 份交付文档 + 下一轮 Prompt，丢给 Codex/Claude Code/Cursor 去实现。

---

## 3. 范围概览

### 3.1 必做（v1 全量）
- 完整复刻视觉原型上 **10 个画板**：
  - `00 全景图`、`01 立目标`、`01b 立案复核`、`02 归纳工作台`、`02b 生成结果`、`02c 写需求`、`03 评审锁定`、`04 画结构`、`05 串动线`、`06 交付`。
- **AI Copilot 在每个阶段定制化呈现**（按当前阶段注入提示词、按当前阶段渲染建议卡）。
- **本地持久化**：所有项目、节点、关系、来源链、PRD 草案、配置、对话历史进 SQLite。
- **多项目支持** [提议默认]：左侧 Sidebar 项目切换。
- **6 阶段全打通**：每个阶段的"推进"按钮真实校验来源完整性后写入下游。
- **3 份交付文档生成**：`implementation-contract.md` / `graph-document.json` / `acceptance-checklist.md`，由前 5 阶段图谱聚合而成。
- **Preflight 校验**：06 的 7 项校验真实跑（每条 REQ 是否前后端绑定、动线请求签名是否对齐结构等）。
- **设置页**：LLM Provider 选择、Codex CLI 路径、提示词模板、外观、文档章节配置、preflight 规则开关。
- **设计语言**：完全 1:1 视觉还原（oklch 配色、Geist 字体、所有连线/动画）。

### 3.2 占位（v1 留入口，逻辑暂不实现）
- **导入 PRD**（01 写作页 + Topbar 按钮）：UI 在，点击提示"待实现"。
- **导出 OpenAPI**（04 Topbar）：占位。
- **推 GitHub**（06 Topbar）：占位。
- **历史草稿 / 时间机器**（多处出现）：占位，仅显示当前自动保存时间。

### 3.3 v2+ 演进
- **HTML+CSS 渲染的 Mini UI 预览**：05 storyboard 中节点卡现在是文字描述，v2 让 AI 真生成 HTML 渲染。
- **真实的"导入 PRD / 导出 OpenAPI / 推 GitHub"**。
- **时间机器**：版本对比与回退。
- **多 LLM Provider**：通过 SPI 接 Claude Code、本地 Ollama 等。
- **跨平台打包**：Windows / Linux。
- **提示词模板市场**：用户分享/导入模板。

---

## 4. 非目标（明确不做）

| 不做 | 原因 |
|---|---|
| 多人协作 / 评论 / 权限 | 个人工作台 |
| 团队空间 / 组织管理 | 个人工作台 |
| 移动端 / 平板适配 | 仅桌面 |
| 浏览器 Web 部署 | Electron 单机 |
| 真实业务系统接入（订单/支付） | 示例数据是 demo 形态 |
| 后端微服务架构 | 主进程内 Node + SQLite 即可 |
| 用户体系 / SSO / 账户 | 单机本地 |
| 实时协作 OT/CRDT | 不涉及 |
| AI 训练 / 模型微调 | 只调用现成 LLM CLI |

---

## 5. 成功标准

### 5.1 完成度
- **10/10 画板**全部按视觉稿可见、可点击、有真实数据流。
- **3 份交付文档**能从一个新建的空项目走完 6 阶段后真实生成。
- **Preflight 7 项校验**全部生效（任一不通过禁止导出）。
- **AI Copilot** 在每个阶段都有真实 Codex CLI 调用 + LUI 建议卡渲染。

### 5.2 质量
- 启动到看到主界面 ≤ **2s**（冷启动）。
- 切换阶段（10 个画板互跳）≤ **150ms**。
- 单次 AI 提示流式首字 ≤ **3s**（取决于 Codex CLI 本身）。
- SQLite 单项目最大节点数 ≥ **5000**（02 桑基 + 04 结构 + 05 动线节点合计）不卡顿。
- 视觉差异（与原型截图）≤ 像素级偏差 **2px**（按视觉稿 1:1 实现）。

### 5.3 可演进
- 新增一个 LLM Provider 仅需实现 [03-llm-spi.md](./03-llm-spi.md) 的 `LLMProvider` 接口，无需改任何阶段代码。
- 新增一个阶段画板仅需新增对应 Vue 组件 + Pinia store + 提示词模板，Shell 自动接管布局。
- 修改 PRD 字段、preflight 规则、文档章节结构通过设置页热更新（v1 至少做到改后下次启动生效）。

---

## 6. 配置化范围

| 配置项 | 默认 | 设置入口 |
|---|---|---|
| LLM Provider | `codex` [提议默认] | 设置 / LLM |
| Codex CLI 可执行路径 | 自动探测 `which codex` | 设置 / LLM |
| Codex 模型参数（model / temperature / max_tokens） | 默认透传 | 设置 / LLM |
| 提示词模板（按阶段） | 内置 [04-prompt-templates.md](./04-prompt-templates.md) | 设置 / Prompt |
| 数据库路径 | `~/Library/Application Support/Atlas/atlas.db` | 设置 / 存储 |
| 自动保存间隔 | 2s | 设置 / 编辑 |
| Preflight 规则开关（7 项） | 全开 | 设置 / 交付 |
| 实现合同章节启用 | 全 7 章 | 设置 / 交付 |
| 主题（暗色） | 暗色（仅一种）[提议默认] | 设置 / 外观 |
| 字体回退 | Geist → 系统 | 设置 / 外观 |
| 桑基连线显示阈值 | weight ≥ 4 | 设置 / 工作台 |

---

## 7. 数据对象层级

详见 [02-data-model.md](./02-data-model.md)。一图概览：

```
Project
└── Stage (6 个固定阶段实例)
    ├── 01 Frame
    │   ├── Brief (项目立意全文)
    │   ├── BigGoal / Boundary / Unknown 案由锚点
    ├── 02 Brainstorm
    │   ├── Material / Scene / Constraint
    │   ├── Cluster / Objective / KR / NG
    │   ├── Requirement (草案，含状态)
    │   ├── Edge (Sankey 关系)
    ├── 03 Decide
    │   ├── ReviewMatrix (4 套象限的位置 + 锁定结论)
    │   ├── REQ-N (锁定后的需求合同 + 共享来源映射)
    ├── 04 Architect
    │   ├── StructureNode (table/service/api/event/rule)
    │   ├── StructureEdge
    │   └── REQ ↔ StructureNode 绑定
    ├── 05 Storyboard
    │   ├── PageNode (page/action/request/condition/state)
    │   ├── FlowEdge
    │   └── REQ ↔ PageNode 绑定
    └── 06 Ship
        ├── DeliverableDoc × 3
        ├── PreflightResult
        └── PromptTemplate (下一轮)

CopilotMessage (按 stage_id + project_id 索引)
ConfigEntry (键值对)
```

---

## 8. 与视觉原型的关系

| 视觉原型层 | PRD 层处理 |
|---|---|
| 10 个画板的 React/JSX 组件 | 1:1 用 Vue 3 SFC 重写，类名/样式直接复用 |
| `tokens.css` / `app.css` / 各阶段 css | 直接复用，仅做 vue + scoped 适配 |
| 示例数据（OKR_TREE / BS_NODE_DATA / FLOW_NODES 等） | 转为 SQLite seed，用户首次启动自动导入"取消策略 v2"示例项目 |
| `design-canvas.jsx` Figma 风格画板壳 | **不需要**。Atlas 实际跑起来是真应用，不是 Figma 画板。设计稿用于对照。 |
| `STAGES` 元数据 | 进 SQLite 固定字典表，不可变 |

---

## 9. 上下游依赖

- 用户本地必须装好 **Codex CLI**（或在设置页配置可执行路径）。
- 用户机器需 **macOS 12+**（v1 仅 macOS [提议默认]）。
- 出 v1 不需要任何云服务、注册账号、订阅。
