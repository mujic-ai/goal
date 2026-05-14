# Atlas · Clarification Workbench — 视觉原型稿全量描述

> 范围声明：本文档仅描述 `express-yourself-html/index.html` 终稿原型上**可见、可点、有数据**的产品形态。
> 非关联的过程稿（`atlas-frame-okr-tree*.html`、`atlas-okr-to-demand-workbench.html`、`atlas-requirement-trace-workbench.html`）已排除。
> 这是"它是什么"的描述，不是"它怎么实现"的方案。

---

## 0. 一句话产品定位

**Atlas 是一个 AI 副驾常驻的 6 阶段需求澄清工作台**，把一句话模糊想法逐级澄清成 AI 可直接实现的"实现合同 + 验收清单 + 下一轮 Prompt"。每个阶段只做一件事，所有下游产物都能反查到最初的材料来源。

- **副标题（来自原型 Title）**：`Atlas · Clarification Workbench — UI/UX Redesign`
- **示例项目**：`Reservation v2 — late-cancel policy`（订单 v2 取消策略，全文以此为示例数据）
- **当前所有者**：`Yutian Tang · Owner`，自动保存于 `14:22`
- **AI 副驾**：`CLAUDE HAIKU · STREAMING`（标识，非实现要求）

---

## 1. 全局设计与外壳（Shell）

### 1.1 设计语言
- **深色产品级主题**，主色 `iris`（蓝紫，oklch(0.74 0.15 268)），单一强调色家族；语义色仅在需要时用 `amber`（警告）、`green`（完成）、`rose`（错误）、`teal`（信息）。
- 字体：`Geist`（正文）+ `Geist Mono`（编号、技术标签）。
- 圆角阶梯：4 / 6 / 10 / 14 / 20 / 28 / pill。
- 三档阴影：常规 / 浮起 / 弹层；外加 `iris` 发光态。

### 1.2 三栏 Shell 布局
| 区域 | 宽 | 内容 |
|---|---|---|
| 左：Sidebar (`rail`) | 256 | 品牌头 + 项目切换 + 6 阶段时间线 + Overview 入口 + 自动保存与所有者 |
| 中：Main | 自适应 | Topbar（Kicker / 标题 / 副标题 / 操作按钮组）+ 当前阶段画布 |
| 右：Copilot | 360 | AI 副驾（上下文条 / 消息流 / 建议卡 / 快捷指令 / 输入框） |

- 每个阶段都能独立 **隐藏 Copilot** 或 **隐藏 Sidebar**（原型中 `01b 立案复核` 隐藏 Copilot 进入沉浸态）。
- Topbar 操作按钮固定 3 类：`ghost`（次级）/ `default`（默认）/ `primary`（推进下一步）。

### 1.3 左侧时间线（6 阶段 + Overview）
| 序 | 阶段 ID | 中文名 | 英文短名 | 进度 | 卡片数 | 阻断 |
|---|---|---|---|---|---|---|
| 01 | `frame` | 立目标 | FRAME | 100% | 2 | 0 |
| 02 | `brainstorm` | 归纳工作台 | INFER | 100% | 30 | 0 |
| 03 | `decide` | 评审锁定 | REVIEW | 100% | 18 | 0 |
| 04 | `architect` | 画结构 | DESIGN | 74% | 14 | 0 |
| 05 | `storyboard` | 串动线 | FLOW | 56% | 15 | **1** |
| 06 | `handoff` | 交付 | SHIP | 24% | 4 | 0 |
| — | `overview` | 全景图 | CONSTELLATION | — | — | 快捷键 ⌘O |

- 已完成阶段在节点处显示对勾；当前阶段高亮；阻断阶段用 amber 与 `!` 标识。
- 阶段是**线性 6 步**，但允许从任意阶段回退去补来源。

### 1.4 AI Copilot（右栏）通用结构
- **顶部**：头像 + `Atlas · Copilot` + 模型/状态副标题 + 更多按钮。
- **上下文条 `copilot-context`**：脉冲点 + "在 **{当前阶段}** · {本屏摘要}"。
- **消息流**：`msg-user` / `msg-ai`，AI 消息可挂 `ai-suggestion` 建议卡（标题 / 标签 / 正文 / `采纳` / `忽略`）。
- **底部**：3~4 个上下文相关 `quickAction` 快捷按钮 + 闪光图标 + 输入框 + 发送按钮。
- Copilot **每屏内容不同**，是按当前阶段定制的"看着这屏"的助手，不是通用聊天框。

---

## 2. 10 个画板（六阶段 + 4 个补充态）

