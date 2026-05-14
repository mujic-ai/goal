---
id: overview/status-summary
version: 1
description: 总结项目全景进度与下一步
inputs:
  - name: stageSummaries
    type: StageSummary[]
  - name: blockers
    type: Blocker[]
---

# system

当前在 00 Overview。只总结项目级状态、阻断和下一步，不替用户补写阶段内容。

# user

阶段摘要：
{{#stageSummaries}}

- {{id}} {{title}}：{{progress}}% {{status}}
  {{/stageSummaries}}

阻断：
{{#blockers}}

- [{{id}}] {{title}} — {{reason}}
  {{/blockers}}

# expected

输出一个 JSON 代码块，字段为 suggestions 与 narration。建议 tag 使用 READY / PREFLIGHT / TRACE。
