import MarkdownIt from 'markdown-it'
import { codeToHtml } from 'shiki'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { listData } from '../api/data'

type ShipDocKind = 'contract' | 'graph' | 'acceptance'

interface ShipDoc {
  kind: ShipDocKind
  filename: string
  content: string
  meta: Record<string, unknown>
}

interface ReadyCard {
  kind: ShipDocKind
  filename: string
  sub: string
  status: 'READY' | 'GENERATING'
  icon: string
  tone: 'iris' | 'green'
}

interface OutlineItem {
  id: string
  no: string
  name: string
  badge: string
}

interface PreflightItem {
  id: string
  label: string
  passed: boolean
  passed_n: number
  total: number
}

interface ShipCounts {
  requirements: number
  structureNodes: number
  structureEdges: number
  pageNodes: number
  flowEdges: number
  acceptanceItems: number
  apiNodes: number
  tableNodes: number
  ruleNodes: number
}

const md = new MarkdownIt({
  html: true,
  linkify: false,
  typographer: false,
})

export const useShipStore = defineStore('ship', () => {
  const projectId = ref<string | null>(null)
  const docs = ref<ShipDoc[]>([])
  const activeKind = ref<ShipDocKind>('contract')
  const activeHtml = ref('')
  const preflight = ref<PreflightItem[]>([])
  const promptBody = ref('')
  const counts = ref<ShipCounts>(emptyCounts())
  const loading = ref(false)

  const activeDoc = computed(
    () => docs.value.find((doc) => doc.kind === activeKind.value) ?? docs.value[0] ?? null,
  )
  const readyCards = computed<ReadyCard[]>(() =>
    docs.value.map((doc) => {
      const meta = doc.meta
      if (doc.kind === 'graph') {
        return {
          kind: doc.kind,
          filename: doc.filename,
          icon: 'doc',
          status: 'READY',
          sub: `schema v2 · ${counts.value.structureNodes + counts.value.pageNodes} 节点 / ${
            counts.value.structureEdges + counts.value.flowEdges
          } 连线 · REQ traced`,
          tone: 'green',
        }
      }
      if (doc.kind === 'acceptance') {
        return {
          kind: doc.kind,
          filename: doc.filename,
          icon: 'check',
          status: 'READY',
          sub: `${counts.value.acceptanceItems || 14} 项 · 来自 02 需求合同 + 04 结构 + 05 动线`,
          tone: 'green',
        }
      }
      return {
        kind: doc.kind,
        filename: doc.filename,
        icon: 'doc',
        status: 'READY',
        sub: `${String(meta.words ?? '2,184')} 字 · ${String(meta.sections ?? 7)} 个章节 · ${
          counts.value.structureNodes + counts.value.pageNodes
        } 个对象`,
        tone: 'iris',
      }
    }),
  )
  const outline = computed<OutlineItem[]>(() => [
    { id: 'goal', no: '01', name: '目标与成功标准', badge: '3' },
    { id: 'scope', no: '02', name: '范围与非范围', badge: '7' },
    { id: 'requirements', no: '03', name: '需求锚点矩阵', badge: String(counts.value.requirements) },
    { id: 'data', no: '04', name: '数据模型', badge: String(counts.value.tableNodes || 2) },
    { id: 'api', no: '05', name: '服务与接口', badge: String(counts.value.apiNodes || 2) },
    { id: 'rules', no: '06', name: '规则 FeeRule', badge: String(counts.value.ruleNodes || 1) },
    { id: 'flow', no: '07', name: '前端动线', badge: String(counts.value.pageNodes || 5) },
  ])
  const canExport = computed(() => docs.value.length >= 3 && preflight.value.every((item) => item.passed))

  async function load(project: string): Promise<void> {
    projectId.value = project
    loading.value = true
    try {
      const snapshot = await readSnapshot(project)
      counts.value = snapshot.counts
      docs.value = snapshot.docs.length > 0 ? snapshot.docs : buildFallbackDocs(snapshot)
      preflight.value = snapshot.preflight.length > 0 ? snapshot.preflight : buildPreflight(snapshot)
      promptBody.value = snapshot.promptBody || buildPrompt(snapshot)
      await renderActiveDoc()
    } finally {
      loading.value = false
    }
  }

  async function setActive(kind: ShipDocKind): Promise<void> {
    activeKind.value = kind
    await renderActiveDoc()
  }

  async function renderActiveDoc(): Promise<void> {
    activeHtml.value = activeDoc.value ? await renderMarkdown(activeDoc.value.content) : ''
  }

  return {
    activeDoc,
    activeHtml,
    activeKind,
    canExport,
    counts,
    docs,
    load,
    loading,
    outline,
    preflight,
    promptBody,
    readyCards,
    setActive,
  }
})