> 每个画板尺寸均为 1440 × 920，承载在 `DesignCanvas` Figma 风格画布里横向铺开。

### 2.1 `00 · 全景图  Constellation`（Overview）
**目的**：一屏看到所有阶段的当前状态 + 阻塞 + 终点。是项目级仪表板。

**主区组件**
- **顶部 4 卡指标条**
  - `Project goal`：大目标文字 + "已锁定" + "2 success criteria"。
  - `Journey progress`：76% · 6 阶段，进度条。
  - `Blocking issues`：1 项 · "05 文案态 · 待确认"，warn 色。
  - `Handoff readiness`：1 / 3 文档已生成草案。
- **星座图 (`ov-arc`)**
  - 6 个 station 卡（200×140）按 2 行 × 3 列蛇形排列；每张卡含：`阶段编号`、`阶段名`、进度环、一句话摘要、卡片数量 pill、阻断/完成/待启动 pill。
  - SVG 流向箭头：同行用直线，跨行用 S-curve；首段实线（已走过），其余虚线渐变。
  - 当前阶段（02）头顶悬浮 `YOU ARE HERE` 标记 + ping 动画。
- **底部 2 卡**
  - `交付前还要收束`：3 条阻塞列表（带阶段标签、标题、子说明、跳转入口）。
  - `06 · DESTINATION`：`AI 实现交接` 卡，列出 3 个最终文件名 + `PENDING`。

**专属 Copilot**：项目级洞察，给出 `跑一次追溯校验` / `查看矩阵` / `看 04` 等建议，快捷指令为"总结一下进度 / 列出全部风险 / ⏭ 下一步该做什么"。

**Topbar 按钮**：`时间机器` / `分享` / `复制下一轮 Prompt`。

---

### 2.2 `01 · 立目标  Frame`（写作视图）
**目的**：让用户用一段话说清楚"要做什么、为什么值得做、初始边界"。**这里只立案由，不拆小目标。**

**主区组件**
- 左侧 `fr-write` 写作区
  - 大问题标题：`你想解决什么？为什么这件事值得分析？`
  - 副标题：明确告知"小目标会在 02 从材料里归纳出来，不在这里手填"。
  - **`PROJECT BRIEF · 自由书写`** 编辑器：以片段标识被拆分的语句（`keep` / `pick` 高亮重点短语 + 闪烁光标）。
  - 编辑器底部：`184 字 · 自动保存于 14:22` + `AI 正在听` 实时指示 + `粘贴 PRD` / `让 AI 润色`。
- 右侧 `fr-anchors` 案由锚点
  - 标题 `Case anchors · AI · LIVE`、计数 `1 goal · 7 clues` + 进入 `01b` 的展开按钮。
  - **3 类卡片**：
    - `G0 · BIG GOAL`：大目标摘要。
    - `B1 · BOUNDARY`：边界线索摘要。
    - `Q · UNKNOWN`：待分析疑问摘要。
    - `+ 补一条线索` 占位卡。
  - 底部行动条：`1 个大目标 · 4 条边界 · 3 个待分析疑问` + `进入 02 归纳工作台`。

**Copilot 行为**
- 实时摘出大目标、边界线索、待分析疑问的计数。
- 主动给出 `CLARIFY`/`SUGGEST` 类建议卡，例如：`取消率口径先别写成 KR`、`边界线索已摘出`。
- 快捷指令：`帮我润色 / 还缺什么没说 / 我从 PRD 粘贴`。

**Topbar 按钮**：`历史草稿` / `导入 PRD` / `锁定目标`。

---

### 2.3 `01b · 立案复核  Case file`（隐藏 Copilot 的沉浸态）
**目的**：从写作视图进入的"复核页"。**不是拆解页**，只把案由、场景材料、边界、未知点检阅一遍。

**主区组件**
- 顶部独立 toolbar：`返回写作视图` + `PROJECT BRIEF` 一句话摘要 + `AI 提示 · 2` + `导出案由卡`。
- 案由板 `case-board`：4 张卡片
  - `BIG GOAL`：大目标 + 段落说明 + `目标方向 / 待取证` 标签。
  - `SCENES · 先进入 02 的材料`：列出 4 类材料（周末晚高峰冲动取消、商家拒单混入、用券/聚餐犹豫、客服样本与 14 天数据）。
  - `BOUNDARIES · 不能提前变成 NG`：列出 4 条硬边界。
  - `UNKNOWNS · 进入 02 后归纳`：未知点 + 路由 `01b → 02 → 02b`。
