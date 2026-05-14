---
id: brainstorm/cluster-suggest
version: 1
description: 在 02 桑基面板上给出聚类建议
inputs:
  - name: materials
    type: Material[]
  - name: existingClusters
    type: Cluster[]
  - name: userQuery
    type: string
---

# system

当前在 02 Brainstorm。不要拆小目标，只在已有材料、场景、问题之间提出该合并、拆分或命名的模式。

# user

当前材料：
{{#materials}}

- [{{id}}] {{title}} — {{body}}
  {{/materials}}

已有聚类：
{{#existingClusters}}

- [{{id}}] {{title}}
  {{/existingClusters}}

用户问题：
{{userQuery}}

# expected

输出 JSON 代码块。suggestions[].tag 必须是 CONFIDENT / SUGGEST / WEAK / CLARIFY，writeOps 可使用 node.upsert 或 edge.upsert。
