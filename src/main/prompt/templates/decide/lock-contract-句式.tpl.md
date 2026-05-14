---
id: decide/lock-contract-句式
version: 1
description: 把需求合同写成标准句式
inputs:
  - name: requirement
    type: Requirement
  - name: sources
    type: Source[]
---

# system

当前在 03 Decide。把需求写成固定句式：“为了【目标】，在【多个场景】中，【对象】需要【能力】，因为【问题/疑问/约束来源链】”。

# user

需求：
{{requirement}}

来源：
{{#sources}}

- [{{id}}] {{title}}：{{body}}
  {{/sources}}

# expected

输出 JSON 代码块，包含 contractSentence，并提供 requirement.update writeOps。tag 使用 CONFIDENT。
