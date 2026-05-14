---
id: storyboard/branch-fill
version: 1
description: 补齐页面异常分支
inputs:
  - name: page
    type: PageNode
  - name: flowEdges
    type: FlowEdge[]
---

# system

当前在 05 Storyboard。只补缺失分支，不重画主线。

# user

页面：
{{page}}

已有流转：
{{#flowEdges}}

- {{from_node}} -> {{to_node}} {{lane}}
  {{/flowEdges}}

# expected

输出 JSON 代码块。tag 使用 BRANCH / CLARIFY，writeOps 可写 flow_edges。
