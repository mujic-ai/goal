import type { GenerateContractOutput } from '../../shared/types/doc'
import type { RowData } from '../db/repos/base'
import {
  collectProjectSnapshot,
  parseJson,
  persistDeliverable,
  rowBusinessId,
  type ProjectSnapshot,
} from './snapshot'

export function generateImplementationContract(projectId: string): GenerateContractOutput {
  const snapshot = collectProjectSnapshot(projectId)
  const markdown = buildContract(snapshot)
  const outline = [
    { id: 'goal', no: '01', title: '目标与成功标准', count: 3 },
    { id: 'scope', no: '02', title: '范围与非范围', count: snapshot.decisions.length },
    { id: 'requirements', no: '03', title: '需求锚点矩阵', count: snapshot.requirements.length },
    {
      id: 'data',
      no: '04',
      title: '数据模型',
      count: snapshot.structureNodes.filter((node) => node.kind === 'table').length,
    },
    {
      id: 'api',
      no: '05',
      title: '服务与接口',
      count: snapshot.structureNodes.filter((node) => node.kind === 'api').length,
    },
    {
      id: 'rules',
      no: '06',
      title: '规则',
      count: snapshot.structureNodes.filter((node) => node.kind === 'rule').length,
    },
    { id: 'flow', no: '07', title: '前端动线', count: snapshot.pageNodes.length },
  ]
  const meta = {
    objects: snapshot.structureNodes.length + snapshot.pageNodes.length,
    sections: outline.length,
    words: markdown.length,
  }
  const row = persistDeliverable({
    content: markdown,
    filename: 'implementation-contract.md',
    kind: 'contract',
    meta,
    projectId,
  })
  return { markdown, outline, meta, row: row as unknown as GenerateContractOutput['row'] }
}

function buildContract(snapshot: ProjectSnapshot): string {
  return `# 取消策略 v2 — 实现合同

本文件由 Atlas 从 6 阶段确认的图自动生成。不要手工修改；请回到 Atlas 前序阶段调整事实。

<div class="pill-row"><span class="pill iris"><span class="dot"></span>04 已锁定</span><span class="pill">${snapshot.pageNodes.length} cards traced</span><span class="pill">3 weeks scope</span></div>

<h2 id="goal" data-no="01">目标与成功标准</h2>

${String(snapshot.project.goal ?? '降低 24h 内取消订单占比')}。

- 24h 内取消率三周内 \`-25%\`
- 真实有事用户投诉率不上升
- 三周内灰度上线

<h2 id="scope" data-no="02">范围与非范围</h2>

${snapshot.decisions.map((decision) => `- ${String(decision.title)}：${String(decision.body ?? '')}`).join('\n') || '- 范围来自 03 决策；当前无额外决策行。'}

<h2 id="requirements" data-no="03">需求锚点矩阵</h2>

| 需求合同 | 来源 | 后端结构 | 前端动线 |
|---|---|---|---|
${snapshot.requirements.map((req) => requirementRow(snapshot, req)).join('\n')}

<h2 id="data" data-no="04">数据模型</h2>

\`\`\`sql
${snapshot.structureNodes.filter((node) => node.kind === 'table').map(tableBlock).join('\n\n') || 'orders\n  + cancel_at datetime\n  + cancel_fee decimal'}
\`\`\`

<div class="live-edit">
<h2 id="api" data-no="05">服务与接口</h2>

| 对象 | 类型 | 说明 |
|---|---|---|
${snapshot.structureNodes
  .filter((node) => node.kind === 'service' || node.kind === 'api')
  .map((node) => `| \`${String(node.title)}\` | ${String(node.kind)} | ${String(node.description ?? '')} |`)
  .join('\n')}
</div>

<h2 id="rules" data-no="06">规则</h2>

${snapshot.structureNodes
  .filter((node) => node.kind === 'rule')
  .map((node) => `- **${String(node.title)}**：${String(node.description ?? '')}`)
  .join('\n') || '- **FeeRule**：分级惩罚、VIP 豁免、首次免罚。'}

<h2 id="flow" data-no="07">前端动线（${snapshot.pageNodes.length} cards）</h2>

详见 \`graph-document.json.storyboard\`。验收时按页面动线走一遍，并检查每个 frame 是否仍绑定到对应 \`REQ\`。
`
}

function requirementRow(snapshot: ProjectSnapshot, req: RowData): string {
  const reqId = String(req.id)
  const sources = snapshot.reqSources
    .filter((source) => source.req_id === reqId)
    .map((source) => String(source.source_id))
    .join(' / ')
  const structures = snapshot.structureBindings
    .filter((binding) => binding.req_id === reqId)
    .map((binding) =>
      snapshot.structureNodes.find((node) => node.id === binding.structure_node_id),
    )
    .filter((node): node is RowData => Boolean(node))
    .map((node) => `\`${String(node.title)}\``)
  const pages = snapshot.pageBindings
    .filter((binding) => binding.req_id === reqId)
    .map((binding) => snapshot.pageNodes.find((node) => node.id === binding.page_node_id))
    .filter((node): node is RowData => Boolean(node))
    .map((node) => rowBusinessId(node, String(snapshot.project.id), 'SB'))
  return `| \`${reqId}\` | ${sources || '-'} | ${dedupe(structures).join('、') || '-'} | ${dedupe(pages).join(' → ') || '-'} |`
}

function tableBlock(node: RowData): string {
  const fields = parseJson(String(node.fields ?? '{}')).fields
  const rows = Array.isArray(fields)
    ? fields.map((field) =>
        Array.isArray(field)
          ? `  + ${String(field[0] ?? '')} ${String(field[1] ?? '')}`.trimEnd()
          : `  + ${String(field)}`,
      )
    : []
  return `${String(node.title)}\n${rows.join('\n')}`
}

function dedupe(values: string[]): string[] {
  return [...new Set(values)]
}
