# 13 · 阶段 02 · 归纳工作台 + 02b 生成结果 + 02c 写需求

> **原型对应文件**（实现时样式与交互必须 1:1 对齐，详见根目录 [`AGENTS.md`](../AGENTS.md)）：
> - 02 / 02b 结构：`express-yourself-html/src/screens/brainstorm.jsx`（含 `BrainstormScreen` / `GeneratedOutputScreen` / 各自 Copilot）
> - 02c 结构：`express-yourself-html/src/screens/requirement-detail.jsx`
> - 02 / 02b 样式：`express-yourself-html/styles/screens/brainstorm.css`
> - 02c 样式：`express-yourself-html/styles/screens/requirement-detail.css`
>
> 路由：`/brainstorm` / `/generated` / `/requirement/:draftId`。
> 关联表：`nodes`、`edges`、`requirement_drafts`、`acceptance_items`、`attachments`。

---

## 1. 阶段一句话

02 是**核心推理层**。用户把材料扔进左列，逐列推到右列：材料 → 场景/卡点 → 模式聚类 → 目标候选 → KR/NG → 需求草案。
**OKR 树和需求都是输出，不是入口。**

---

## 2. 02 归纳工作台（`/brainstorm`）

### 2.1 6 列 lane（固定顺序）

| 序 | id | label | 添加按钮 | 节点 kind |
|---|---|---|---|---|
| 1 | material | 线索材料 | 投放材料 | `material` |
| 2 | scene | 场景 / 卡点 | 抽场景 | `scene` / `constraint` |
| 3 | cluster | 模式聚类 | 合并/拆分 | `cluster` |
| 4 | goal | 目标候选 | 命名目标 | `goal` |
| 5 | krng | KR / NG | 补信号 | `kr` / `ng` |
| 6 | demand | 需求草案 | 生成需求 | `demand` |

### 2.2 `<BrainstormBar>`（顶栏）

- 左：`INFERENCE` kicker + 7 个 lane chip（每个含计数）。
- 右：`关系层` ghost / `建议聚类` default / `新增模块 N` primary。

`新增模块` 弹下拉选择列 → 新建空节点；快捷键 `N`。

### 2.3 `<BrainstormCanvas>`（vue-flow）

- 使用 vue-flow 实现，但**关闭默认 dagre 布局**：节点位置由 `(col, pos_y)` 决定，X 由列定，Y 由 `pos_y` 排序。
- 自定义节点类型：
  - `material-node` / `scene-node` / `constraint-node` / `cluster-node` / `goal-node` / `kr-node` / `ng-node` / `demand-node`
  - 每个节点卡内含：业务 ID 标签 + 标题 + body + 列特定行动按钮（goal: `纳入 O 树`；demand: `生成 02C`）。
- **桑基连线**：vue-flow 自定义 edge，不用默认 path。
  - 用 `bezier` 但 `strokeWidth = weight`（数据库存的权重）。
  - 颜色按 `tone`（material / cluster / goal / kr / ng / demand / shared / constraint）。
- 节点拖拽：仅 Y 方向受控（X 由 column 决定），拖到另一列 → 提示"切换列"对话框。
- 连线交互：用户在节点 handle 间拖拽创建 edge；右键编辑 weight / tone。

### 2.4 `<BrainstormFloatings>`

| 浮动元素 | 内容 | 说明 |
|---|---|---|
| `<GoalPin>` | 来自 01 的大目标 + `材料 → 结构` pill | 不可编辑 |
| `<BandStripes>` | 6 列背景纵向带 + lane 标签 | CSS 装饰 |
| `<AddSlots>` | 每列顶部 `+ {addLabel}` | 新建节点 |
| `<OutputDock>` | `O 3 · KR 4 · NG 5 · REQ 3` 实时计数 + `打开生成结果` | 跳 02b |
| `<RuleCard>` | "工作台规则" 静态文案 | 视觉一致 |
| `<Minimap>` | 三色线（ready/blocked/explore）+ 当前视窗框 | vue-flow 内置 minimap 自定义渲染 |

