# AGENTS.md

> 给所有 AI 代理（Cursor / Claude Code / Codex CLI / 任何其他）进入本仓库后的**第一份必读**。
> 没读完本文件就开始动手 = 违规。

---

## 1. 项目一句话

**Atlas Clarification Workbench** — 6 阶段 AI 副驾需求澄清桌面工作台（Electron 单机应用）。
完整 PRD 见 `docs/00-prd.md`；技术架构见 `docs/01-architecture.md`；任务拆解见 `docs/30-task-breakdown.md`。

---

## 2. 铁律：所有样式与交互必须 1:1 对齐 `express-yourself-html/`

- **唯一视觉来源**是 `express-yourself-html/` 下、且被 `index.html` 关联到的原型模块。
- **禁止**：
  - 在原型未明确画出的位置自作主张加按钮、弹窗、提示、emoji、动画。
  - "美化"、"现代化"、"对齐设计趋势"、"统一风格"等以代理审美为由的改动。
  - 任何"小优化"——颜色更亮一点、间距更舒服、圆角更大、阴影更软等。
  - 把原型已有的细节"简化"——例如把分级 pill 简化成单一 chip、把动效去掉。
- **必须**：
  - 配色：完全照搬 `express-yourself-html/styles/tokens.css` 中的 `oklch()` 数值与变量名。
  - 字体：`Geist` 与 `Geist Mono`，本地加载 woff2，失败回落系统字体；字号/字重/行高/字间距与原型一致。
  - 三栏宽度：`256 / 1fr / 360`；隐藏副栏时按原型规则。
  - 间距、圆角、阴影、连线粗细、动画曲线、ease 都按原型 css 中的变量与具体值。
  - 节点卡的字段顺序、按钮顺序、按钮文案（中文/英文/标点）。
  - Copilot 建议卡 tag（CONFIDENT / SUGGEST / WEAK / CLARIFY / TRACE / PREFLIGHT / PROMPT / BRANCH / Q*）的命名与颜色。
  - 桑基连线的 `strokeWidth = weight`、tone 配色映射；架构边按 source kind 着色；动线边按 lane 着色。
  - 阶段时间线节点圆环半径、描边宽度、完成态的对勾。
- **像素差异容忍度**：与原型截图对比 **≤ 2px**（`docs/00-prd.md §5.2` 验收标准）。

---

## 3. 模块 ↔ 原型文件对照表

任何代理在动手实现 / 修改某个模块前，**必须同时打开下表对应的原型文件**对照实现。

### 3.1 必须对齐视觉的模块

| docs/ 文档 | 对应原型文件（视觉来源） |
|---|---|
| `docs/10-shell-and-copilot.md` | `express-yourself-html/src/shell.jsx`<br>`express-yourself-html/styles/app.css`<br>`express-yourself-html/styles/tokens.css` |
| `docs/11-stage-00-overview.md` | `express-yourself-html/src/screens/overview.jsx`<br>`express-yourself-html/styles/screens/overview.css` |
| `docs/12-stage-01-frame.md` | `express-yourself-html/src/screens/frame.jsx`<br>`express-yourself-html/styles/screens/frame.css` |
| `docs/13-stage-02-brainstorm.md` | `express-yourself-html/src/screens/brainstorm.jsx`<br>`express-yourself-html/src/screens/requirement-detail.jsx`<br>`express-yourself-html/styles/screens/brainstorm.css`<br>`express-yourself-html/styles/screens/requirement-detail.css` |
| `docs/14-stage-03-decide.md` | `express-yourself-html/src/screens/decide.jsx`<br>`express-yourself-html/styles/screens/decide.css` |
| `docs/15-stage-04-architect.md` | `express-yourself-html/src/screens/architect.jsx`<br>`express-yourself-html/styles/screens/architect.css` |
| `docs/16-stage-05-storyboard.md` | `express-yourself-html/src/screens/storyboard.jsx`<br>`express-yourself-html/styles/screens/storyboard.css` |
| `docs/17-stage-06-ship.md` | `express-yourself-html/src/screens/ship.jsx`<br>`express-yourself-html/styles/screens/ship.css` |
| `docs/_appendix-original-spec.md` | 全部上述文件（视觉规范全集快照） |

### 3.2 不直接对齐视觉的横向文档

