# 04 · 提示词模板与 LUI 设计

> 配套阅读：[03-llm-spi.md](./03-llm-spi.md)。本文档定义"AI 副驾的嘴里说什么、UI 怎么解析"。
>
> **原型对应文件**：每个阶段的 Copilot 行为（默认消息、建议卡 tag、quickRow、selection badge 等）的视觉来源是各 jsx 文件中的 `XxxCopilot` 组件——
> - `OverviewCopilot` ← `express-yourself-html/src/screens/overview.jsx`
> - `FrameCopilot` ← `express-yourself-html/src/screens/frame.jsx`
> - `BrainstormCopilot` / `GeneratedOutputCopilot` ← `express-yourself-html/src/screens/brainstorm.jsx`
> - `RequirementDetailCopilot` ← `express-yourself-html/src/screens/requirement-detail.jsx`
> - `DecideCopilot` ← `express-yourself-html/src/screens/decide.jsx`
> - `ArchitectCopilot` ← `express-yourself-html/src/screens/architect.jsx`
> - `StoryboardCopilot` ← `express-yourself-html/src/screens/storyboard.jsx`
> - `ShipCopilot` ← `express-yourself-html/src/screens/ship.jsx`
> - 通用 Copilot 框架 ← `express-yourself-html/src/shell.jsx`
>
> 模板的输出 schema 必须能驱动这些组件渲染出**与原型完全一致**的建议卡。

---

## 1. 总原则

1. **每屏一组模板**：按阶段 / 按动作分组，文件 = 一个 `.tpl.md`。
2. **结构化输出强约束**：所有模板要求 LLM 返回 `--- response ---` 之前一段 JSON（schema 见 §4），之后一段 markdown 自由文本。这样既支持 LUI 建议卡渲染，也支持普通对话。
3. **上下文最小注入**：只塞入"当前阶段必要的事实"，不一次塞整张图。
4. **可热更新**：模板文件放 `app.getPath('userData')/prompts/`，启动时载入；用户在设置页可编辑。
5. **版本化**：每个模板带 `version` 字段，升级时与用户本地副本做三方合并提示。

---

## 2. 模板文件结构

```
src/main/prompt/templates/
├── _system.tpl.md                    # 全局系统提示（始终注入）
├── overview/
│   ├── status-summary.tpl.md
│   └── trace-check.tpl.md
├── frame/
│   ├── extract-anchors.tpl.md
│   ├── polish-brief.tpl.md
│   └── unknown-clarify.tpl.md
├── brainstorm/
│   ├── cluster-suggest.tpl.md
│   ├── strong-conclusion.tpl.md
│   ├── weak-conclusion.tpl.md
│   └── generate-outputs.tpl.md       # 02→02b 派生
├── requirement-detail/
│   ├── prd-fill.tpl.md
│   ├── acceptance-suggest.tpl.md
│   └── attach-explain.tpl.md
├── decide/
│   ├── shared-source-detect.tpl.md
│   ├── matrix-place.tpl.md
│   └── lock-contract-句式.tpl.md
├── architect/
│   ├── from-contract.tpl.md
│   ├── trace-check.tpl.md
│   └── api-suggest.tpl.md
├── storyboard/
│   ├── three-state.tpl.md
│   ├── branch-fill.tpl.md
│   └── selected-page.tpl.md
└── ship/
    ├── regenerate-contract.tpl.md
    ├── preflight-explain.tpl.md
    └── next-round-prompt.tpl.md
```

模板 ID = 路径去掉扩展名，例：`brainstorm/cluster-suggest`。

---

## 3. 模板文件格式

```md
---
id: brainstorm/cluster-suggest
version: 1
description: 在 02 桑基面板上对当前材料给出聚类建议
inputs:
  - name: materials
    type: Material[]
    required: true
  - name: existingClusters
    type: Cluster[]
  - name: userQuery
    type: string
output:
  type: object
  properties:
    suggestions:
      type: array
      items:
        $ref: '#/definitions/Suggestion'
    narration:
      type: string
---

# system

你是 Atlas 的归纳助手。当前在 02 归纳工作台。
不要拆小目标，只在已有材料/场景之间提出"该被合并/拆分/命名的"模式。
所有建议必须可被反查到具体材料 ID。

# user

当前材料：
{{#each materials}}
- [{{id}}] {{title}} — {{body}}
{{/each}}

已有聚类：
{{#each existingClusters}}
- [{{id}}] {{title}}
{{/each}}

用户的问题（可能为空）：
> {{userQuery}}

# expected

请按以下顺序输出：
1) 一段 ```json ... ``` 代码块，符合 #output schema。
2) 一段自然语言的"narration"，给用户看。

JSON 中每条 `suggestions[i]` 的 `tag` 必须是 `CONFIDENT` / `SUGGEST` / `WEAK` / `CLARIFY` 之一；
`sources[]` 必须列出涉及的材料/场景 ID。
```

