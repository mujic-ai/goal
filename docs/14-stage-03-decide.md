# 14 · 阶段 03 · 评审锁定

> **原型对应文件**（实现时样式与交互必须 1:1 对齐，详见根目录 [`AGENTS.md`](../AGENTS.md)）：
> - 结构：`express-yourself-html/src/screens/decide.jsx`
> - 样式：`express-yourself-html/styles/screens/decide.css`
>
> 路由：`/decide`。视图：`renderer/views/DecideView.vue`。
> 关联表：`requirements`、`req_sources`、`decisions`。

---

## 1. 阶段一句话

复核 02 生成的目标、KR、NG 与需求合同。**只做取舍、优先级、交付锁定**，不再产生新结论。

---

## 2. 输入 / 输出

| 输入 | 输出 |
|---|---|
| `requirement_drafts.status='review-ready'` 全集 | `requirements`（REQ-N）+ `req_sources` 锁定 |
| 02 全部 nodes（用作来源 chip） | `decisions` D-N 形成 |
| 当前 `axis_method` | `requirement.locked_at` |

---

## 3. 主区结构

```
<DecideToolbar>
  ──────────────────────────────────────────────
  <DecideMatrix>             │ <DemandBundlePanel>
   2x2 matrix + 卡片             复核生成需求列表
   <DemandMatrixCard>            <DemandBundle>
   <AddDemandPlaceholder>        ── SHARED SOURCES ──
   <MethodNote>                  <SharedSourceRow>
  ──────────────────────────────────────────────
<DecideOutputs>
  02 输出 → 交付合同
  <DecideOutputCard> × N
```

---

## 4. `<DecideToolbar>`

- 左：`REVIEW METHOD` kicker + `<MethodTabs>` 4 个评审象限：
  | id | label |
  |---|---|
  | requirement | 需求：重要性 × 紧急性（默认 active） |
  | question | 疑问：风险 × 验证成本 |
  | constraint | NG：硬度 × 可协商 |
  | goal | 目标：置信度 × 依赖 |
- 右：4 个来源色 chip（场景 / 共享约束 / 待证疑问 / 生成需求）+ `换一套象限` default + `锁定合同` primary。

切换 method 时：
- 矩阵的 X/Y 含义切换（坐标 ticks 文案换）。
- 卡片来源切换：`requirement` → `requirements`；`question` → `nodes` 中 kind=question；`constraint` → kind=constraint；`goal` → kind=goal。
- 卡片在矩阵中的坐标存到对应实体的 `imp/urg`（或 `risk/cost` 等同名列），切换 method 时使用各自字段，不互相覆盖。

---

## 5. `<DecideMatrix>`

- 不用 vue-flow（4 张固定卡 + N 张可拖拽小卡），直接 absolute 定位。
- 4 个 quad（左上 SCHEDULE / 右上 FORM DEMAND / 左下 PARK / 右下 SMALL FIX），每个 quad 显示口诀。
- 卡片 `<DemandMatrixCard>`：
  - 用 CSS `left = urg%`、`top = (100-imp)%` 定位。
  - 拖拽时实时 onDrag 计算新坐标 → onDragEnd 写库。
  - 内容：ID + 优先级 + 标题 + 结论 + 来源 chips（前 5 + `+N` overflow）。
  - state 配色：ready (iris) / blocked (amber) / later (ink)。
- `<AddDemandPlaceholder>` 浮动按钮 `+ 补一个需求候选`：在矩阵中央点击 → 在矩阵中新建一个 candidate 卡（同步触发 02 创建一个 demand 节点）。
- `<MethodNote>`：固定提示卡"需求标签 只复核 02 的输出..."。

---

## 6. `<DemandBundlePanel>`

- Head：`DEMAND BUNDLES · 复核生成需求` + `+ 补需求` primary。
- `<DemandBundle>` 列表：每张 bundle =
  - ID + 优先级
  - 标题 + 一句话需求
  - 来源 chips + `+来源` 按钮
- `<SharedSourceBox>`：`SHARED SOURCES` 标签 + 行（来源 ID + 标题 + 影响 R 列表）。
  - 数据来自 `req_sources WHERE is_shared=1`。

`+来源` 按钮：弹出 picker，从全部 02 节点中选；写 `req_sources`。

---

## 7. `<DecideOutputs>`（底部）

- `02 输出 → 交付合同` + 副标题。
- 每条 requirement 一张 `<DecideOutputCard>`：
  - tag：`✓ CONCLUSION #N` / `! CONCLUSION #N` / `? CONCLUSION #N`（按 state）
  - kicker：`FROM N SOURCES`
  - h5：结论
  - p：`{sources.join(' / ')} 共同支撑；若来源不足，退回 02 继续归纳。`
  - output-line：`需求 R · 内容 · 优先级`

---

## 8. Topbar

| 按钮 | 行为 |
|---|---|
| `切换轴` ghost | 等同点击 `<MethodTabs>` 切换 |
| `自动落位` default | 调 `decide/matrix-place` 模板，AI 根据来源数量、决策复杂度、先验权重给出建议坐标，写库并动画移动卡片 |
| `进入 04` primary | 校验后跳 `/architect` |

`锁定合同` 行为：
- 把当前 review-ready drafts 全部写为 `requirements`（保留 ID 自增 REQ-1/2/3）。
- 调 `decide/lock-contract-句式` 模板，对每条 requirement 生成"为了…在…对象需要…因为…"标准句式，写到 `requirements.demand`。
- 自动派生 D-N（D1 由"重要 + 紧急"的第一条决策合并，等等；规则细节由模板内 LLM 决定）。

---

## 9. Copilot

- Header：`推理画布 / 当前：输出复核方法`。
- ContextBar：`复核 02 输出 · 3 个需求候选`。
- 默认消息（多张 `<dc-queue-item>` 风格）：
  - `R2 · 生成需求` 写需求建议（writeOps: navigate 到 02c）
  - `共享来源` C2 复用 / 拆分（writeOps: req_sources.is_shared 切换）
  - `新增规则` 提示（writeOps: 无）
  - 末段："锁定后我会把需求合同写成：为了…" 标准句式提示
- QuickRow：直接以建议卡为主，QuickRow 仅 1 行（按需）。

`shared-source-detect` 模板自动跑：每次进入 03 检查跨 R 重复来源 → 主动出建议。

---

## 10. 推进 04 校验

- 至少 1 条 `requirements.state='ready'`。
- 每条 ready REQ 都有 ≥ 1 条来源。
- D-N 已生成（`decisions.count > 0`）。
- 不通过时按钮禁用 + Copilot 弹 PREFLIGHT 卡。

---

## 11. 配置项

| 配置 | 默认 | 说明 |
|---|---|---|
| `decide.defaultMethod` | requirement | 进入页默认评审象限 |
| `decide.autoSharedDetect` | true | 是否自动跑共享来源检测 |
| `decide.lockNeedsAllReady` | false | 锁定时是否要求所有 R 都 ready |

---

## 12. 验收清单

- [ ] 4 个评审象限切换正确；每种 method 有自己的 ticks 文案。
- [ ] 卡片拖动后位置入库；切回页面位置不变。
- [ ] `+ 补一个需求候选` 中央可创建 candidate。
- [ ] `锁定合同` 后 02b 中对应 draft 状态变为 `locked`，且 04 顶部 REQ 锚点条出现新 REQ。
- [ ] 共享来源跨 R 不重复创建，仅一条记录 + `binds` 多个。
- [ ] DecideOutputCard 数量与 ready/blocked/later 计数一致。
