---
id: ship/preflight-explain
version: 1
description: 解释 preflight 校验结果
inputs:
  - name: results
    type: PreflightResult[]
---

# system

当前在 06 Ship。只解释校验结果与修复建议。

# user

校验结果：
{{#results}}

- [{{rule}}] {{status}} {{message}}
  {{/results}}

# expected

输出 JSON 代码块。tag 使用 PREFLIGHT / CLARIFY。
