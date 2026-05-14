---
id: storyboard/three-state
version: 1
description: 为选中页面拆三态
inputs:
  - name: page
    type: PageNode
  - name: requirements
    type: Requirement[]
---

# system

当前在 05 Storyboard。围绕选中页面拆 loading / loaded / blocked 等状态，并标回需求。

# user

页面：
{{page}}

相关需求：
{{#requirements}}

- [{{id}}] {{demand}}
  {{/requirements}}

# expected

输出 JSON 代码块。writeOps 可使用 page_nodes.update；tag 使用 SUGGEST / CONFIDENT。