- 底部行动条：`1 个大目标 · 4 类材料 · 4 条边界 · 3 个疑问` + 提示 `Esc 或左上「返回」回到写作视图` + `进入 02 归纳工作台`。

**Topbar 按钮**：`历史草稿` / `分享案由卡` / `进入 02`。

---

### 2.4 `02 · 归纳工作台  Inference workbench`
**目的**：02 是**核心推理层**。把 01 的材料通过桑基图归纳成 6 列产物。**这里是用户唯一手动整理证据链的地方**；下游所有 OKR / KR / NG / 需求都从这里派生。

**6 列固定 lane**
| 列序 | ID | 列名 | 添加按钮 | 示例节点 |
|---|---|---|---|---|
| 1 | `material` | 线索材料 | 投放材料 | M0 大目标案由 / M1 用户声音 / M2 数据异常 / M3 履约约束 |
| 2 | `scene` | 场景 / 卡点 | 抽场景 | S1 晚高峰冲动取消 / S2 商家拒单混入 / S3 用券聚餐犹豫 / C1 硬边界 |
| 3 | `cluster` | 模式聚类 | 合并/拆分 | G1 归因口径污染 / G2 取消成本不可见 / G3 决策前置不足 |
| 4 | `goal` | 目标候选 | 命名目标 | O1 主动取消口径可信 / O2 降低冲动型取消 / O3 灰度可控交付 |
| 5 | `krng` | KR / NG | 补信号 | K1/K2 KR · N1/N2 NG |
| 6 | `demand` | 需求草案 | 生成需求 | R1/R2/R3，含 ready / draft / candidate 状态 |

**主区组件**
- **顶栏 `bs-bar`**：`INFERENCE` kicker + 7 个 lane 计数胶囊（材料 4 / 场景 4 / 聚类 3 / 目标 3 / KR 2 / NG 2 / 需求 3）+ `关系层` / `建议聚类` / `新增模块 N` 操作。
- **大目标钉子 `bs-goal-pin`**：固定显示来自 01 的大目标，不可在此修改。
- **桑基画布 `bs-canvas`**：每列有 `bs-band` 通道色 + `bs-lane` 标签 + `+添加` 占位 slot；节点之间用宽度差异化的 SVG 桑基连线（材料 / 聚类 / KR / NG / shared / constraint 6 类色调）。
- **节点卡 `FlowNode`**：每张卡含 ID / 标题 / 一句话内容；目标列卡片有 `纳入 O 树` 行动；需求列卡片有 `生成 02C` 行动。
- **输出 dock `bs-output-dock`**：右下固定显示当前归纳产出 `O 3 · KR 4 · NG 5 · REQ 3` + `打开生成结果` 按钮。
- **规则卡 `bs-rule-card`**：固定文案 "用户先丢材料、聚类、命名目标；系统再把目标、KR、NG、需求自动编成可追溯结构。**目标树是输出，不是入口。**"
- **Minimap `bs-minimap`**：右上角侦探面板缩略图，三条线状态（ready / blocked / explore）+ 当前视窗框。

**Copilot 行为**
- 上下文："在 **归纳工作台** · 30 条关系 · 4 类输出"。
- 给出 `CONFIDENT`/`WEAK` 等强弱结论建议卡。
- 快捷指令：`建议聚类 / 找弱结论 / 打开结果`。

**Topbar 按钮**：`仅看弱结论` / `建议聚类` / `打开生成结果`。

---

### 2.5 `02b · 生成结果  Generated outputs`
**目的**：02 的派生视图。**这里是只读 / 锁定层**，不是手填入口。OKR 树、KR、NG、需求一次性呈现，并标明每条来自 02 的哪些节点。

**主区组件**
- 顶部 strip：标签 `GENERATED FROM 02` + 标题"自动生成结果视图" + 副标题 + 操作 `回到画布 / 导出 OKR / 锁定输出`。
- 左主区 `OBJECTIVE TREE`
  - 头部统计：`2 ROOT · 4 O · 5 KR · 6 NG`。
  - 节点卡：每张含 `O 编号` + `FROM <来源 ID>` + 标题 + KR 行 + NG 行；可递归出子 Objective。
- 右副区
  - `OUTPUT PACKAGE`：4 数指标格（需求 3 / KR 5 / NG 6 / 待验证 2）。
  - `需求草案` 列表：卡片含 `R 编号` + 状态（ready / draft / candidate）+ 标题 + 一句话 + **来源链 chips**（M / S / G / O / K / N 各类 ID）。
  - 头部 `生成 PRD` 按钮：进入 02c 写需求页。

