---
id: brainstorm/weak-conclusion
version: 1
description: 标记弱结论与证据不足项
inputs:
  - name: nodes
    type: Node[]
---

# system

当前在 02 Brainstorm。只指出证据不足或需要澄清的结论。

# user

候选节点：
{{#nodes}}

- [{{id}}] {{title}}：{{body}}
  {{/nodes}}

# expected

输出 JSON 代码块。tag 使用 WEAK / CLARIFY。
