# AGENTS.md

> 给所有 AI 代理进入本仓库后的第一份必读。

## 1. 项目一句话

**Atlas Clarification Workbench** — 6 阶段 AI 副驾需求澄清桌面工作台（Electron 单机应用）。

## 2. 当前仓库状态

- `docs/` 与 `express-yourself-html/` 已从仓库移除。
- UI 与交互的当前来源以 `src/renderer/` 内 Vue 组件、Pinia store、CSS 和测试为准。
- 后续修改不要再引用已删除的原型目录或文档目录。

## 3. 实现原则

- 优先复用现有 Vue 3、Pinia、IPC、SQLite、CSS class 与设计 token。
- 不要引入新的视觉体系；先查 `src/renderer/styles/` 与已有页面实现。
- Stage 02 Brainstorm 当前采用固定泳道推理板 + VueFlow 关系层；画布不做自由缩放，节点删除/移动/编辑需要持久化。
- AI Copilot 建议卡是真功能，采纳操作应接到主进程写库链路，而不是只改本地状态。

## 4. 提交规范

- 使用 Conventional Commits，例如 `feat:` / `fix:` / `chore:` / `docs:` / `refactor:` / `test:`。
- 主语简洁，中文/英文均可。
- 不要在未明确请求的情况下修改历史；推送前确认目标远端与分支。