**Copilot 行为**
- 名为 `输出检查助手`，强调"派生视图，不是主流程"，可锁定、回退到 02 改来源、或打开某条需求进入 02c 写 PRD。

**Topbar 按钮**：`返回 02` / `导出 OKR` / `写需求`。

---

### 2.6 `02c · 写需求  Requirement detail`
**目的**：从 02b 的某条需求双击进入。**保留来源链不变**，把它细化成可评审、可交付、可追踪的 PRD 草案。

**顶部 strip**
- 来源徽章：`OPENED FROM 02B · R1 OUTPUT`、`来源完整`、`PRD 草案`、`1 个疑问待确认`。
- 操作：`版本 3` / `复制引用` / `送入 03 评审`。

**三栏布局**
| 栏 | 内容 |
|---|---|
| 左 `rd-left` | `TRACE 来源信息`（5 + D2），按"目标来源 / 场景与问题 / 疑问与约束 / 已形成决策"4 组分类卡片，每张卡片含 `id`、`kind`、标题、一句话。 |
| 中 `rd-editor` | PRD 编辑区：标题 + `PRD 72%` 分数；表单字段：需求名称、优先级（P0/P1/P2）、一句话描述、背景与问题、具体要做什么、边界与非目标；底部 `PRD OUTLINE 背景 / 目标 / 规则 / 数据 / 验收` + `生成评审版`。 |
| 右 `rd-right` | 3 张侧卡：`决策摘要 D2` / `外部附件`（merchant-reject-samples.xlsx 等 3 条；可 `Attach 外部附件`）/ `验收口径` checklist（4 项可勾选）。 |

**Copilot 行为**
- 名为 `需求编辑助手`，给出 `还缺一个字段确认 (Q4)` 类建议；末尾 `送入评审锁定前需要满足` 校验项。
- 快捷指令：`补验收 / 生成 PRD / 关联附件`。

**Topbar 按钮**：`返回 02b` / `Attach 外部附件` / `送入 03 评审`。

---

### 2.7 `03 · 评审锁定  Review`
**目的**：复核 02 生成的目标、KR、NG、需求合同。**只做取舍、优先级、交付锁定**，不再产生新结论。

**顶部 toolbar**
- 左：`REVIEW METHOD` kicker + 4 个评审象限标签可切：
  - `需求：重要性 × 紧急性`（默认）
  - `疑问：风险 × 验证成本`
  - `NG：硬度 × 可协商`
  - `目标：置信度 × 依赖`
- 右：4 个来源色 chip（场景 / 共享约束 / 待证疑问 / 生成需求）+ `换一套象限` + `锁定合同`。

**主区分两栏**
- 左 `dc-matrix-wrap`：经典 2×2 矩阵
  - 4 个象限：`SCHEDULE / FORM DEMAND / PARK / SMALL FIX`，对应排期决策。
  - 需求卡 `DemandMatrixCard` 按 `重要性 × 紧急性` 坐标投放，含 ID / 优先级 / 标题 / 结论 + **多源 chips**（不是单点，强调"束”）。
  - `+ 补一个需求候选` 浮动按钮。
  - `当前标签方法` 提示卡：场景、疑问、约束作为来源挂在需求下，不在此重新分析。
- 右 `dc-bundle-panel`：`DEMAND BUNDLES` 复核生成需求列表
  - 每张 bundle：ID + 优先级 + 标题 + 一句话需求 + 来源 chips + `+来源` 添加。
  - 底部 `SHARED SOURCES`：跨需求共享的来源（C2 / S4 / Q1），并标注影响哪些 R。

**底部 `dc-outputs` 输出合同区**
- 标题 `02 输出 → 交付合同`。
- 每条需求一张 `dc-output-card`：`CONCLUSION #` 标签 + `FROM N SOURCES` + 结论标题 + 来源串 + `需求 R · 内容 · 优先级`。

**Copilot 行为**
- 名为 `推理画布`，当前模式 `输出复核方法`。
- 给出 `R2 · 生成需求` 写需求建议、`共享来源 C2` 复用建议、`新增规则` 提示。
- 末尾给出"锁定后我会把需求合同写成：为了【目标】，在【多个场景】中，【对象】需要【能力】，因为【问题/疑问/约束来源链】。"——**需求合同标准句式**。

**Topbar 按钮**：`切换轴` / `自动落位` / `进入 04`。

---

### 2.8 `04 · 画结构  Architect`
**目的**：从 02b/03 锁定的需求合同出发画结构。**每个表、服务、接口、规则、事件先绑定 REQ，再落到具体决策（D1/D2 等）**。