### 2.5 Topbar

| 按钮 | 行为 |
|---|---|
| `仅看弱结论` ghost | 视图过滤：仅显示 state='explore' / 'candidate' 节点 |
| `建议聚类` default | 调 `brainstorm/cluster-suggest` |
| `打开生成结果` primary | 跳 `/generated` |

### 2.6 AI Copilot

- ContextBar：`在 归纳工作台 · 30 条关系 · 4 类输出`（数字实时）。
- 启动消息（自动）：`brainstorm/strong-conclusion` + `brainstorm/weak-conclusion` 各跑一次，分别产出 CONFIDENT / WEAK 卡。
- 用户问题/拖拽材料 → 触发 `brainstorm/cluster-suggest`。
- QuickRow：`建议聚类 / 找弱结论 / 打开结果`。
- 写动作示例：建议采纳后写 `node.upsert (kind=cluster)` + `edge.upsert from=Sx to=Gx`。

---

## 3. 02b 生成结果（`/generated`）

### 3.1 关键约束

**这是只读派生视图，不能在此手填。** 修改请回 02。

### 3.2 主区结构

```
┌──────────────────────────────────────────────────────────┐
│ <GeneratedStrip>                                         │
│   GENERATED FROM 02 · 自动生成结果视图                    │
│                          [回到画布][导出 OKR][锁定输出]    │
├─────────────────────────┬────────────────────────────────┤
│ <ObjectiveTreePanel>    │ <OutputAside>                  │
│   OBJECTIVE TREE        │   OUTPUT PACKAGE 4 数指标       │
│   2 ROOT · 4 O · 5 KR   │   ─────────────                │
│   ─────────────         │   需求草案列表                  │
│   <ObjectiveNode> 递归   │     <DraftCard> [生成 PRD]     │
└─────────────────────────┴────────────────────────────────┘
```

### 3.3 `<ObjectiveNode>`（递归）
- ID + `FROM <source>` 标签
- 标题
- KR 行 + NG 行
- 子节点列（递归）

### 3.4 `<DraftCard>`
- ID + 状态徽章（ready / draft / candidate）
- 标题 + 一句话
- 来源 chips（M / S / G / O / K / N 各类 ID）
- 双击 → 跳 `/requirement/{draftId}`

### 3.5 数据生成
- 进入页面时调 `bs:generate-outputs(projectId)`：
  - 主进程读 `nodes` + `edges`，对 kind=goal/kr/ng/demand 的节点构造树（按 edges from/to 关系）。
  - 不写库（除了 `锁定输出` 时）。
  - 返回内存对象给前端渲染。
- `锁定输出` primary 按钮：把 demand 节点 fork 为 `requirement_drafts`，状态从 ready/draft/candidate 落库；后续 02c / 03 操作针对 drafts。

### 3.6 Topbar

| 按钮 | 行为 |
|---|---|
| `返回 02` ghost | 跳 `/brainstorm` |
| `导出 OKR` default | 导 markdown OKR 文件到 `exports/{projectId}/okr-{date}.md` |
| `写需求` primary | 跳 `/requirement/{first-ready-draft-id}` |

### 3.7 Copilot

- Header：`输出检查助手 / 从 02 生成`。
- ContextBar：`生成视图 · OKR / KR / NG / 需求`。
- 默认消息：解释"派生视图，不是主流程"。
- 单行输入框（无 quickRow）。

---

## 4. 02c 写需求（`/requirement/:draftId`）

### 4.1 顶部 strip

- 左徽章组：`OPENED FROM 02B · R1 OUTPUT` / `来源完整` / `PRD 草案` / `1 个疑问待确认`（动态计算）。
- 右操作：`版本 3` ghost / `复制引用` default / `送入 03 评审` primary。

### 4.2 三栏