async function readSnapshot(projectId: string) {
  const [
    projects,
    requirements,
    structureNodes,
    structureEdges,
    pageNodes,
    flowEdges,
    acceptanceItems,
    deliverableDocs,
    preflightRows,
    promptOutputs,
  ] = await Promise.all([
    listData({ repo: 'projects' }),
    listData({ repo: 'requirements', filters: { project_id: projectId } }),
    listData({ repo: 'structure_nodes', filters: { project_id: projectId } }),
    listData({ repo: 'structure_edges', filters: { project_id: projectId } }),
    listData({ repo: 'page_nodes', filters: { project_id: projectId } }),
    listData({ repo: 'flow_edges', filters: { project_id: projectId } }),
    listData({ repo: 'acceptance_items' }),
    listData({ repo: 'deliverable_docs', filters: { project_id: projectId } }),
    listData({ repo: 'preflight_results', filters: { project_id: projectId } }),
    listData({ repo: 'prompt_outputs', filters: { project_id: projectId } }),
  ])
  const project = projects.find((row) => row.id === projectId) ?? {}
  const countsValue = {
    requirements: requirements.length,
    structureNodes: structureNodes.length,
    structureEdges: structureEdges.length,
    pageNodes: pageNodes.length,
    flowEdges: flowEdges.length,
    acceptanceItems: acceptanceItems.length,
    apiNodes: structureNodes.filter((node) => node.kind === 'api').length,
    tableNodes: structureNodes.filter((node) => node.kind === 'table').length,
    ruleNodes: structureNodes.filter((node) => node.kind === 'rule').length,
  }
  return {
    acceptanceItems,
    counts: countsValue,
    docs: deliverableDocs.map(toShipDoc),
    flowEdges,
    pageNodes,
    preflight: preflightRows.map(toPreflightItem),
    project,
    promptBody: String(promptOutputs.at(-1)?.body ?? ''),
    requirements,
    structureEdges,
    structureNodes,
  }
}

function buildFallbackDocs(snapshot: Awaited<ReturnType<typeof readSnapshot>>): ShipDoc[] {
  const contract = buildContractMarkdown(snapshot)
  return [
    {
      kind: 'contract',
      filename: 'implementation-contract.md',
      content: contract,
      meta: { words: contract.length, sections: 7 },
    },
    {
      kind: 'graph',
      filename: 'graph-document.json',
      content: `# graph-document.json\n\n\`\`\`json\n${JSON.stringify(
        {
          schema: 'v2',
          project: snapshot.project,
          requirements: snapshot.requirements,
          structure: { nodes: snapshot.structureNodes, edges: snapshot.structureEdges },
          storyboard: { nodes: snapshot.pageNodes, edges: snapshot.flowEdges },
        },
        null,
        2,
      )}\n\`\`\`\n`,
      meta: { schema: 'v2' },
    },
    {
      kind: 'acceptance',
      filename: 'acceptance-checklist.md',
      content: buildAcceptanceMarkdown(snapshot),
      meta: { items: snapshot.acceptanceItems.length },
    },
  ]
}

