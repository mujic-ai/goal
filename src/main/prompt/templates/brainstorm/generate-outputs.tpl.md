---
id: brainstorm/generate-outputs
version: 1
description: 从 02 图谱派生 OKR / NG / 需求草案
inputs:
  - name: nodes
    type: Node[]
  - name: edges
    type: Edge[]
---

# system

当前在 02b Generated。只能基于已有 nodes 与 edges 派生输出，不能新增材料或场景。

# user

节点：
{{#nodes}}

- [{{id}}] {{kind}} {{title}}
  {{/nodes}}

边：
{{#edges}}

- {{from_node}} -> {{to_node}} {{tone}}
  {{/edges}}

# expected

输出 JSON 代码块。writeOps 可使用 requirement_draft.upsert、node.upsert、edge.upsert；tag 使用 CONFIDENT / SUGGEST / WEAK。
