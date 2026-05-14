# 16 · 阶段 05 · 串动线（Storyboard）

> **原型对应文件**（实现时样式与交互必须 1:1 对齐，详见根目录 [`AGENTS.md`](../AGENTS.md)）：
> - 结构：`express-yourself-html/src/screens/storyboard.jsx`（含 5 个 mini UI 子组件 `MiniOrderDetail` / `MiniCancelRule` / `MiniSubmitting` / `MiniSuccess` / `MiniBlocked`）
> - 样式：`express-yourself-html/styles/screens/storyboard.css`
>
> 路由：`/storyboard`。视图：`renderer/views/StoryboardView.vue`。
> 关联表：`page_nodes`、`flow_edges`、`page_req_bindings`。

---

## 1. 阶段一句话

把同一批 REQ 串成**前端页面动线**：页面、动作、请求、条件、状态全部绑定 REQ + 决策来源；同时承载"选中页面 → AI 画三态原型"。

---

## 2. 输入 / 输出

| 输入 | 输出 |
|---|---|
| `requirements`（已锁定） | `page_nodes` × N |
| `structure_nodes`（API kind） | `flow_edges` × N |
| 选中页面 selection 上下文 | `page_req_bindings` × N |
| AI `storyboard/three-state` 输出 | `page_nodes.mini_ui`（v1 文字 / v2 HTML） |

---

## 3. 主区结构

```
<SbBar>
  ──────────────────────────────────────────────
  <SbWorkbench>
    │ <SbBuilder>  (左)        │ <SbFlow> (右)
    │                          │
    │ - <SbPageList>           │ <SbFlowHead>
    │ - <SbReqAnchors>         │ <SbFlowCanvas> (vue-flow)
    │ - <SbToolbox>            │ <SbCatalog>
    │ - <SbStateLog>           │
  ──────────────────────────────────────────────
<SbFootChecks>
```

---

## 4. `<SbBar>`

- 左：`PAGE FLOW` kicker + `<SbFlowPills>`：当前 flow + 切换其他 flow（晚高峰取消主线 / VIP 免罚分支）。
- 右：`添加页面` ghost / `添加动线` ghost / `条件分支` default。

flow 概念：一个 project 可以有多个 flow（v1 内置 1~2 个；用户可创建）。`flow_id` 字段加在 `page_nodes` 与 `flow_edges` 上（schema 已预留 v2 扩展，v1 先用 default flow 单一聚合）。
> [提议默认]：v1 先 single flow per project，多 flow 留 schema 扩展。

---

## 5. `<SbBuilder>`（左侧）

### 5.1 `<SbPageList>`
- 标题 `页面与动线 / USER EDITS` + `+`。
- 每行 `<SbPageItem>`：业务 ID、标题、`{type} · {meta} · {req}`。
- 选中态高亮（与右侧 `<SbFlowCanvas>` 选中节点同步）。

### 5.2 `<SbReqAnchors>`
- 卡组 `<SbReqCard>`：每张含 REQ id、来源 `03 · D1 / D3`、标题、绑定路径 `P1 → R1 → P2 → R2`。
- 当前 active 用 iris glow。

### 5.3 `<SbToolbox>`
- 4 个按钮：`新增页面 / 页面到页面 / 条件分支 / 绑定请求`。
- 每个按钮 = 拖拽源（拖到右侧画布创建对应节点）。

### 5.4 `<SbStateLog>`
- `STATE LOG` 标签 + 行：`A1 · 点击取消订单 · P1 → R1` 等。
- 数据：聚合最近 N 条节点变化（按 `updated_at desc`）。

---

## 6. `<SbFlow>`（右侧）

### 6.1 `<SbFlowHead>`
- 左：`FLOW CANVAS` + 标题 `页面动线：取消订单`。
- 右：5 项指标 mono 文本：`{cards} cards / {pages} pages / {transitions} transitions / {requests} requests / {anchors} req anchors`。

### 6.2 `<SbFlowCanvas>` (vue-flow)

#### 节点 6 类

| kind | 视觉 | mini UI |
|---|---|---|
| page | 卡身 + mini UI 占位（v1 文字描述 / v2 HTML iframe）| ✅ |
| action | 卡身 + 闪电图标 | ❌ |
| request | 卡身 + API 图标 + 接口路径 caption | ❌ |
| condition | 菱形图标 + caption | ❌ |
| state | 卡身 + history 图标 + mini UI（loading/success 等） | ✅ |
| branch | 类同 page，标记为分支 | ✅ |