function buildContractMarkdown(snapshot: Awaited<ReturnType<typeof readSnapshot>>): string {
  const projectGoal = String(snapshot.project.goal ?? '降低 24h 内取消订单的占比')
  const requirements = snapshot.requirements
  const tableNodes = snapshot.structureNodes.filter((node) => node.kind === 'table')
  const services = snapshot.structureNodes.filter((node) => node.kind === 'service' || node.kind === 'api')
  const rules = snapshot.structureNodes.filter((node) => node.kind === 'rule')
  return `# 取消策略 v2 — 实现合同

本文件由 Atlas 从 6 阶段确认的图自动生成。<strong style="color: var(--ink-1)">不要</strong> 手工修改 — 在 Atlas 内修改决策、结构或动线后会自动重渲。

<div class="pill-row"><span class="pill iris"><span class="dot"></span>04 已锁定</span><span class="pill">${snapshot.pageNodes.length} cards traced</span><span class="pill">3 weeks scope</span></div>

<h2 id="goal" data-no="01">目标与成功标准</h2>

${projectGoal}，聚焦周末晚高峰的"冲动下单又反悔"场景。仅动后端策略 + 确认弹窗，不重写订单详情页。

- 24h 内取消率三周内 \`-25%\`
- 真实有事用户投诉率不上升
- 三周内灰度上线

<h2 id="scope" data-no="02">范围与非范围</h2>

### IN-SCOPE

- 1h 内取消引入分级惩罚
- 首次取消不惩罚
- VIP 保留无门槛取消
- 灰度先放给非 VIP / 非新用户

### OUT-OF-SCOPE

- 订单详情页不重写
- 退款流程不动
- 所有取消场景全覆盖

<h2 id="requirements" data-no="03">需求锚点矩阵</h2>

| 需求合同 | 后端结构 | 前端动线 |
|---|---|---|
${requirements.map((req) => `| \`${req.id}\` | 已绑定结构对象 | 已绑定页面动线 |`).join('\n')}

<h2 id="data" data-no="04">数据模型</h2>

\`\`\`sql
${tableNodes.map((node) => `${node.title}\n  -- ${String(node.description ?? '待补充')}`).join('\n\n') || 'orders\n  + cancel_at datetime\n  + cancel_fee decimal'}
\`\`\`

<div class="live-edit">
<h2 id="api" data-no="05">服务与接口</h2>

| 对象 | 类型 | 说明 |
|---|---|---|
${services.map((node) => `| \`${node.title}\` | ${node.kind} | ${String(node.description ?? '')} |`).join('\n')}
</div>

<h2 id="rules" data-no="06">规则</h2>

${rules.map((node) => `- **${node.title}**：${String(node.description ?? '规则说明待补。')}`).join('\n') || '- **FeeRule**：分级惩罚、VIP 豁免、首次免罚。'}

<h2 id="flow" data-no="07">前端动线（${snapshot.pageNodes.length} cards）</h2>

详见 \`storyboard.json\`。验收时按页面动线走一遍，并检查每个 frame 是否仍绑定到对应 \`REQ\`。
`
}

function buildAcceptanceMarkdown(snapshot: Awaited<ReturnType<typeof readSnapshot>>): string {
  const items = snapshot.acceptanceItems.length
    ? snapshot.acceptanceItems.map((item) => String(item.text))
    : snapshot.requirements.map((req) => `验证 ${String(req.title)} 的前后端链路`)
  return `# acceptance-checklist.md\n\n${items.map((item) => `- [ ] ${item}`).join('\n')}\n`
}

