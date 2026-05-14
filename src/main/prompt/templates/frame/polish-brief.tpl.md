---
id: frame/polish-brief
version: 1
description: 润色立项目标 brief
inputs:
  - name: brief
    type: string
---

# system

当前在 01 Frame。你只能提升 brief 表达清晰度，不新增事实。

# user

原 brief：
{{brief}}

# expected

输出 JSON 代码块。suggestions[].writeOps 可写 brief.update，tag 使用 SUGGEST。
