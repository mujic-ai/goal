# 10 · Shell 框架 + AI Copilot 通用设计

> **原型对应文件**（实现时样式与交互必须 1:1 对齐，详见根目录 [`AGENTS.md`](../AGENTS.md)）：
> - 结构：`express-yourself-html/src/shell.jsx`
> - 全局样式：`express-yourself-html/styles/app.css`
> - 设计令牌：`express-yourself-html/styles/tokens.css`
>
> 阶段间共用，每个画板都被 `<Shell>` 包裹。

---

## 1. 三栏布局

```
┌───────────────┬─────────────────────────────────────────┬────────────────────┐
│  Sidebar      │  Topbar                                  │  Copilot           │
│  256px        ├─────────────────────────────────────────┤  360px             │
│  (rail)       │  Main Canvas (按当前路由渲染)            │  (按当前阶段渲染)   │
│               │                                          │                    │
└───────────────┴─────────────────────────────────────────┴────────────────────┘
```

CSS Grid：`grid-template-columns: [hideSidebar?0:256px] 1fr [hideCopilot?0:360px]`，与原型 `Shell` 组件一致。

| 属性 | 默认 | 例外 |
|---|---|---|
| `hideSidebar` | false | 全屏专注模式（v2） |
| `hideCopilot` | false | `01b 立案复核` 隐藏 |

---

## 2. Sidebar（左侧）

### 2.1 结构（自上而下）
1. **品牌头 `rail-head`**：`A` 字符 logo + `Atlas` + `Clarify · Hand off` + 搜索按钮。
2. **项目切换 `rail-project`**：`Project` 标签 + 项目名（截断）+ ▾ 展开。点击弹出项目下拉。
3. **阶段时间线 `rail-stages`**：6 个 stage item + 1 个 Overview item。
4. **底部 `rail-foot`**：`Auto-saved · {time}` + 头像 + `Yutian Tang` + Owner pill。

### 2.2 阶段时间线项 `stage-item`
| 元素 | 数据来源 |
|---|---|
| `stage-node` | 已完成显示 ✓；当前显示编号；未完成显示编号 |
| `stage-name` | 中文名 |
| `stage-kicker` | 英文短名 (FRAME / INFER / ...) |
| `stage-progress` | `{progress}%`；阻断时 `{blocked}!` 红色 |
| 类名 | `active`(当前) / `done`(完成或已经过) / `warn`(有阻断) |

数据来源：`stages` 字典表 + `progressService` 实时计算（依据节点完整度、preflight 局部规则）。

### 2.3 进度计算 [提议默认]
| 阶段 | 100% 条件 |
|---|---|
| 01 frame | brief 字数 ≥ 50 + 至少 1 BIG GOAL + 1 BOUNDARY + 1 UNKNOWN |
| 02 brainstorm | 每列至少 1 节点 + 至少 1 条 demand |
| 03 decide | 至少 1 条 requirement 已 lock |
| 04 architect | 全部 REQ 都有 ≥ 1 个 structure_node 绑定 |
| 05 storyboard | 全部 REQ 都有 ≥ 1 个 page_node 绑定 |
| 06 handoff | 3 份 doc 已生成 + preflight 全 pass |

### 2.4 Overview 入口
- 节点用虚线圆 + map 图标；当前态时填充 iris。
- `⌘O` 快捷键直达。

---

## 3. Topbar

```
[KICKER]                                 [ghost button] [button] [primary button]
{Title}
{Subtitle}
```

- `kicker`：`STAGE 02 · INFERENCE` 风格的小写灰色等宽字。
- `title`：阶段标题，h1 大字。
- `sub`：一句话说明这屏只做什么。
- `actions`：3 类按钮固定，详见各阶段文档。
- 推进按钮（primary）的 `disabled` 与 `tooltip` 由对应 stage store 的 `canAdvance` getter 控制。

---

## 4. Copilot（右侧）

