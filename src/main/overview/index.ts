import { STAGE_NAV_ITEMS } from '../../shared/stages'
import type {
  OverviewBlockerSummary,
  OverviewDeliverableSummary,
  OverviewStationSummary,
  OverviewSummary,
} from '../../shared/types/overview'
import type { StageId } from '../../shared/types/stage'
import { getRepositories } from '../db/bootstrap'
import type { RowData } from '../db/repos/base'
import { parseJson } from '../doc/snapshot'

type LinearStageId = Exclude<StageId, 'overview'>

interface SummarySnapshot {
  acceptanceItems: RowData[]
  anchors: RowData[]
  briefs: RowData[]
  deliverables: RowData[]
  nodes: RowData[]
  pageBindings: RowData[]
  pageNodes: RowData[]
  preflightRows: RowData[]
  project: RowData
  requirements: RowData[]
  structureBindings: RowData[]
  structureNodes: RowData[]
}

const LINEAR_STAGES = STAGE_NAV_ITEMS.filter(
  (stage): stage is (typeof STAGE_NAV_ITEMS)[number] & { id: LinearStageId } =>
    stage.id !== 'overview',
)

const STAGE_SUMMARIES: Record<LinearStageId, string> = {
  frame: '目标已立住：减少 24h 内取消行为。',
  brainstorm: '02 把材料归纳成目标、KR、NG 与需求。',
  decide: '生成输出已评审锁定，作为后续共同约束。',
  architect: '结构节点绑定需求合同与来源链。',
  storyboard: '页面动线补齐 REQ 绑定与异常态。',
  handoff: '已生成需求锚点矩阵，等待最终校验。',
}

const DELIVERABLES: OverviewDeliverableSummary[] = [
  { kind: 'contract', filename: 'implementation-contract.md', status: 'PENDING' },
  { kind: 'graph', filename: 'graph-document.json', status: 'PENDING' },
  { kind: 'acceptance', filename: 'acceptance-checklist.md', status: 'PENDING' },
]

export function getOverviewSummary(projectId: string): OverviewSummary {
  const snapshot = collectSnapshot(projectId)
  const stations = buildStations(snapshot)
  const deliverables = buildDeliverables(snapshot.deliverables)
  const blockers = buildBlockers(snapshot, stations)
  return {
    projectId,
    currentStage: currentStage(snapshot.project),
    stats: {
      blockingIssues: blockers.length,
      goal: String(snapshot.project.goal ?? '降低 24h 内取消订单的占比'),
      handoffReady: deliverables.filter((item) => item.status === 'READY').length,
      journeyProgress: Math.round(
        stations.reduce((sum, station) => sum + station.progress, 0) / stations.length,
      ),
      successCriteriaCount: Math.max(snapshot.acceptanceItems.length, 2),
    },
    stations,
    blockers,
    deliverables,
  }
}

function collectSnapshot(projectId: string): SummarySnapshot {
  const repos = getRepositories()
  const project = repos.projects.get(projectId)
  if (!project) {
    throw new Error(`Project not found: ${projectId}`)
  }
  const requirements = repos.requirements.list({ project_id: projectId })
  const reqIds = new Set(requirements.map((row) => String(row.id)))
  const structureNodes = repos.structure_nodes.list({ project_id: projectId })
  const structureNodeIds = new Set(structureNodes.map((row) => String(row.id)))
  const pageNodes = repos.page_nodes.list({ project_id: projectId })
  const pageNodeIds = new Set(pageNodes.map((row) => String(row.id)))

  return {
    acceptanceItems: repos.acceptance_items
      .list()
      .filter((row) => row.req_id && reqIds.has(String(row.req_id))),
    anchors: repos.anchors.list({ project_id: projectId }),
    briefs: repos.briefs.list({ project_id: projectId }),
    deliverables: repos.deliverable_docs.list({ project_id: projectId }),
    nodes: repos.nodes.list({ project_id: projectId }),
    pageBindings: repos.page_req_bindings
      .list()
      .filter((row) => pageNodeIds.has(String(row.page_node_id))),
    pageNodes,
    preflightRows: repos.preflight_results.list({ project_id: projectId }),
    project,
    requirements,
    structureBindings: repos.structure_req_bindings
      .list()
      .filter((row) => structureNodeIds.has(String(row.structure_node_id))),
    structureNodes,
  }
}

function buildStations(snapshot: SummarySnapshot): OverviewStationSummary[] {
  const current = currentStage(snapshot.project)
  const progress = stageProgress(snapshot)
  return LINEAR_STAGES.map((stage) => {
    const stationProgress = progress[stage.id]
    return {
      id: stage.id,
      blocked: stationProgress.blocked,
      cards: stageCards(snapshot, stage.id),
      name: stage.zhName,
      no: stage.no,
      path: stage.path,
      progress: stationProgress.progress,
      short: stage.shortName,
      state: stationState(stage.id, current, stationProgress),
      summary: STAGE_SUMMARIES[stage.id],
    }
  })
}

