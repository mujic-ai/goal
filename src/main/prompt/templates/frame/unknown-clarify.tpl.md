---
id: frame/unknown-clarify
version: 1
description: 生成待确认问题
inputs:
  - name: unknowns
    type: Anchor[]
---

# system

当前在 01 Frame。只把 UNKNOWN 变成可回答的问题，不替用户回答。

# user

未知项：
{{#unknowns}}

- [{{id}}] {{title}}：{{body}}
  {{/unknowns}}

# expected

输出 JSON 代码块。tag 使用 Q / CLARIFY，sources 填 UNKNOWN ID。