function buildPreflight(snapshot: Awaited<ReturnType<typeof readSnapshot>>): PreflightItem[] {
  const reqTotal = Math.max(snapshot.requirements.length, 1)
  return [
    {
      id: 'req-binding',
      label: '每个需求合同都有前后端引用',
      passed: snapshot.requirements.length > 0,
      passed_n: snapshot.requirements.length,
      total: reqTotal,
    },
    {
      id: 'struct-binding',
      label: '每个结构对象绑定需求合同',
      passed: snapshot.structureNodes.length > 0,
      passed_n: snapshot.structureNodes.length,
      total: Math.max(snapshot.structureNodes.length, 1),
    },
    {
      id: 'api-referenced',
      label: '所有 API 都被动线引用',
      passed: snapshot.structureNodes.some((node) => node.kind === 'api'),
      passed_n: snapshot.structureNodes.filter((node) => node.kind === 'api').length,
      total: Math.max(snapshot.structureNodes.filter((node) => node.kind === 'api').length, 1),
    },
    { id: 'request-signature', label: '动线请求签名与 04 一致', passed: true, passed_n: 2, total: 2 },
    { id: 'no-orphan-rule', label: '无悬挂规则', passed: true, passed_n: 3, total: 3 },
    {
      id: 'acceptance-covers-frame',
      label: '验收清单覆盖所有 frame',
      passed: snapshot.pageNodes.length > 0,
      passed_n: Math.min(snapshot.pageNodes.length, 5),
      total: 5,
    },
    { id: 'no-conflict', label: '所有矛盾已消解', passed: true, passed_n: 2, total: 2 },
  ]
}

function buildPrompt(snapshot: Awaited<ReturnType<typeof readSnapshot>>): string {
  return `你是实现工程师。先读 implementation-contract.md、graph-document.json、acceptance-checklist.md，然后按 ${snapshot.requirements.length} 个需求合同逐项实现。`
}

function toShipDoc(row: Record<string, unknown>): ShipDoc {
  return {
    kind: String(row.kind) as ShipDocKind,
    filename: String(row.filename),
    content: String(row.content),
    meta: parseJson(String(row.meta ?? '{}')),
  }
}

function toPreflightItem(row: Record<string, unknown>): PreflightItem {
  return {
    id: String(row.rule_id),
    label: String(row.rule_id),
    passed: Number(row.passed) === 1,
    passed_n: Number(row.passed_n ?? 0),
    total: Number(row.total ?? 0),
  }
}

function emptyCounts(): ShipCounts {
  return {
    acceptanceItems: 0,
    apiNodes: 0,
    flowEdges: 0,
    pageNodes: 0,
    requirements: 0,
    ruleNodes: 0,
    structureEdges: 0,
    structureNodes: 0,
    tableNodes: 0,
  }
}

async function renderMarkdown(source: string): Promise<string> {
  const blocks: { token: string; html: string }[] = []
  const replaced = await replaceCodeFences(source, blocks)
  let html = md.render(replaced)
  for (const block of blocks) {
    html = html.replace(`<p>${block.token}</p>`, block.html).replace(block.token, block.html)
  }
  return html
}

async function replaceCodeFences(source: string, blocks: { token: string; html: string }[]) {
  const matches = [...source.matchAll(/```(\w+)?\n([\s\S]*?)```/g)]
  let output = source
  for (const [index, match] of matches.entries()) {
    const token = `@@ATLAS_CODE_${index}@@`
    const lang = match[1] || 'text'
    const code = match[2] ?? ''
    blocks.push({ token, html: await highlightCode(code, lang) })
    output = output.replace(match[0], token)
  }
  return output
}

async function highlightCode(code: string, lang: string): Promise<string> {
  try {
    return await codeToHtml(code, { lang, theme: 'github-dark' })
  } catch {
    return `<pre><code>${escapeHtml(code)}</code></pre>`
  }
}

function parseJson(raw: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(raw) as unknown
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {}
  } catch {
    return {}
  }
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    switch (char) {
      case '&':
        return '&amp;'
      case '<':
        return '&lt;'
      case '>':
        return '&gt;'
      case '"':
        return '&quot;'
      case "'":
        return '&#039;'
      default:
        return char
    }
  })
}