**主区组件**
- **`ar-toolbar`**：左侧 `PALETTE` 5 类节点 chip（Table / Service / API / Event / Rule）+ `从需求合同生成`；右侧 `关系连接` / `自动布局` / `进入 05`。
- **`ar-trace-bar` REQ 锚点条**：3 张 REQ 锚点（REQ-1 晚高峰冲动取消 / REQ-2 真实用户不能被误伤 / REQ-3 灰度只约束本轮最小实现）+ 末尾 `8 / 8 结构对象已绑定`。
- **结构图画布**：8 个手工定位节点
  | id | 类型 | 标题 | 字段示例 | REQ | 决策 |
  |---|---|---|---|---|---|
  | tbl-orders | table | orders | id / status / cancel_at / cancel_fee | REQ-1 | C1 |
  | tbl-events | table | cancellation_events | order_id / reason / fee_charged / actor | REQ-3 | D4 |
  | svc-cancel | service | CancellationService | validate / execute / preview | REQ-1 | D1 |
  | svc-fee | service | FeeCalculator | estimate / graduated[] | REQ-1 | D1 |
  | rule-fee | rule | FeeRule | within 1h / graduated / except VIP | REQ-2 | D1+D2+C2 |
  | api-cancel | api | POST /orders/:id/cancel | body / returns | REQ-1 | D1 |
  | api-preview | api | POST /orders/:id/cancel-preview | body / returns | REQ-1 | D3 |
  | evt-cancel | event | OrderCancelled | actor / fee_charged / at | REQ-3 | D4 |
- **节点卡内部**：类型图标 + 类型名 + 4 字短 ID；卡身含标题、描述、字段表（≤4 条），底部 `BOUND · {REQ} · {Decision}` 来源行（无绑定时显示"未连回需求合同"warn 文案）。
- **连线 `EDGES`**：7 条带 label（reads/writes / calls / exposes / validates / emits / appends），不同来源 kind 用不同颜色（rule 绿 / table 蓝 / 其他灰），SVG 贝塞尔曲线带箭头。
- **浮动控件**：右下角 `zoom`（缩放 82%）；右上角 `layers`（显示关系 / 按层）。

**Copilot 行为**
- 上下文："在 **画结构** · 8 节点 · 全部绑定需求合同"。
- 给出 `REQ-1 已覆盖前后端`、`REQ-2 要同步到前端状态` 等 TRACE/SUGGEST 卡。
- 快捷指令：`从合同再生成 / 查需求绑定 / 列接口列表`。

**Topbar 按钮**：`导出 OpenAPI` / `从决策再生成` / `进入 05`。

---

### 2.9 `05 · 串动线  Storyboard`
**目的**：把同一批需求合同串成页面动线。**每张页面卡、动作卡、请求卡、条件卡、状态卡都能回到 02 来源链**。同时承载"选中页面 → AI 直接画三态原型"的协作。

**顶栏 `sb-bar`**
- 左：`PAGE FLOW` kicker + 两个 flow tab（`晚高峰取消主线` 激活 / `VIP 免罚分支`）。
- 右：`添加页面 / 添加动线 / 条件分支`。

**两栏工作台**
- 左 `sb-builder`（用户可编辑列表）
  - `页面与动线` 列表：4 张页面项（P1 订单详情 / P2 取消规则 / P2B 不可取消态 / P3 取消成功）。
  - `REQUIREMENT ANCHORS` 卡组：3 个 REQ 与其页面绑定（REQ-1 → P1 → R1 → P2 → R2 等）。
  - 工具盒：`新增页面 / 页面到页面 / 条件分支 / 绑定请求`。
  - `STATE LOG` 表：5 行交互流水（A1 点击取消订单 → P1 → R1 等）。
- 右 `sb-flow`（主画布）
  - 头部：`FLOW CANVAS` + 标题 + 5 项指标（12 cards / 4 pages / 12 transitions / 2 requests / 3 req anchors）。
  - **`FLOW_NODES`**：12 张节点卡，5 类
    - `page` 4 张：P1 订单详情 / P2 取消规则（已选中）/ P2B 不可取消态 / P3 取消成功——每张卡内含 **mini UI 预览**（MiniOrderDetail / MiniCancelRule / MiniBlocked / MiniSuccess）。
    - `action` 2 张：A1 点击取消订单 / A2 点击仍要取消。
    - `request` 2 张：R1 预览罚金请求 / R2 提交取消请求。
    - `condition` 2 张：C1 是否可取消 / C2 请求结果（菱形图标）。
    - `state` 2 张：S1 处理中态（Mini 加载态预览）/ E1 失败回落。
  - 每张节点卡底部 `sb-req-trace`：`{REQ} · {合同决策}`。
  - **`FLOW_EDGES`**：12 条带 label 连线（tap / preview / resolve / 可取消 / 锁单 / confirm / submit / pending / response / 200 / 4xx 5xx / retry），含 SVG 贝塞尔路径与文字 label badge，按 lane（action / request / condition / state）配色。
  - **`FLOW_CATALOG` 卡片图鉴**：3 组（卡片类型 / 触发动作 / AI 协作），每组列 4~5 项，作为右侧拖拽词典。