| docs/ 文档 | 与原型的关系 |
|---|---|
| `docs/README.md` | 文档导航 |
| `docs/00-prd.md` | 产品 PRD；视觉范围 = §3.1 全部 |
| `docs/01-architecture.md` | 技术架构；UI 输出端仍受 §3.1 约束 |
| `docs/02-data-model.md` | 数据模型；示例 seed 数据来自原型各 jsx 文件中的常量（`OKR_TREE` / `BS_NODE_DATA` / `FLOW_NODES` 等） |
| `docs/03-llm-spi.md` | LLM 抽象层；不涉及视觉 |
| `docs/04-prompt-templates.md` | Copilot 模板；输出 schema 中的 `tag` 必须与各 jsx 中 `ai-suggestion` 出现的 tag 一致 |
| `docs/30-task-breakdown.md` | 任务拆解 |

### 3.3 非关联过程稿（**禁止**作为视觉来源）

以下 HTML 文件**不在**本期实现范围，是之前的废弃过程稿，**不要**参考：
- `express-yourself-html/atlas-frame-okr-tree.html`
- `express-yourself-html/atlas-frame-okr-tree-2.html` ~ `-5.html`
- `express-yourself-html/atlas-okr-to-demand-workbench.html`
- `express-yourself-html/atlas-requirement-trace-workbench.html`

判断"是不是真实视觉来源"的唯一方法：**`express-yourself-html/index.html` 是否 import / link 它**。

---

## 4. 实现工作流（每个任务必走）

1. **先读 docs/ 中对应模块的设计文档**，弄清"做什么"。
2. **打开 §3 表格中对应的原型 jsx + css**，对照原型理解结构与样式。
3. **复制原型 css 文件**到 `src/renderer/styles/screens/`，仅做 Vue scoped 必要适配；类名一律保留。
4. **重写 jsx → Vue 3 SFC**，HTML 结构尽量与原型 JSX 同形（同样的 `<div className=...>` 层级与同名 className）。
5. **数据用 Pinia + IPC 接通**（按 `docs/01-architecture.md` 与 `docs/02-data-model.md`）。
6. **AI Copilot 调用**走 `docs/03-llm-spi.md` 的 SPI；提示词从 `docs/04-prompt-templates.md` 列出的模板里选。
7. **视觉验收**：用 Playwright 抓取与原型同尺寸（1440 × 920）截图，与 `express-yourself-html/` 对应画板对比，差异 ≤ 2px。

---

## 5. 配置默认值（凡 `[提议默认]` 不要私自改）

`docs/30-task-breakdown.md §9` 集中列了所有 `[提议默认]` 项（共 16 条）。
任何代理修改这些默认值之前，必须由人类用户拍板；否则保留默认实现。

---

## 6. 提交规范

- Conventional Commits（`feat:` / `fix:` / `chore:` / `docs:` / `refactor:` / `test:`）。
- 主语简洁，中文/英文均可。
- 多文件改动按"模块"拆 commit（一个 stage 一个 commit），便于回滚。
- 不要在未明确请求的情况下 `git push`、`git config`、`git rebase` 或修改历史。

---

## 7. 不在视觉范围内的事（PRD 已声明，避免代理"补需求"）

参见 `docs/00-prd.md §4`。简表：
- 多人协作 / 评论 / 权限 → 不做
- 移动端 / 平板适配 → 不做
- Web 部署 → 不做
- 真实业务系统接入 → 不做
- 用户体系 / 账户 → 不做
- 实时协作 / OT / CRDT → 不做

---

## 8. AI 副驾的"建议卡"是真功能，不是装饰

- 见 `docs/04-prompt-templates.md §4`。
- 每张建议卡的 `writeOps[]` 字段是**真正可被一键应用的写库操作**。
- 实现时务必把"采纳"按钮接到主进程的 `apply-ops` IPC，而不是只本地标记已采纳。

---

## 9. 还有疑问 / 决策卡点

- 任何 `[提议默认]` 标签的事项 → 找用户拍板，不要擅自改文档。
- 视觉与原型有冲突 → 以原型为准；如果原型本身有矛盾，先记 issue，不要"按理解修正"。
- 找不到原型来源 → 90% 是看到了 §3.3 的过程稿，请回到 §3.1。