### 4.1 通用结构
```
┌─────────────────────────────┐
│ HEADER                      │
│  [avatar]  Atlas · Copilot  │
│            CLAUDE HAIKU ... │
│                       [...] │
├─────────────────────────────┤
│ CONTEXT BAR (脉冲点 + 文字)  │
├─────────────────────────────┤
│ BODY (滚动)                  │
│  msg-ai (头像 + 正文)        │
│  msg-ai (含 ai-suggestion)  │
│  msg-user                    │
│  ...                        │
├─────────────────────────────┤
│ FOOT                        │
│  [quick] [quick] [quick]    │
│  ✦ [输入框] [send]          │
└─────────────────────────────┘
```

### 4.2 核心组件清单

| 组件 | 数据 | 说明 |
|---|---|---|
| `<CopilotHeader>` | provider info + status | 当前模型来自 `llm.info()` |
| `<ContextBar>` | `contextLine` | 由当前阶段 store 提供（"在 **{title}** · ..."） |
| `<MessageList>` | `messages: CopilotMessage[]` | 虚拟滚动 |
| `<UserMessage>` | `body` + 可选 `selectionBadge` | storyboard 的"选中页面徽章" |
| `<AiMessage>` | `body`（流式）+ `suggestion?` | `ai-dot` 在流式中跳动 |
| `<AiSuggestion>` | `{title, tag, body, acceptLabel, ignoreLabel, actions, writeOps}` | LUI 核心卡 |
| `<QuickRow>` | `quickActions: string[]` | 由阶段决定，3-4 个 |
| `<CopilotInput>` | `placeholder` + selection | storyboard 形态自带 selection badge |

### 4.3 LUI 建议卡渲染
- 流式中：title / tag 先出现（`json-partial` event），body 增量追加；按钮先 disabled。
- 完成后：按钮 enabled。
- 「采纳」点击：
  1. UI 立即给出乐观反馈（卡片折叠成"已采纳" 行）。
  2. 主进程执行 `writeOps[]`（事务）。
  3. 视图响应式刷新（Pinia store 收到主进程 `data:changed` 事件后重拉对应实体）。
- 「忽略」点击：仅本地标记（`copilot_messages.suggestion.ignored = true`），不删消息。

### 4.4 Tag 配色

| Tag | 颜色 | 含义 |
|---|---|---|
| CONFIDENT | iris | 强结论，建议采纳 |
| READY | green | 数据齐全可推进 |
| SUGGEST | iris-soft | 中等强度建议 |
| CLARIFY | amber | 需要先回答疑问 |
| WEAK | ink-3 | 弱结论，候选 |
| TRACE | teal | 来源链相关提示 |
| PREFLIGHT | green | 校验类 |
| PROMPT | ink-2 + 等宽 | "下一轮 Prompt" 类 |
| BRANCH | rose-soft | 缺分支 / 异常态 |
| Q* | amber | 待确认问题 |

### 4.5 Storyboard 专属：选中页面上下文
- Copilot 的 ContextBar 与 InputArea 各持一个 `<SelectionBadge>`（图标 + ID + 标题 + REQ + 关闭）。
- 数据来自 `storyboardStore.selectedPageId`，`watch` 同步。
- 每条新发送的用户消息自动附带 selection 元信息，渲染时显式画在气泡顶部。

### 4.6 阶段差异速查

