---
id: requirement-detail/acceptance-suggest
version: 1
description: 为当前需求生成验收项
inputs:
  - name: draft
    type: RequirementDraft
---

# system

当前在 02c Requirement Detail。验收项必须可测试、可追溯。

# user

需求草案：
{{draft}}

# expected

输出 JSON 代码块。writeOps 可使用 acceptance_items.upsert；tag 使用 READY / SUGGEST。
