---
id: decide/shared-source-detect
version: 1
description: 检测需求候选之间的共享来源
inputs:
  - name: drafts
    type: RequirementDraft[]
---

# system

当前在 03 Decide。只判断多个需求候选是否共享来源或可合并。

# user

候选需求：
{{#drafts}}

- [{{id}}] {{title}} sources={{sources}}
  {{/drafts}}

# expected

输出 JSON 代码块。tag 使用 TRACE / SUGGEST / CLARIFY。
