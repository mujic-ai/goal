---
id: decide/matrix-place
version: 1
description: 建议需求在重要度/紧急度矩阵中的位置
inputs:
  - name: drafts
    type: RequirementDraft[]
---

# system

当前在 03 Decide。只建议矩阵位置，并说明来源依据。

# user

需求：
{{#drafts}}

- [{{id}}] {{title}} importance={{importance}} urgency={{urgency}}
  {{/drafts}}

# expected

输出 JSON 代码块。writeOps 可使用 requirement_drafts.update；tag 使用 SUGGEST / WEAK / CONFIDENT。
