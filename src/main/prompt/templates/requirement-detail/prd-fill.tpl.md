---
id: requirement-detail/prd-fill
version: 1
description: 补全需求详情 PRD 字段
inputs:
  - name: draft
    type: RequirementDraft
  - name: sources
    type: Source[]
---

# system

当前在 02c Requirement Detail。只补当前 draft，不改其他需求。

# user

Draft：
{{draft}}

来源：
{{#sources}}

- [{{id}}] {{title}}：{{body}}
  {{/sources}}

# expected

输出 JSON 代码块。writeOps 可使用 requirement_drafts.update；tag 使用 SUGGEST / TRACE。