function buildDeliverables(rows: RowData[]): OverviewDeliverableSummary[] {
  const readyKinds = new Set(rows.map((row) => String(row.kind)))
  return DELIVERABLES.map((item) => ({
    ...item,
    status: readyKinds.has(item.kind) ? 'READY' : 'PENDING',
  }))
}

function buildBlockers(
  snapshot: SummarySnapshot,
  stations: OverviewStationSummary[],
): OverviewBlockerSummary[] {
  const fromPreflight = snapshot.preflightRows.flatMap((row) => {
    if (Number(row.passed) === 1) {
      return []
    }
    const details = parseJson(String(row.details ?? '{}')).failures
    if (!Array.isArray(details)) {
      return []
    }
    return details.map((entry, index) => blockerFromDetail(row, entry, index))
  })
  if (fromPreflight.length > 0) {
    return fromPreflight.slice(0, 3)
  }
  return stations
    .filter((station) => station.blocked > 0)
    .slice(0, 3)
    .map((station) => ({
      id: `station-${station.id}`,
      detail: `${station.name} 还没有达到进入下一阶段所需的数据完整度。`,
      route: station.path,
      stageName: station.name,
      stageNo: station.no,
      title: `${station.name} 需要补齐`,
    }))
}

function blockerFromDetail(row: RowData, entry: unknown, index: number): OverviewBlockerSummary {
  const detail = entry && typeof entry === 'object' ? (entry as Record<string, unknown>) : {}
  const route = String(detail.route ?? '/ship')
  const stage = stageByRoute(route)
  return {
    id: `${String(row.rule_id)}-${index}`,
    detail: String(detail.message ?? row.rule_id),
    route,
    stageName: stage.zhName,
    stageNo: stage.no,
    targetId: typeof detail.targetId === 'string' ? detail.targetId : undefined,
    title: String(detail.title ?? row.rule_id),
  }
}

function stageProgress(snapshot: SummarySnapshot): Record<LinearStageId, { progress: number; blocked: number }> {
  const reqTotal = snapshot.requirements.length
  const reqsWithStructure = uniqueReqs(snapshot.structureBindings).size
  const reqsWithPage = uniqueReqs(snapshot.pageBindings).size
  const docsReady = snapshot.deliverables.length
  const preflightPassed =
    snapshot.preflightRows.length >= 7 && snapshot.preflightRows.every((row) => Number(row.passed) === 1)
  return {
    frame: {
      blocked: snapshot.briefs.some((brief) => Number(brief.word_count ?? 0) >= 50) ? 0 : 1,
      progress:
        snapshot.briefs.some((brief) => Number(brief.word_count ?? 0) >= 50) &&
        snapshot.anchors.some((anchor) => anchor.kind === 'BIG_GOAL')
          ? 100
          : 0,
    },
    brainstorm: {
      blocked: snapshot.nodes.some((node) => node.kind === 'demand') ? 0 : 1,
      progress: snapshot.nodes.some((node) => node.kind === 'demand') ? 100 : 50,
    },
    decide: {
      blocked: snapshot.requirements.some((req) => req.state === 'ready') ? 0 : 1,
      progress: snapshot.requirements.some((req) => req.state === 'ready') ? 100 : 40,
    },
    architect: ratioProgress(reqsWithStructure, reqTotal),
    storyboard: ratioProgress(reqsWithPage, reqTotal),
    handoff: {
      blocked: docsReady >= 3 && preflightPassed ? 0 : 1,
      progress: docsReady >= 3 && preflightPassed ? 100 : Math.max(24, docsReady * 30),
    },
  }
}

function ratioProgress(done: number, total: number): { progress: number; blocked: number } {
  const complete = total > 0 && done >= total
  return {
    blocked: complete ? 0 : 1,
    progress: complete ? 100 : total > 0 ? Math.round((done / total) * 100) : 0,
  }
}

function stageCards(snapshot: SummarySnapshot, stage: LinearStageId): number {
  if (stage === 'frame') {
    return snapshot.anchors.length
  }
  if (stage === 'brainstorm') {
    return snapshot.nodes.length
  }
  if (stage === 'decide') {
    return snapshot.requirements.length
  }
  if (stage === 'architect') {
    return snapshot.structureNodes.length
  }
  if (stage === 'storyboard') {
    return snapshot.pageNodes.length
  }
  return snapshot.deliverables.length
}

function stationState(
  stage: LinearStageId,
  current: LinearStageId,
  progress: { progress: number; blocked: number },
): OverviewStationSummary['state'] {
  if (stage === current) {
    return 'now'
  }
  if (progress.progress >= 100) {
    return 'done'
  }
  if (progress.blocked > 0) {
    return 'warn'
  }
  return 'todo'
}

function currentStage(project: RowData): LinearStageId {
  const stage = String(project.current_stage ?? 'frame') as LinearStageId
  return LINEAR_STAGES.some((item) => item.id === stage) ? stage : 'frame'
}

function stageByRoute(route: string) {
  return LINEAR_STAGES.find((stage) => stage.path === route) ?? LINEAR_STAGES[5]
}

function uniqueReqs(rows: RowData[]): Set<string> {
  return new Set(rows.map((row) => String(row.req_id)).filter(Boolean))
}