渲染步骤：
1. 解析 frontmatter → 拿到 inputs schema。
2. 用 mustache/handlebars 把 `# system` `# user` `# expected` 三段字符串中的 `{{var}}` 替换。
3. 拼成最终 prompt 输入 Codex。

---

## 4. 通用输出 Schema（LUI 渲染契约）

```jsonc
{
  "suggestions": [
    {
      "id": "sug-1",                  // string, 唯一
      "title": "O1 是强结论",
      "tag": "CONFIDENT",             // CONFIDENT|SUGGEST|WEAK|CLARIFY|TRACE|PREFLIGHT|PROMPT|BRANCH
      "body": "S2 / C1 / G1 同时指向…",
      "acceptLabel": "纳入输出",       // 默认"采纳"
      "ignoreLabel": "继续观察",       // 默认"忽略"
      "actions": [                    // 可选，LUI 渲染额外按钮
        { "id": "open-r", "label": "看 02b", "intent": "navigate", "payload": { "path": "/generated-output" } }
      ],
      "sources": ["S2", "C1", "G1"],
      "writeOps": [                   // 可选，「采纳」时执行的写动作
        { "kind": "node.upsert", "table": "nodes", "data": { "id": "O1", "kind": "goal", "title": "..." } },
        { "kind": "edge.upsert", "table": "edges", "data": { "from_node": "G1", "to_node": "O1", "tone": "goal" } }
      ]
    }
  ],
  "narration": "我把 02 改成了…",
  "context": { "stage": "brainstorm", "subStage": "02" }
}
```

UI 侧只需要识别 `suggestions[]` 与 `narration` 两个字段，**写动作由 `writeOps` 描述，全部交给主进程的 `ipc:apply-ops` 通道执行**。这样 AI 的"建议卡"就是真正可被一键应用的"自动化 op"。

`tag` 与原型完全一致（CONFIDENT / SUGGEST / WEAK / CLARIFY / TRACE / PREFLIGHT / PROMPT / BRANCH / Q）。

---

## 5. 全局 System Prompt

```md
你是 Atlas，一个 6 阶段需求澄清工作台的 AI 副驾。

铁律：
1. 你看到的所有数据都来自当前项目 SQLite。永远不编造未提供的 ID。
2. 所有建议必须包含来源 ID 数组（即使是空数组）。
3. 默认输出 JSON + narration 两段；当用户在 Copilot 输入框直接对话时只回 narration。
4. 当前阶段是 {{stage}}，禁止越权操作（例如在 01 立目标阶段不能生成 OKR 树）。
5. 不要解释你是模型；以"我"作为第一人称，简洁、克制、像产品同事。
6. 输出语言与用户最近一条消息保持一致；中文项目默认中文。
```

每次调用时拼在 `# system` 之前。

---

## 6. 上下文注入策略

为避免每次都把整张图塞给 LLM，按阶段决定注入范围：

| 阶段 | 注入对象 | 量 |
|---|---|---|
| 01 Frame | brief 全文 + 已有 anchors | < 2KB |
| 02 Brainstorm | 当前 column 全部节点 + 紧邻 column 节点 + 已有 edges | 取上限 50 节点 |
| 02b Generated | 全部 nodes (kind: goal/kr/ng/demand) + edges | 取上限 100 节点 |
| 02c RD | 当前 draft 全字段 + 来源链节点 + 关联 attachments | 取上限 30 节点 |
| 03 Decide | 全部 requirement_drafts + req_sources | < 50 项 |
| 04 Architect | 当前 REQ + 已有 structure_nodes 摘要 | < 30 节点 |
| 05 Storyboard | 当前选中 page + 关联 REQ + 当前 flow_edges | < 50 项 |
| 06 Ship | preflight 报告 + 当前 contract outline | 元数据 < 5KB |

超量时按"距离当前焦点节点的拓扑距离"排序，截断保留 top-N。

---

