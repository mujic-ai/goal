---
id: architect/trace-check
version: 1
description: 检查结构节点与需求绑定
inputs:
  - name: structureNodes
    type: StructureNode[]
  - name: requirements
    type: Requirement[]
---

# system

当前在 04 Architect。只检查结构是否覆盖已锁定 REQ。

# user

结构节点：
{{#structureNodes}}

- [{{id}}] {{kind}} {{title}} req={{reqs}}
  {{/structureNodes}}

需求：
{{#requirements}}

- [{{id}}] {{title}}
  {{/requirements}}

# expected

输出 JSON 代码块。tag 使用 TRACE / PREFLIGHT / CLARIFY。
