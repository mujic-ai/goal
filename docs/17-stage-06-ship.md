# 17 · 阶段 06 · 交付（Ship / Handoff）

> **原型对应文件**（实现时样式与交互必须 1:1 对齐，详见根目录 [`AGENTS.md`](../AGENTS.md)）：
> - 结构：`express-yourself-html/src/screens/ship.jsx`
> - 样式：`express-yourself-html/styles/screens/ship.css`
>
> 路由：`/ship`。视图：`renderer/views/ShipView.vue`。
> 关联表：`deliverable_docs`、`preflight_results`、`prompt_outputs`。

---

## 1. 阶段一句话

把整个项目自动拼成 **AI 能直接读懂的实现合同 + 验收清单 + 下一轮 Prompt**。所见即所得，**禁止手工编辑**（修改在前 5 阶段）。

---

## 2. 输入 / 输出

| 输入 | 输出 |
|---|---|
| 全项目所有持久化数据 | `deliverable_docs.kind in ('contract','graph','acceptance')` |
| Preflight 7 项规则 | `preflight_results` × 7 |
| `ship/next-round-prompt` LLM | `prompt_outputs` |

---

## 3. 主区结构

```
<ShipReadyBar>     3 张文档卡（各 contract / graph / acceptance）
──────────────────────────────────────
<ShipBar>          tab 切换文档 + 操作
──────────────────────────────────────
<ShipBody>
  │ <ShipPreview>  (左) Markdown 预览
  │ <ShipOutline> (右) 章节 + Preflight + 导出
```

---

## 4. `<ShipReadyBar>`

3 张 `<ShipReadyCard>`：
| 文档 | 元数据 | 状态 badge |
|---|---|---|
| implementation-contract.md | 字数 · 章节数 · 对象数 | READY / GENERATING |
| graph-document.json | schema 版本 · 节点 / 连线 · REQ traced | READY |
| acceptance-checklist.md | 项数 · 来源 | READY |

每张卡含进度条（v1 始终 100%；v2 异步生成时显示进度）。

数据：`deliverable_docs.meta` 字段。

---

## 5. `<ShipBar>`

- 左：`VIEWING` kicker + 3 个 tab（默认 contract）。
- 右：`复制 Markdown` ghost / `推到 Repo` default（v1 占位）/ `复制下一轮 Prompt` primary。

`复制 Markdown`：
- 复制当前 tab 文档的全文 + toast。

`复制下一轮 Prompt`：
- 调 `prompt_outputs.body` 复制 + toast。

---

## 6. `<ShipPreview>` 实现合同 Markdown

### 6.1 渲染
- `markdown-it` + `shiki` 代码块高亮。
- 章节锚点：`<h2 id="goal" data-no="01">`。
- 顶部：`file-tag · auto-built` 浅色标签 + 大标题 + lede（深色提示）。
- pill 行：`04 已锁定 / N cards traced / 3 weeks scope` 等元信息。

### 6.2 7 个章节模板（生成器拼装）

| # | 章节 | 数据来源 |
|---|---|---|
| 01 | 目标与成功标准 | `projects.goal` + `requirements` 中标记为 success criteria 的描述 + KR metric |
| 02 | 范围与非范围 | `nodes` kind=cluster/scene + `nodes` kind=ng + `decisions` |
| 03 | 需求锚点矩阵 | `requirements` × `req_sources` × `structure_req_bindings` × `page_req_bindings` |
| 04 | 数据模型 | `structure_nodes` kind=table 的 fields → 代码块 |
| 05 | 服务与接口 | `structure_nodes` kind=service / api → 表 |
| 06 | 规则 | `structure_nodes` kind=rule → 自然语言 when/and/then/except |
| 07 | 前端动线 | `page_nodes` 数量 + 引用 storyboard.json |

> 章节启用通过 `config_entries.deliverable.contract.sections[]` 配置；用户可关闭某章。

### 6.3 `<LiveEdit>` 标记
- 第 5 章 `服务与接口` 包在 `<div class="live-edit">` 内：
  - 用户在 04 修改任何 service/api 节点 → 此 div 边框闪一次 iris，提示"该段已重新生成"。
  - 实现：watch `structure_nodes` 变化 → 触发 contract 局部重生成（v1 全量重生成，v2 增量）。

---

## 7. `<ShipOutline>` 右栏

### 7.1 OUTLINE
- 7 章节列表（编号 + 名称 + badge 计数）。
- 当前章 active；点击 scroll-to。

