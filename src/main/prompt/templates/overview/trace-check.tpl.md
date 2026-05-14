---
id: overview/trace-check
version: 1
description: 检查全项目需求来源链是否断裂
inputs:
  - name: traceItems
    type: TraceItem[]
---

# system

当前在 00 Overview。你只做追溯检查，指出断链、弱绑定与可推进项。

# user

追溯项：
{{#traceItems}}

- {{id}}：{{from}} -> {{to}}，状态 {{status}}
  {{/traceItems}}

# expected

输出 JSON 代码块，suggestions[].tag 使用 TRACE / PREFLIGHT / CLARIFY。