- 底部 `sb-foot`：5 项检查
  - 4 项绿勾（页面节点已覆盖主线 / 动作请求拆成独立卡 / 12 张动线卡已绑定需求合同 / 2 个条件分支已显式标注）
  - 1 项 warn（`P2 仍需确认禁用态文案`——这就是 Overview 阻断的来源）
  - `生成验收步骤` 按钮。

**Copilot 行为（专属态）**
- Copilot 自带"选中页面"上下文：`P2 · 取消规则页 · REQ-1` 徽章常驻（顶部 context 与底部输入框各一）。
- 提供 `画 P2 三态` / `加 VIP 分支` / `补异常分支` 等专属 UI 生成动作。
- 快捷指令：`画选中页 UI / 补异常分支 / 生成页面文案`。
- 输入框在 storyboard 模式下变成 `with-selection` 形态，强制把所选页面带进对话上下文。

**Topbar 按钮**：`添加页面` / `添加动线` / `进入 06`。

---

### 2.10 `06 · 交付  Ship`
**目的**：把整个项目自动拼成 AI 能直接读懂的 3 个文档 + 下一轮 Prompt。**所见即所得**，由前 5 阶段图谱自动生成，禁止手工编辑。

**主区组件**
- **就绪条 `sh-ready`**：3 张文档卡
  | 文件 | 状态 | 元数据 |
  |---|---|---|
  | `implementation-contract.md` | READY | 2,184 字 · 6 个章节 · 11 个对象 |
  | `graph-document.json` | READY | schema v2 · 20 节点 / 18 连线 · REQ traced |
  | `acceptance-checklist.md` | READY | 14 项 · 来自 02 需求合同 + 04 结构 + 05 动线 |
- **toolbar `sh-bar`**：左侧 3 个 tab 切换文档；右侧 `复制 Markdown` / `推到 Repo` / `复制下一轮 Prompt`。
- **左主区 `sh-preview`**：实现合同 Markdown 预览（已是终稿示例文）
  - 标题、提示语（"由 Atlas 自动生成，不要手工修改"）。
  - pill 行：`04 已锁定` / `17 cards traced` / `3 weeks scope`。
  - 7 个固定章节
    1. 目标与成功标准（含 3 条度量）
    2. 范围与非范围（IN / OUT）
    3. **需求锚点矩阵**（REQ × 来源 × 后端结构 × 前端动线 表格）
    4. 数据模型（orders 扩展 + cancellation_events 新表代码块）
    5. 服务与接口（API 表格）
    6. 规则 FeeRule（when / and / then / except 自然语言规则）
    7. 前端动线（5 frames，引用 storyboard.json）
- **右栏 `sh-outline`**
  - `OUTLINE · 7 章` 章节导航（每章含计数 badge）。
  - `PREFLIGHT · 校验` 7 项（每项绿勾 + 比例）：
    - 每个需求合同都有前后端引用 3/3
    - 每个结构对象绑定需求合同 8/8
    - 所有 API 都被动线引用 2/2
    - 动线请求签名与 04 一致 2/2
    - 无悬挂规则 3/3
    - 验收清单覆盖所有 frame 5/5
    - 所有矛盾已消解 2/2
  - `把三个文件递给 AI` 导出区：`下载包` / `拷 Prompt`。

**Copilot 行为**
- 上下文："在 **交付** · 3 docs · 追溯校验已通过"。
- 给出 `PREFLIGHT 通过`、`建议的下一轮 Prompt`（mono 字体多行 prompt 模板）等卡。
- 快捷指令：`↻ 重生成合同 / 复制 Prompt / ⬇ 下载包`。

**Topbar 按钮**：`历史导出` / `推 GitHub` / `复制 Prompt`。

---

## 3. 贯穿全流程的关键机制

这一节把分散在 10 个画板上的"功能点"按机制聚合起来，避免遗漏。

### 3.1 单源可追溯（Trace 链）
- 所有产物都带"从哪来"。最小颗粒到 ID 级：
  - **M**aterial → **S**cene / **C**onstraint → cluster (G) → **O**bjective → **K**R / **N**G → **R**equirement → **D**ecision → 结构对象 → 页面/动作/请求/条件/状态。