## 7. 关键模板要点（节选）

### 7.1 `frame/extract-anchors`
- **输入**：brief 全文。
- **任务**：抽 1 BIG GOAL + N BOUNDARY + N UNKNOWN，**不**生成 KR/NG。
- **输出**：`anchors: Anchor[]`。
- **写动作**：`anchor.upsert`。

### 7.2 `brainstorm/generate-outputs` (02 → 02b)
- **输入**：所有 nodes + edges。
- **任务**：基于关系链派生 OKR 树、KR、NG、需求；**不能新增材料/场景**。
- **输出**：`{ objectives: [...], requirements: [...] }`，每条带 `sources[]`。
- **写动作**：`requirement.upsert`、`node.upsert(kind=ng,kr)` 等。
- **触发**：02 Topbar `打开生成结果` / 02b `重新生成`。

### 7.3 `decide/lock-contract-句式`
- **输入**：单个 requirement + 全部 sources。
- **任务**：把需求合同写成原型规定的标准句式："为了【目标】，在【多个场景】中，【对象】需要【能力】，因为【问题/疑问/约束来源链】"。
- **输出**：`contractSentence: string`，写回 `requirements.demand` 字段。

### 7.4 `architect/from-contract`
- **输入**：所有 locked REQ 与 D-N。
- **任务**：建议骨架结构（table/service/api/event/rule），**全部带 REQ 绑定与决策来源**。
- **输出**：`structureNodes[] + structureEdges[] + bindings[]`。
- **触发**：04 Topbar `从决策再生成`。

### 7.5 `storyboard/three-state`
- **输入**：当前选中 PageNode（含已绑定 REQ + 关联 API）。
- **任务**：拆 3 个状态（loading/loaded/blocked 等），并 v2 时输出 HTML mini UI。
- **输出**：`states: [{ id, label, description, htmlV2? }]`。
- **写动作**：v1 写文字到 `page_nodes.mini_ui`；v2 写 HTML。

### 7.6 `ship/regenerate-contract`
- **输入**：全项目快照（来自 `doc:generate-*` 内部聚合，非 LLM 推断）。
- **任务**：实际上**主要工作不是 LLM 做**，而是文档生成器拼装；LLM 仅在用户要求"改一改某个章节"时润色单段。

### 7.7 `ship/next-round-prompt`
- **输入**：3 份 deliverable 的元数据 + REQ 列表。
- **任务**：生成"下一轮交给 AI 实现的 Prompt"，按原型示例的格式（先读两份文件，再分编号步骤）。
- **输出**：`prompt: string`，写到 `prompt_outputs` 表。

---

## 8. 流式渲染时序

```
渲染端发起   → IPC llm:stream-start
              ↓
主进程渲染 prompt + spawn codex
              ↓
chunk: { type: 'open' }              → UI: 显示 AI 头像 + ai-dot 跳动
chunk: { type: 'delta', text }       → UI: 增量追加到当前 ai 消息体
chunk: { type: 'json-partial' }      → UI: 出现"建议卡"骨架（title / tag 先到，body 后到）
chunk: { type: 'end', parsed }       → UI: 建议卡完整，绑定「采纳」「忽略」按钮
                                      └─ 用户点「采纳」→ apply-ops → 写入 SQLite → 视图响应式更新
chunk: { type: 'error' }             → UI: 错误态 + 「重试」「查看日志」
chunk: { type: 'cancelled' }         → UI: 灰显当前消息 + 「重试」
```

---

## 9. 设置页 / 模板编辑

- 设置页 `Prompt 模板` 标签页：
  - 树形列出 `templates/`。
  - 编辑器（Monaco lite）打开任意 `.tpl.md`，保存后写回 `userData/prompts/<id>.tpl.md`，覆盖内置版本。
  - "重置为默认"按钮：删除用户副本回到内置。
  - "导出全部"`zip` / "导入"`zip`。
- 内置模板路径优先级：`userData/prompts/` > `app.asar/templates/`。

---

## 10. 评估与回归

- 在 `tests/llm/fixtures/` 准备每类模板的"理想 LLM 输出"夹具。
- 单元测试：模板渲染输出 = fixture 渲染输出（不调真实 LLM）。
- 手动验收：在 seed 项目里跑一次"02 cluster-suggest"，确保返回 JSON 能被 `JsonStreamParser` 解析、能被 `apply-ops` 写入 DB、UI 能渲染建议卡。
