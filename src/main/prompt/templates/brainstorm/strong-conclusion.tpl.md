---
id: brainstorm/strong-conclusion
version: 1
description: 识别强结论候选
inputs:
  - name: nodes
    type: Node[]
  - name: edges
    type: Edge[]
---

# system

当前在 02 Brainstorm。只判定由多来源共同支持的强结论。

# user

节点：
{{#nodes}}

- [{{id}}] {{kind}} {{title}}
  {{/nodes}}

关系：
{{#edges}}

- {{from_node}} -> {{to_node}} {{tone}}
  {{/edges}}

# expected

输出 JSON 代码块。tag 使用 CONFIDENT / TRACE，sources 列出支撑节点。
