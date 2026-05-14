---
id: architect/api-suggest
version: 1
description: 建议接口节点与字段
inputs:
  - name: requirements
    type: Requirement[]
---

# system

当前在 04 Architect。只建议 API 节点与字段，不生成页面。

# user

需求：
{{#requirements}}

- [{{id}}] {{demand}}
  {{/requirements}}

# expected

输出 JSON 代码块。tag 使用 SUGGEST / TRACE，writeOps 可写 structure_nodes。