每个节点卡布局：
```
┌─────────────────────────────────────┐
│ {ID}                {kind}          │   ← sb-node-top
├─────────────────────────────────────┤
│  [Mini UI / Icon]                   │
│  {title}                            │
│  {caption}                          │   ← sb-node-body
├─────────────────────────────────────┤
│ {req} · {contract}     {meta}       │   ← sb-node-state
└─────────────────────────────────────┘
```

#### 选中页面
- 单击节点 → `storyboardStore.selectedPageId = node.id` → Copilot ContextBar 同步刷新 selection badge。
- 选中节点用 iris glow + `selected` class。

#### 边
- vue-flow 自定义 edge，按 lane 配色（action / request / condition / state）。
- label badge：每条边一个 `<SbEdgeLabel>`（含 strong + span），位置在路径中点。
- 用户在节点 handle 间拖拽创建 edge；右键编辑 label / result / lane。

### 6.3 `<SbCatalog>` 卡片图鉴
- 3 组 group（卡片类型 / 触发动作 / AI 协作）。
- 每组列条目（图标 + 名 + 描述 + chip）。
- 相当于"工具箱说明文档" + 拖拽源（v1 仅说明，v2 拖拽创建）。

---

## 7. Topbar

| 按钮 | 行为 |
|---|---|
| `添加页面` ghost | 同 `<SbToolbox>` 第一个按钮 |
| `添加动线` ghost | 在画布中央创建一个空 condition→branch |
| `进入 06` primary | 推进 |

---

## 8. `<SbFootChecks>`

5 项 check（显示 ok / warn）：
- 页面节点已覆盖主线（每个 REQ 都有 ≥ 1 page）
- 动作/请求已拆成独立卡片（不存在 page 内嵌 request 文字）
- N 张动线卡已绑定需求合同
- M 个条件分支已显式标注
- P2 仍需确认禁用态文案（动态 warn，由 storyboard 内 P2 节点 mini_ui 是否包含 `disabled` 字样判定 [提议默认]）

右侧：`生成验收步骤` 按钮：调 `storyboard/three-state` 模板批量生成验收行（`acceptance_items` 落库）。

---

## 9. AI Copilot

### 9.1 选中页面持久化
- Copilot ContextBar 永远显示 `<SelectionBadge>`：`P{id} · {title} · {req}`。
- 输入框 `with-selection` 形态：badge 在输入框上方独立一行，可点 × 取消选中。
- 每条 user message 自动附带 selection 元信息。

### 9.2 默认消息
- 启动时跑 `storyboard/selected-page` 模板（如果有 selection）：解释承接关系 + 列出 3 个待补的状态。
- 建议卡示例：
  - `P2 · 为选中页面生成 UI 原型`（writeOps: page_nodes.mini_ui upsert）
  - `BRANCH · 条件分支缺口`（writeOps: 创建 condition 节点 + edge）
- QuickRow：`画选中页 UI / 补异常分支 / 生成页面文案`。

### 9.3 mini UI 渲染
- v1：`mini_ui` 字段存自然语言描述，节点卡渲染为文字 mini placeholder（与原型 React mini 类似，但内容是占位符）。
  - 原型那种 MiniOrderDetail / MiniCancelRule / MiniSubmitting / MiniSuccess / MiniBlocked 5 个 React 子组件 → 对应 5 个内置 Vue 组件，按 `mini_kind` 字段选用，不依赖 LLM。
- v2：让 LLM 输出 HTML/CSS，sandbox iframe 渲染。

---

## 10. 推进 06 校验

- 全部 REQ 都有 ≥ 1 个 page_node 绑定。
- 全部 API（来自 04）至少出现一次在 request kind 节点的 caption 中（用于 preflight `所有 API 都被动线引用`）。
- 不通过禁用 + Copilot 弹 PREFLIGHT。

---

## 11. 配置项

| 配置 | 默认 | 说明 |
|---|---|---|
| `storyboard.maxFlowsPerProject` | 1 | v1 限制 |
| `storyboard.autoSelectFirstPage` | true | 进入页面默认选 P1 |
| `storyboard.miniUiVersion` | v1 | v1 文字 / v2 HTML |
| `storyboard.warnTextRules` | 内置 | warn 检测规则 |

---

## 12. 验收清单

- [ ] 12 节点 + 12 条边的位置/颜色/label 与原型一致。
- [ ] 选中节点后 Copilot 上下文条与输入框 selection badge 同步。
- [ ] mini UI 5 类（订单详情 / 取消规则 / 处理中 / 成功 / 不可取消）按 `mini_kind` 切换正确。
- [ ] 边 label badge 位置在路径中点附近。
- [ ] 5 项底部检查实时更新；warn 项点击可定位。
- [ ] `进入 06` 校验阻断会列出未绑定的 REQ。
