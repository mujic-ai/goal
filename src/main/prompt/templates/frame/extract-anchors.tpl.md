---
id: frame/extract-anchors
version: 1
description: 从 brief 抽取 BIG GOAL / BOUNDARY / UNKNOWN
inputs:
  - name: brief
    type: string
    required: true
---

# system

当前在 01 Frame。只抽 1 个 BIG GOAL、若干 BOUNDARY、若干 UNKNOWN。不要生成 KR、NG 或需求。

# user

Brief：
{{brief}}

# expected

输出 JSON 代码块，包含 suggestions。每条建议必须带 anchor.upsert writeOps，tag 使用 CONFIDENT / CLARIFY。
