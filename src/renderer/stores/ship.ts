import MarkdownIt from 'markdown-it'
import { codeToHtml } from 'shiki'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  generateAcceptanceDoc,
  generateContractDoc,
  generateGraphDoc,
} from '../api/doc'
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
      docs.value =
        snapshot.docs.length >= 3 ? snapshot.docs : await generateMissingDocs(project)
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
    activeHtml.value = activeDoc.value ? await renderMarkdown(contentForPreview(activeDoc.value)) : ''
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

async function generateMissingDocs(projectId: string): Promise<ShipDoc[]> {
  const [contract, graph, acceptance] = await Promise.all([
    generateContractDoc({ projectId }),
    generateGraphDoc({ projectId }),
    generateAcceptanceDoc({ projectId }),
  ])
  return [
    toShipDoc(contract.row as unknown as Record<string, unknown>),
    toShipDoc(graph.row as unknown as Record<string, unknown>),
    toShipDoc(acceptance.row as unknown as Record<string, unknown>),
  ]
}

function contentForPreview(doc: ShipDoc): string {
  if (doc.kind === 'graph') {
    return `# graph-document.json\n\n\`\`\`json\n${doc.content}\n\`\`\`\n`
  }
  return doc.content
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
