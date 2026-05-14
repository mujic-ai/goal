# 12 · 阶段 01 · 立目标 + 01b 立案复核

> **原型对应文件**（实现时样式与交互必须 1:1 对齐，详见根目录 [`AGENTS.md`](../AGENTS.md)）：
> - 结构：`express-yourself-html/src/screens/frame.jsx`（含 `FrameScreen` / `FrameCopilot` / `FrameFocus` 三个组件）
> - 样式：`express-yourself-html/styles/screens/frame.css`
>
> 路由：`/frame` `<FrameView>` + `/frame/focus` `<FrameFocusView>`。
> 关联表：`briefs`、`anchors`。

---

## 1. 阶段一句话

01 让用户**用一段话**说清要做什么。**不在这里拆 OKR**——案由锚点（BIG GOAL / BOUNDARY / UNKNOWN）由 AI 实时摘出，01b 用沉浸视图复核。

---

## 2. 输入 / 输出

| 输入 | 输出 |
|---|---|
| 用户在编辑器自由书写 | `briefs.body` + `briefs.highlights[]` |
| 用户粘贴 PRD（v1 占位）| 同上 |
| AI 抽取请求 | `anchors[]`（big_goal / boundary / unknown） |
| 锁定目标 | `projects.current_stage = 'brainstorm'` + 触发 02 初始化（M0 = brief 摘要） |

---

## 3. 01 写作视图（`/frame`）

### 3.1 主区结构

```
┌──────────────────────────┬──────────────────┐
│ <FrameWrite>             │ <CaseAnchorList> │
│  - 大问题标题             │  - col-head      │
│  - 副标题                 │  - 提示行        │
│  - <FrameEditor>         │  - obj-stack     │
│    (rich highlight)      │     · G0 BIG     │
│  - editor foot           │     · B1 BOUND   │
│    · 字数 · 自保 · live  │     · Q UNKNOWN  │
│    · paste / polish      │     · + 补线索    │
└──────────────────────────┴──────────────────┘
                  <FrameFootBar>
```

### 3.2 `<FrameEditor>`

- **底层富文本**：`@tiptap/vue-3` + 自定义 `keep` / `pick` mark。
- 用户输入纯文字；AI 通过 `frame/extract-anchors` 模板返回 `highlights: [{type:'pick'|'keep', start, end}]`，前端把 mark 应用上去（形成原型的双色高亮）。
- 闪烁光标用 `<span class="cursor"/>` CSS 动画。
- 防抖 2s 自动保存（IPC `frame:save-brief`）。
- 写入时同步触发一次 `frame:extract-anchors`，结果回调更新 `anchors[]`。

### 3.3 编辑器底部条

| 元素 | 行为 |
|---|---|
| `184 字 · 自动保存于 14:22` | 计字 + 实时时间 |
| `AI 正在听` 圆点 | LLM 流式中常亮 |
| `粘贴 PRD` ghost | v1 占位（toast）|
| `让 AI 润色` ghost | 调 `frame/polish-brief`，把建议显示在 Copilot |

### 3.4 `<CaseAnchorList>`

- 标题 `Case anchors`、`AI · LIVE` badge、计数 `1 goal · 7 clues`、`⤢` 按钮跳 01b。
- 提示行强调"写作视图只摘案由，不让用户在这里手工拆树"。
- `obj-stack` 列表：
  - `G0 · BIG GOAL`：大目标卡（fresh 态背景闪一次）。
  - `B1 · BOUNDARY`：边界卡。
  - `Q · UNKNOWN`：未知卡。
  - `+ 补一条线索`：占位卡。
- 数据：`anchorsStore.byKind`，按 `kind` + `ord` 排序。

### 3.5 `<FrameFootBar>`

- 左：`1 个大目标 · 4 条边界 · 3 个待分析疑问` pill + `下一步：复核 01b 案由卡，或直接进入 02 · 归纳工作台`。
- 右：`进入 02 归纳工作台` primary。
  - 校验：brief 字数 ≥ 50 且至少 1 个 BIG GOAL；不通过禁用并 tooltip。

### 3.6 Topbar

