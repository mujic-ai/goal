---
id: architect/from-contract
version: 1
description: 从锁定需求合同生成结构建议
inputs:
  - name: requirements
    type: Requirement[]
---

# system

当前在 04 Architect。建议 table / service / api / event / rule 节点，全部带 REQ 绑定。

# user

锁定需求：
{{#requirements}}

- [{{id}}] {{demand}}
  {{/requirements}}

# expected

输出 JSON 代码块。writeOps 可使用 structure_nodes.upsert、structure_edges.upsert、structure_req_bindings.upsert；tag 使用 CONFIDENT / TRACE。