### 7.2 PREFLIGHT 校验

7 项规则：
| ID | 校验 | SQL/逻辑 |
|---|---|---|
| `req-binding` | 每个需求合同都有前后端引用 | `requirements × structure_req_bindings × page_req_bindings` |
| `struct-binding` | 每个结构对象绑定需求合同 | `structure_nodes × structure_req_bindings` |
| `api-referenced` | 所有 API 都被动线引用 | `structure_nodes(api) × page_nodes(request).caption like` |
| `request-signature` | 动线请求签名与 04 一致 | parse caption → 与 fields 对比 |
| `no-orphan-rule` | 无悬挂规则 | `structure_nodes(rule) → 至少 1 condition/state 引用` |
| `acceptance-covers-frame` | 验收清单覆盖所有 frame | `acceptance_items × page_nodes(page).id` |
| `no-conflict` | 所有矛盾已消解 | 与 02 nodes(kind=ng) vs decisions 对比 |

每项渲染：
- `✓` icon + 文案 + `passed_n / total` jump 链接（点击跳到失败项的所在阶段并 select）。

### 7.3 EXPORT
- `把三个文件递给 AI` 标题 + 段落说明。
- `下载包` primary：把 3 份 markdown + graph json + 附件打成 zip 存到 `exports/{projectId}/handoff-{date}.zip`，弹 Finder。
- `拷 Prompt` default：等同 Topbar `复制下一轮 Prompt`。

---

## 8. Topbar

| 按钮 | 行为 |
|---|---|
| `历史导出` ghost | 列出 exports 目录中的历史 zip（v1 简化弹窗） |
| `推 GitHub` default | v1 占位 |
| `复制 Prompt` primary | 同 ShipBar primary |

---

## 9. AI Copilot

- ContextBar：`在 交付 · 3 docs · 追溯校验已通过`。
- 启动消息：
  - 解释合同的来源构成。
  - `PREFLIGHT · 追溯校验通过` 卡。
  - `PROMPT · 建议的下一轮 Prompt` 卡（mono 字体多行 prompt 模板预览，含 `复制 Prompt` 按钮）。
- QuickRow：`↻ 重生成合同 / 复制 Prompt / ⬇ 下载包`。

---

## 10. 文档生成器实现要点

文件：`src/main/doc/`
- `implementation-contract.ts`：纯 TS 模板拼装，不调 LLM；输出 markdown + outline + 元数据。
- `graph-document.ts`：聚合 nodes + edges + bindings → schema v2 JSON：
  ```jsonc
  {
    "schema": "v2",
    "project": { "id": "...", "name": "...", "goal": "..." },
    "requirements": [...],
    "structure": { "nodes": [...], "edges": [...] },
    "storyboard": { "nodes": [...], "edges": [...] }
  }
  ```
- `acceptance-checklist.ts`：聚合 `acceptance_items` × REQ × page → markdown 列表。

文档生成必须**幂等**：相同输入 → 字节级相同输出（用于 git diff 友好）。

---

## 11. 推进规则
- 06 是终点，无 `推进到下一阶段` primary。
- "重新走一轮" 按钮（v2）：归档当前 deliverable 到 `archive/`，把项目 `current_stage` 重置到 01。

---

## 12. 配置项

| 配置 | 默认 | 说明 |
|---|---|---|
| `ship.contractSections` | 7 章全开 | 启用/禁用某章 |
| `ship.preflightRules` | 7 项全开 | 关闭某项规则将不阻断导出 |
| `ship.exportZip` | true | 下载包是否打 zip |
| `ship.exportPath` | `~/Library/Application Support/Atlas/exports` | |

---

## 13. 验收清单

- [ ] 3 张 `<ShipReadyCard>` 在数据齐全后 5s 内全部 READY。
- [ ] 7 个章节的 markdown 与原型示例文格式一致（表格、代码块、pill row）。
- [ ] 7 项 preflight 校验全部能跑出真实结果，不通过时禁用 `下载包`。
- [ ] `复制下一轮 Prompt` 复制内容是真正由 LLM 当前生成的，而非硬编码示例。
- [ ] 章节 outline 点击 scroll，highlight 当前章。
- [ ] 编辑 04 的 service 节点后，第 5 章 `<LiveEdit>` 边框闪一次。
- [ ] 下载包 zip 解压后内容与预览完全一致。