- 02b、02c、03、04、05、06 每屏都显式画出来源 chips；06 preflight 强校验"每条 REQ 都有前后端引用、每个结构对象都绑定 REQ、每个动线节点都绑定 REQ"。

### 3.2 REQ 锚点 = 跨阶段共同父
- 03 锁定生成 `REQ-1 / REQ-2 / REQ-3`。
- 04 顶部 `REQ ANCHORS` 条 + 每个结构节点强制 `BOUND · {REQ} · {Decision}`。
- 05 顶部 `REQUIREMENT ANCHORS` 卡组 + 每张动线卡 `sb-req-trace`。
- 06 实现合同的"需求锚点矩阵"是这套约束的最终落点。

### 3.3 "目标树是输出，不是入口"
- 01 写作视图刻意只摘 `BIG GOAL / BOUNDARY / UNKNOWN` 三类卡，不让用户在此手填 KR / NG。
- 01b 写明 "OKR 树会在 02b 从工作台自动生成"。
- 02 桑基图中"目标列、KR/NG 列、需求列"全是从材料归纳出来的派生节点。
- 02b 顶部 kicker 直接打 `GENERATED FROM 02`，强调只读派生视图。

### 3.4 AI Copilot 的统一约束
- 每屏都带"在 **{阶段}** · 我看着这屏的内容"上下文条。
- 建议卡分级：`CONFIDENT / READY / SUGGEST / CLARIFY / WEAK / PROMPT / TRACE / PREFLIGHT / BRANCH / Q*`，每张卡有 `采纳` / `忽略` 二选项。
- 快捷指令永远暴露 3 条最常用动作；输入框 placeholder 也按上下文调整。
- Storyboard 阶段独占"选中页面徽章"持久化到对话上下文。

### 3.5 视觉状态色系统
| 状态 | 用途 | 例 |
|---|---|---|
| iris (蓝紫) | 当前态、推进态、主品牌 | YOU ARE HERE、primary 按钮、当前阶段 |
| green | 完成、ready、preflight 通过 | 02b ready 需求、06 文档就绪 |
| amber | 阻断、warn、待确认 | Overview blocking、05 P2 文案待确认 |
| rose | 错误、误伤回落 | 05 失败回落 E1 |
| teal | 信息提示 | 部分 lane 提示 |
| 灰阶 ink-1 ~ ink-5 | 主-辅-次-暗-极弱文字层级 | 全局正文层次 |

### 3.6 节点-边的色调语义（02 桑基 + 04 结构 + 05 动线统一）
- **02 桑基**：material / scene / constraint / cluster / goal / kr / ng / demand / shared 9 类色调。
- **04 结构**：node kind 对应不同图标与配色（table 蓝 / service 灰 / api 紫 / event 黄 / rule 绿）。
- **05 动线**：lane 分 page / action / request / condition / state，连线与 label 跟随 lane 上色。

### 3.7 操作-推进双轨
- 每个阶段 Topbar 三按钮固定：`ghost`（次级动作）/ `default`（中等动作）/ `primary`（推进到下一阶段或锁定）。
- 推进动作总是带"先校验来源 / 先锁定 / 再进入下一阶段"的语义；从未直接跳过。

### 3.8 6 阶段的状态承接关系
```
01 立目标          → 案由 + 边界 + 未知 (1+4+3)
01b 立案复核        → 沉浸复核同上数据，不再编辑 OKR
02 归纳工作台       → 6 列桑基：M/S/G/O/KR-NG/R = 30 条关系
02b 生成结果        → 派生视图 (2 ROOT / 4 O / 5 KR / 6 NG / 3 R)
02c 写需求         → 基于某条 R 的 PRD 草案
03 评审锁定         → 锁定为 REQ-1/2/3 + 共享来源
04 画结构          → 8 节点 + 7 连线，全部 BOUND REQ + 决策
05 串动线          → 12 节点 + 12 连线 + 4 页面 + 5 校验
06 交付            → 3 文档 + 7 项 preflight + 下一轮 Prompt
```

---

## 4. 数据对象总览（从原型示例数据反推）