| 按钮 | 行为 |
|---|---|
| `历史草稿` ghost | v1 占位 |
| `导入 PRD` default | v1 占位 |
| `锁定目标` primary | 同步 `进入 02`：把 brief 摘要写入 02 的 M0 节点，跳路由 |

---

## 4. 01b 立案复核（`/frame/focus`）

### 4.1 特殊：隐藏 Copilot
- `<Shell hideCopilot>`，沉浸式宽度。

### 4.2 主区

#### 4.2.1 顶部 toolbar
- `← 返回写作视图`
- `PROJECT BRIEF` 一句话摘要 + `▾ 展开 brief`（点开抽屉显示完整 brief）
- 右侧：`AI 提示 · 2` + `导出案由卡`

#### 4.2.2 `<CaseBoard>` 4 卡片

| 卡 | 数据来源 | 强调 |
|---|---|---|
| BIG GOAL | `anchors.kind=big_goal` 第一条 + 段落说明 | 标 `目标方向 / 待取证` |
| SCENES | 02 已有的 material 节点（前 4 条） | 这是来自 02 的"材料预览"|
| BOUNDARIES | `anchors.kind=boundary` 全部 | 标 `不能提前变成 NG` |
| UNKNOWNS | `anchors.kind=unknown` 全部 | 路由：`01b → 02 → 02b` |

> 注意：UNKNOWNS 卡里有原型示例的"……desuwa～"语气，本 PRD 视为示例文本而非协议。

#### 4.2.3 `<CaseFootBar>`
- 左：`1 个大目标 · 4 类材料 · 4 条边界 · 3 个疑问` + `Esc 或 ← 返回`。
- 右：`进入 02 归纳工作台` primary。

### 4.3 Topbar

| 按钮 | 行为 |
|---|---|
| `历史草稿` ghost | 占位 |
| `分享案由卡` default | 复制成 markdown 到剪贴板（v1 仅本地） |
| `进入 02` primary | 同上推进 |

---

## 5. AI Copilot（仅 01）

- ContextBar：`在 立目标 · 提炼案由与边界`
- 启动消息：`frame/extract-anchors` 结果 narration（"我先不拆小目标，只摘出..."）
- 持续行为：每次 brief 变化 + 防抖 5s 重新调一次 extract-anchors，差异化更新 `anchors`（带 diff 提示）。
- 建议卡示例：
  - `CLARIFY · 取消率口径先别写成 KR` → writeOps: 在 unknown 列追加 Q
  - `SUGGEST · 边界线索已摘出` → writeOps: anchor.upsert kind=boundary
- QuickRow：`帮我润色 / 还缺什么没说 / 我从 PRD 粘贴`。

---

## 6. 关键交互细节

| 行为 | 实现 |
|---|---|
| `pick` / `keep` 高亮 | 用户编辑时局部撤销；AI 重抽后整段重打 mark |
| 字数计数 | `body.replace(/\s/g, '').length` |
| `AI 正在听` 圆点 | `copilotStore.streaming.size > 0` |
| 自动保存时间 | `briefs.saved_at`，rail-foot 同步 |
| 推进按钮 disabled tooltip | "请至少写满 50 字并标出 1 个大目标" |

---

## 7. 配置项

| 配置 | 默认 | 说明 |
|---|---|---|
| `frame.autoExtractDebounceMs` | 5000 | brief 改动后多久触发 AI 重抽 |
| `frame.minWordCount` | 50 | 推进 02 的最低字数 |
| `frame.allowEmptyUnknowns` | false | 是否允许 0 个 UNKNOWN 推进 |

---

## 8. 验收清单

- [ ] 编辑器中 AI 高亮的 `pick` / `keep` 与原型完全一致（双色对比清楚）。
- [ ] 自动保存 2s 内落 SQLite，rail-foot 时间戳更新。
- [ ] AI 抽出的 anchors 实时刷新右侧列表。
- [ ] 01b 立案复核隐藏 Copilot；Esc 回到 01。
- [ ] `进入 02` 后会自动在 02 的 material 列创建一个 `M0` 节点（标题 = brief 第一句、body = brief 摘要）。
- [ ] 不满足推进条件时按钮禁用，tooltip 显式列出原因。
