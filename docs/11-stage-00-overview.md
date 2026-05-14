# 11 · 阶段 00 · 全景图（Overview / Constellation）

> **原型对应文件**（实现时样式与交互必须 1:1 对齐，详见根目录 [`AGENTS.md`](../AGENTS.md)）：
> - 结构：`express-yourself-html/src/screens/overview.jsx`
> - 样式：`express-yourself-html/styles/screens/overview.css`
>
> 路由：`/overview`。视图：`renderer/views/OverviewView.vue`。

---

## 1. 阶段一句话

**项目级仪表板。一屏看到所有阶段当前状态、阻塞、终点。**
不做编辑，只做导览与跳转。

---

## 2. 输入 / 输出

| 输入 | 输出 |
|---|---|
| 当前 project 全部 stage 的进度（`progressService` 计算） | 用户点击 `Station` 卡 → 跳对应阶段 |
| 当前 project 的 `requirements` / `preflight_results` | 用户点击 blocker 行 → 跳带定位的对应阶段 |
| 3 份 deliverable doc 的状态（已生成 / 待生成） | — |

---

## 3. 主区组件

### 3.1 顶部 4 卡指标条 `<OverviewStatStrip>`

| 卡 | 数据 | 视觉 |
|---|---|---|
| Project goal | `projects.goal`（取自 01 brief 提取） + 已锁定 pill + `success_criteria_count` | iris 卡背景 |
| Journey progress | 全 6 阶段加权平均进度 | 进度条 |
| Blocking issues | preflight + storyboard `warn` 项总数 | warn 色 |
| Handoff readiness | 3 份 doc 中 `READY` 数 / 3 | 进度条 |

数据来源：`useOverviewStore.fetch(projectId)` 一次性聚合（主进程 IPC `overview:summary`）。

### 3.2 星座图 `<Constellation>`

实现：**vue-flow** 自定义节点 + 自定义 SVG 边层。

- 6 个 `<StationNode>` 按 2 行 × 3 列蛇形固定坐标。
- 每张 200×140，包含：
  - `no · short`（编号 + 短英文）
  - 阶段中文名（h4）
  - 进度环（自绘 SVG，dashoffset 表示进度）
  - 一句话摘要（`overviewStore.summary[stageId]`）
  - 卡片数 pill / 阻断 pill / 完成 pill / 待启动 pill
- 边：vue-flow 用 `default` 边类型，但**自定义路径渲染器**绘制虚线 + 渐变；同行直线，跨行 S-curve；首段 green 实线。
- "YOU ARE HERE" 标记：vue-flow `<NodeOverlay>`，绑定到当前阶段节点上方。
- 连线箭头：每段终点画 iris 圆点。

### 3.3 底部 2 卡

#### 3.3.1 `<BlockerList>` —— 交付前还要收束
- 标题 + `3 ITEMS` mono 计数。
- 每行：
  - `stage-tag`：阶段编号
  - `ttl` + 子说明：来自 preflight `details[]`
  - `→ 看{阶段名}`：跳对应阶段并定位锚点

#### 3.3.2 `<DestinationCard>` —— 06 · DESTINATION
- 列出 3 份 deliverable 的文件名 + 状态（`PENDING` / `READY`）。

---

## 4. Topbar

| 按钮 | 行为 |
|---|---|
| `时间机器` ghost | v1 占位 |
| `分享` default | v1 占位（toast: 暂未实现） |
| `复制下一轮 Prompt` primary | 调 `doc:copy-next-prompt`，复制到剪贴板，toast 成功 |

Title / Subtitle：与原型一致。

---

## 5. Copilot 行为

- **Header**：`Atlas · Copilot` / `CLAUDE HAIKU · 项目级洞察`。
- **ContextBar**：`在 全景图 · 我看着所有阶段`。
- **首屏消息**（启动后自动调一次 `overview/status-summary` 模板）：
  - 一段项目状态总结 narration。
  - 一张 `TRACE` 建议卡：建议跑追溯校验（writeOps: navigate to `/ship` 跑 preflight）。
  - 一段提示文字（ink-3）：下一步不是继续加图，而是校验。
- **QuickRow**：
  - 总结一下进度 → `overview/status-summary`
  - 列出全部风险 → `overview/trace-check`
  - ⏭ 下一步该做什么 → `overview/next-step`

---

## 6. 数据流

```
OverviewView.onMounted
  → useOverviewStore.fetch(projectId)
      → IPC overview:summary
          → main: 多 repo 聚合（projects + nodes counts + requirements + preflight + docs）
          → 返回 { stats, stations, blockers, deliverables }
  → useCopilot.boot('overview')
      → llm:stream-start template='overview/status-summary'
```

---

## 7. 配置项

| 配置 | 默认 | 说明 |
|---|---|---|
| `overview.autoBootCopilot` | true | 进入 overview 是否自动跑一次状态总结 |
| `overview.summaryDebounceSec` | 60 | 数据变化后下次自动总结的最短间隔 |

---

## 8. 验收清单

- [ ] 6 个 station 卡的位置、连线形状与原型一致。
- [ ] 当前阶段（`projects.current_stage`）会显示 YOU ARE HERE 标记并加 ping 动画。
- [ ] 点 station → 立即跳 `/{stage}`，且左侧 sidebar 当前态高亮。
- [ ] 点 blocker `→` → 跳对应阶段并 scroll/select 到那一项。
- [ ] 切回 overview 后 Copilot 历史保留。
- [ ] 当 Codex CLI 不可用时，自动总结不触发，但其他显示不受影响。
