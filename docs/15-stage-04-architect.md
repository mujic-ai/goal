# 15 · 阶段 04 · 画结构（Architect）

> **原型对应文件**（实现时样式与交互必须 1:1 对齐，详见根目录 [`AGENTS.md`](../AGENTS.md)）：
> - 结构：`express-yourself-html/src/screens/architect.jsx`
> - 样式：`express-yourself-html/styles/screens/architect.css`
>
> 路由：`/architect`。视图：`renderer/views/ArchitectView.vue`。
> 关联表：`structure_nodes`、`structure_edges`、`structure_req_bindings`。

---

## 1. 阶段一句话

从 03 锁定的 REQ + D-N 出发画**后端结构**。每个表/服务/接口/规则/事件**先绑定 REQ**，再落到具体决策。

---

## 2. 输入 / 输出

| 输入 | 输出 |
|---|---|
| `requirements`（已锁定）+ `decisions` | `structure_nodes` × N |
| 04 已有节点 | `structure_edges` × N |
| AI `architect/from-contract` 建议 | `structure_req_bindings` × N |

---

## 3. 主区结构

```
<ArToolbar>
  ──────────────────────────────────────────────
  <ArTraceBar>  REQ ANCHORS · {n} / {n} 结构对象已绑定
  ──────────────────────────────────────────────
  <ArCanvas>     vue-flow + 自定义节点 + 自定义边
                 + <ArFloatingZoom> 右下
                 + <ArFloatingLayers> 右上
```

---

## 4. `<ArToolbar>`

- 左 `palette` 区：5 类节点 chip（Table / Service / API / Event / Rule）+ 分隔 + `从需求合同生成` default。
- 右：`关系连接` ghost / `自动布局` default / `进入 05` primary。
- chip 拖拽到画布 → 创建对应 kind 的空节点（位置 = drop 坐标）。

---

## 5. `<ArTraceBar>` REQ 锚点条

- 左：`REQ ANCHORS` kicker 标签。
- 中：每个 REQ 一张 `<ReqChip>`（id + 标题 + `out: D1+D3` 决策摘要）。
- 右：`{boundCount} / {totalNodes} 结构对象已绑定` mono 文本（动态计算）。

数据：`requirements` × `structure_req_bindings` 聚合。

---

## 6. `<ArCanvas>`（vue-flow）

### 6.1 自定义节点 5 类

| kind | 颜色变量 | 图标 |
|---|---|---|
| table | iris-soft / table 蓝 | Icon `table` |
| service | ink-2 / 灰 | Icon `layers` |
| api | iris / 紫 | Icon `api` |
| event | amber / 黄 | Icon `bolt` |
| rule | green / 绿 | Icon `rule` |

每个节点卡 `<StructureNode>`：

```
┌────────────────────────────────────┐
│ [icon] {kind}              {idTail}│   ← nhead
├────────────────────────────────────┤
│ {title}                            │
│ {description}                      │
│ ─ field 1     [type]               │
│ ─ field 2     [type]               │   ← fields (≤4)
│ ─ ...                              │
│ ─────────────────────────────       │
│ BOUND · {REQ}  {Decision}          │   ← trace（无绑定时 missing 警告）
└────────────────────────────────────┘
```

### 6.2 自定义边

- 用 vue-flow 的 `bezier` 类型，但**自定义颜色**：
  - source 是 `rule` → green
  - source 是 `table` → blue
  - 其他 → ink
- label 显示文字（reads/writes / calls / exposes / validates / emits / appends）。
- side：用户在节点 4 个 handle（l/r/t/b）拖拽决定。

### 6.3 节点选中
- 单击：选中 + `selected` className（边框 iris glow）。
- 双击：打开右侧抽屉编辑（v1 简化为浮窗）：title / desc / fields / kind / REQ 绑定。

### 6.4 自动布局
- `自动布局` 按钮：用 dagre（`@dagrejs/dagre`）按 node kind 分层（table 左 / service 中 / api 右）排布。

### 6.5 浮动控件

| 控件 | 内容 |
|---|---|
| `<ArFloatingZoom>` 右下 | `−` / `82%` / `+`（vue-flow 控件） |
| `<ArFloatingLayers>` 右上 | `显示关系` toggle / `按层` 过滤（按 kind） |

---

## 7. Topbar

| 按钮 | 行为 |
|---|---|
| `导出 OpenAPI` ghost | v1 占位（toast）|
| `从决策再生成` default | 调 `architect/from-contract`，按 LLM 建议 patch 节点（diff 预览后用户决定 apply） |
| `进入 05` primary | 推进校验后跳 `/storyboard` |

---

## 8. AI Copilot

- ContextBar：`在 画结构 · 8 节点 · 全部绑定需求合同`（动态）。
- 启动消息（自动）：`architect/trace-check` 跑一次，列出未绑定/缺 REQ 节点。
- 建议卡示例：
  - `TRACE · REQ-1 已覆盖前后端`
  - `SUGGEST · REQ-2 要同步到前端状态`（writeOps: 在 05 创建对应 page_node 占位）
- QuickRow：`从合同再生成 / 查需求绑定 / 列接口列表`。

---

## 9. 推进 05 校验

- 全部 REQ 都至少 1 个 structure_node 绑定。
- 全部 API kind 节点都有 `fields[]`（至少 body + returns）。
- 不通过禁用 + Copilot 弹 PREFLIGHT。

---

## 10. 配置项

| 配置 | 默认 | 说明 |
|---|---|---|
| `architect.maxFieldsShown` | 4 | 节点卡内字段最多展示数 |
| `architect.autoBindOnCreate` | true | 新建节点时自动弹 REQ 绑定选择 |
| `architect.layoutAlgorithm` | dagre | 自动布局算法（v1 仅 dagre） |

---

## 11. 验收清单

- [ ] 5 类节点视觉与原型一致（含 svc-cancel `selected` 态）。
- [ ] REQ 锚点条始终保持 `bound / total` 实时更新。
- [ ] 节点拖拽 / 边拖拽 / 缩放与 vue-flow 默认行为不冲突。
- [ ] 自动布局后节点不重叠，相同 kind 同列。
- [ ] `从决策再生成` 不直接覆盖现有节点，先 diff 预览。
- [ ] 未绑定 REQ 的节点显示 `未连回需求合同` warn 文案。
