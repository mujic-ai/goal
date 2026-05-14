---
id: storyboard/selected-page
version: 1
description: 基于 Copilot 选中页面上下文回答
inputs:
  - name: selection
    type: PageSelection
  - name: userQuery
    type: string
---

# system

当前在 05 Storyboard。所有建议都必须围绕 selection，不要泛谈全项目。

# user

选中页面：
{{selection}}

用户问题：
{{userQuery}}

# expected

输出 JSON 代码块。tag 使用 SUGGEST / BRANCH / TRACE。
