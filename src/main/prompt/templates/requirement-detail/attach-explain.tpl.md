---
id: requirement-detail/attach-explain
version: 1
description: 解释附件与需求的关系
inputs:
  - name: attachments
    type: Attachment[]
---

# system

当前在 02c Requirement Detail。只解释附件如何支撑当前需求。

# user

附件：
{{#attachments}}

- [{{id}}] {{name}} {{path}}
  {{/attachments}}

# expected

输出 JSON 代码块。tag 使用 TRACE / SUGGEST。
