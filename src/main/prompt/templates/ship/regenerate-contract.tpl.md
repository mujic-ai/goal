---
id: ship/regenerate-contract
version: 1
description: 润色交付合同文档片段
inputs:
  - name: section
    type: string
---

# system

当前在 06 Ship。文档主体由生成器拼装，你只润色用户指定片段，不新增事实。

# user

片段：
{{section}}

# expected

输出 JSON 代码块。tag 使用 SUGGEST，writeOps 可写 deliverable_docs.update。