| 阶段 | Header 副标题 | ContextBar 文案 | QuickRow |
|---|---|---|---|
| 00 overview | CLAUDE HAIKU · 项目级洞察 | 在 **全景图** · 我看着所有阶段 | 总结一下进度 / 列出全部风险 / ⏭ 下一步该做什么 |
| 01 frame | CLAUDE HAIKU · 正在听 | 在 **立目标** · 提炼案由与边界 | 帮我润色 / 还缺什么没说 / 我从 PRD 粘贴 |
| 02 brainstorm | 正在归纳关系 | 在 **归纳工作台** · 30 条关系 · 4 类输出 | 建议聚类 / 找弱结论 / 打开结果 |
| 02b generated | 从 02 生成 | **生成视图** · OKR / KR / NG / 需求 | （单行输入框） |
| 02c rd | 从 02b 的 R1 打开 | **R1 · 取消归因细分** · 正在写 PRD | 补验收 / 生成 PRD / 关联附件 |
| 03 decide | 当前：输出复核方法 | **复核 02 输出** · 3 个需求候选 | （以建议卡为主） |
| 04 architect | CLAUDE HAIKU · 看着图 | 在 **画结构** · 8 节点 · 全部绑定需求合同 | 从合同再生成 / 查需求绑定 / 列接口列表 |
| 05 storyboard | FLOW · UI PROTOTYPE | 当前上下文：**P2 · 取消规则页 · REQ-1**。... | 画选中页 UI / 补异常分支 / 生成页面文案 |
| 06 ship | CLAUDE HAIKU · 看着文档 | 在 **交付** · 3 docs · 追溯校验已通过 | ↻ 重生成合同 / 复制 Prompt / ⬇ 下载包 |

---

## 5. 全局状态与样式系统

### 5.1 Pinia 总览（与本节相关）
| Store | 关键 state |
|---|---|
| `useShell` | `currentStage / project / sidebarHidden / copilotHidden` |
| `useCopilot` | `messages[] / streaming / selectionBadge / quickActions / contextLine` |

### 5.2 路由
| 路径 | 组件 | stage |
|---|---|---|
| `/overview` | OverviewView | overview |
| `/frame` | FrameView | frame |
| `/frame/focus` | FrameFocusView | frame |
| `/brainstorm` | BrainstormView | brainstorm |
| `/generated` | GeneratedOutputView | brainstorm |
| `/requirement/:draftId` | RequirementDetailView | brainstorm |
| `/decide` | DecideView | decide |
| `/architect` | ArchitectView | architect |
| `/storyboard` | StoryboardView | storyboard |
| `/ship` | ShipView | handoff |

### 5.3 全局键位 [提议默认]
| 键 | 行为 |
|---|---|
| ⌘O | 跳 overview |
| ⌘1..⌘6 | 跳对应阶段 |
| Esc | 退出全屏/focus 视图 |
| N | 在 02 / 04 / 05 新增节点 |
| ⌘S | 强制立即保存 |
| ⌘K | 唤起命令面板（v2 placeholder） |

### 5.4 设计令牌
- 直接复用 `_appendix-original-spec.md` 中描述的 `tokens.css`。
- 字体：`Geist`（先内置 woff2 到 `renderer/assets/fonts/`），失败回落系统字体。
- 圆角与阴影阶梯一致。

### 5.5 自动保存指示
- `rail-foot` 显示 `Auto-saved · HH:mm`，由 `useAutoSave()` composable 监听各 store 的 dirty 状态，节流 2s 后写盘。
- 手动 ⌘S 强制立即保存并 toast 提示。

---

## 6. 错误与空态

| 场景 | UI |
|---|---|
| 项目为空（首次启动后用户跳过 seed） | Overview 显示"还没有项目，点+创建" |
| Codex CLI 不可用 | Copilot 顶部条变 amber：`AI 未连接 · 配置 Codex CLI` |
| LLM 流式失败 | ai-message 内嵌错误卡 + 重试 |
| 推进被 preflight 阻断 | primary 按钮禁用 + tooltip 列前 3 个阻断项 + Copilot 自动弹 PREFLIGHT 卡 |

---

## 7. 验收清单

- [ ] Sidebar 与原型像素级吻合（间距、字色、节点圆环）。
- [ ] Copilot 流式建议卡能在 200ms 内出现 title，5s 内完整。
- [ ] 切换阶段后 Copilot 历史按 `(project_id, stage)` 分别保留。
- [ ] storyboard 选中页面后，Copilot 顶部和输入框都能看到 selection badge。
- [ ] ⌘O 立刻跳 overview，无延迟。
- [ ] 自动保存指示器时间戳每 2s 内更新。