| 对象 | 字段（最小集） | 出现阶段 |
|---|---|---|
| **Material (M)** | id, title, body, lane | 02 |
| **Scene (S)** | id, title, body, lane | 02 / 02c |
| **Constraint (C)** | id, title, body, kind=hard/soft | 02 / 02c / 03 |
| **Cluster (G)** | id, title, body, state=ready/explore | 02 |
| **Objective (O)** | idx, text, krs[], ngs[], children[], source | 02 / 02b |
| **KR / NG** | idx, text, metric?, suffix?, ai? | 02 / 02b |
| **Question (Q)** | id, title, body | 01b / 02 / 02c |
| **Requirement (R / REQ)** | id, title, state(ready/draft/candidate/blocked/later), priority(P0/P1/P2), conclusion, demand, sources[], imp/urg | 02 / 02b / 02c / 03 / 04 / 05 / 06 |
| **Decision (D)** | id, title, body | 02c / 04 / 06 |
| **StructureNode** | id, kind(table/service/api/event/rule), title, fields[], req, from, x, y | 04 |
| **Edge (架构)** | from, to, label, side[2] | 04 |
| **PageNode** | id, kind(page/action/request/condition/state/branch), title, caption, meta, screen?(mini UI), pos, req, contract, selected? | 05 |
| **FlowEdge** | id, label, result, lane, path | 05 |
| **AcceptanceItem** | text, checked | 02c / 06 |
| **Attachment** | name, type, meta, state(已关联/待确认) | 02c |
| **DeliverableDoc** | name, state, meta, content | 06 |
| **CopilotMessage** | role(user/ai), body, suggestion?{title,tag,body,acceptLabel} | 全部阶段 |

> 上述对象的 ID 命名约定（M0/S1/G1/O1/K1/N1/R1/D1/REQ-1/P1/A1/R1/C1/S1/E1）已在原型中体现，并被 Copilot 的"来源串"沿用。

---

## 5. 三个最终交付产物（06 输出物）

1. **`implementation-contract.md`**
   - 7 章固定结构：目标与成功标准 / 范围与非范围 / 需求锚点矩阵 / 数据模型 / 服务与接口 / 规则 / 前端动线。
   - 自动生成；包含来源到 REQ / 决策 / 数据库表 / API / FeeRule 的全部交叉引用。
2. **`graph-document.json`**
   - schema v2，20 节点 / 18 连线，机器可读形态的全图谱。
3. **`acceptance-checklist.md`**
   - 14 条验收项，绑定到 02 需求合同 + 04 结构 + 05 动线。
4. **下一轮 Prompt**
   - 模板示例："你是 Acme 后端工程师。先读 implementation-contract.md + graph-document.json，然后：1) 在 orders 表加 cancel_at / cancel_fee...；2) 新建 CancellationService + FeeRule，跑完文档第 5 章的所有 5 条规则单测..."

---

## 6. 不在视觉原型范围内（明确排除）

- **任何后端 / 数据库 / 模型** 的真实实现（原型只展示静态示例数据）。
- **真实 AI 调用与流式协议**（Copilot 的"CLAUDE HAIKU · STREAMING"是态字段，不是接口规范）。
- **多人协作 / 权限 / 评论 / 版本控制**：原型中只有"Owner Yutian Tang"、"版本 3"角标，无完整流程。
- **历史草稿 / 时间机器**（按钮存在，未展示功能形态）。
- **导出格式细节**：OpenAPI、Markdown、JSON 仅以按钮和文件名出现，未规定 schema。
- **键盘快捷键体系**：原型中只暗示了 `⌘O 全景图` / `N 新增模块` / `Esc 返回写作视图` 三个，整体未定义。
- **无障碍 / 国际化 / 移动端** 形态：当前固定 1440×920 桌面深色态。

---

## 7. 文件 ↔ 阶段 索引

| 阶段 | jsx | css |
|---|---|---|
| Shell + Sidebar + Copilot 框架 | `src/shell.jsx` | `styles/app.css`, `styles/tokens.css` |
| 00 Overview | `src/screens/overview.jsx` | `styles/screens/overview.css` |
| 01 / 01b Frame | `src/screens/frame.jsx` | `styles/screens/frame.css` |
| 02 / 02b Brainstorm + Generated | `src/screens/brainstorm.jsx` | `styles/screens/brainstorm.css` |
| 02c Requirement Detail | `src/screens/requirement-detail.jsx` | `styles/screens/requirement-detail.css` |
| 03 Decide | `src/screens/decide.jsx` | `styles/screens/decide.css` |
| 04 Architect | `src/screens/architect.jsx` | `styles/screens/architect.css` |
| 05 Storyboard | `src/screens/storyboard.jsx` | `styles/screens/storyboard.css` |
| 06 Ship | `src/screens/ship.jsx` | `styles/screens/ship.css` |
| Figma-like 画布壳 | `design-canvas.jsx` | （内嵌） |