#### 4.2.1 左 `<TraceList>`
4 组分类卡：
| 组 | 数据 |
|---|---|
| 目标来源 | `req_sources` 中 kind='goal' 的 |
| 场景与问题 | kind in ('scene','problem','constraint') |
| 疑问与约束 | kind in ('question','constraint') |
| 已形成决策 | kind='decision' |

每张 `RDSourceCard` 含 ID、kind、标题、一句话。

#### 4.2.2 中 `<RDEditor>`

- Header：`tag REQUIREMENT DETAIL` + 标题 `R1 · 取消归因细分` + 段落说明。
- `prd-score`（72%）= 字段填充率 × preflight 局部权重。
- 表单字段：
  - 需求名称（input）
  - 优先级（select P0/P1/P2）
  - 一句话描述（textarea rows=3）
  - 背景与问题（textarea rows=6）
  - 具体要做什么（textarea rows=6）
  - 边界与非目标（textarea rows=4）
- 字段保存：单字段 onBlur → IPC `rd:save-field`（防抖 1s）。
- `PRD OUTLINE` + `生成评审版`：调 `requirement-detail/prd-fill` 生成最终评审版 markdown，预览到右栏（v1 弹抽屉）。

#### 4.2.3 右 `<RDSidebar>`
3 张侧卡：
| 卡 | 内容 |
|---|---|
| 决策摘要 | 关联的 D-N（默认 D2） |
| 外部附件 | `attachments` 列表 + `Attach 外部附件`（v1 仅支持外链/文件路径） |
| 验收口径 | `acceptance_items` checkbox 列表，可 add |

### 4.3 Copilot

- Header：`需求编辑助手 / 从 02b 的 R1 打开`。
- ContextBar：`R1 · 取消归因细分 · 正在写 PRD`。
- 启动消息：解释承接结构 + Q4 类追问卡（来源于 anchors 中的 unknown）。
- 末尾 `dc-queue-item`：列出送入 03 前需要满足的 5 项。
- QuickRow：`补验收 / 生成 PRD / 关联附件`。

### 4.4 推进 03

- `送入 03 评审` 校验：
  - 必填字段（除"边界"外）非空
  - 至少 1 个验收项
  - 至少 1 条来源（已自动从 draft 继承）
- 通过后：`requirement_drafts.status = 'review-ready'`，跳 `/decide`。

---

## 5. 阶段间转换

```
01 锁定目标 →（创建 M0 节点）→ /brainstorm
02 打开生成 → /generated
02 锁定输出 →（drafts 落库）→ /requirement/{first}
02c 送入评审 → /decide
```

---

## 6. 配置项

| 配置 | 默认 | 说明 |
|---|---|---|
| `bs.minDemandToGenerate` | 1 | 至少多少 demand 节点才能进 02b |
| `bs.edgeWeightDefault` | 5 | 拖拽新建 edge 的默认 weight |
| `bs.lockOutputCleanupCandidates` | false | 锁定输出时是否丢弃 state=candidate 的需求 |
| `rd.prdScoreThresholdToReview` | 60 | 进 03 的 PRD 分数下限 |

---

## 7. 验收清单

### 02
- [ ] 6 列 lane 与原型 1:1（颜色、宽度、间距）。
- [ ] 拖动节点仅 Y 方向；拖到另一列触发对话框。
- [ ] 连线粗细按 `weight` 渲染；色调按 `tone`。
- [ ] minimap 三色线 + 当前视窗框。
- [ ] OutputDock 计数实时。
- [ ] AI `建议聚类` 能在 5s 内出 CONFIDENT 卡。

### 02b
- [ ] `2 ROOT · 4 O · 5 KR · 6 NG` 等数字与 02 关系一致。
- [ ] 双击需求卡跳 02c。
- [ ] 锁定输出后能在 03 看到对应草案。

### 02c
- [ ] 左侧来源卡按 4 组分组。
- [ ] PRD score 随字段填充实时变化。
- [ ] 验收项 checkbox 可勾选并持久化。
- [ ] 附件卡能添加外链和本地文件路径。
- [ ] 送入 03 校验阻断会列出原因。
