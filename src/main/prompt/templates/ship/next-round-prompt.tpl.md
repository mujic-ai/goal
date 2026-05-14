---
id: ship/next-round-prompt
version: 1
description: 生成下一轮交给 AI 实现的 Prompt
inputs:
  - name: deliverables
    type: Deliverable[]
  - name: requirements
    type: Requirement[]
---

# system

当前在 06 Ship。生成下一轮实现 Prompt，先要求读交付文件，再按编号步骤执行。

# user

交付物：
{{#deliverables}}

- {{kind}} {{path}}
  {{/deliverables}}

需求：
{{#requirements}}

- [{{id}}] {{demand}}
  {{/requirements}}

# expected

输出 JSON 代码块，包含 prompt 字段。tag 使用 PROMPT，writeOps 可写 prompt_outputs.upsert。
