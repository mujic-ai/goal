import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import {
  _electron as electron,
  expect,
  test,
  type ElectronApplication,
  type Page,
} from '@playwright/test'

interface ProjectRow {
  id: string
  name: string
  goal: string | null
  current_stage: string
  is_seed: 0 | 1
  created_at: string
  updated_at: string
  deleted_at: string | null
}

interface E2EGeneratedRequirement {
  id: string
  sourceNode: string
  title: string
  state: string
  sources: string[]
  body: string
}

interface E2EAtlasApi {
  architect: {
    listGraph: (input: { projectId: string }) => Promise<unknown>
  }
  brainstorm: {
    generateOutputs: (input: { projectId: string }) => Promise<{
      requirements: E2EGeneratedRequirement[]
    }>
    listGraph: (input: { projectId: string }) => Promise<unknown>
  }
  data: {
    list: (input: { repo: string; filters?: Record<string, unknown> }) => Promise<Record<string, unknown>[]>
    softDelete: (input: { repo: string; key: string }) => Promise<{ deleted: boolean }>
  }
  doc: {
    generateAcceptance: (input: { projectId: string }) => Promise<unknown>
    generateContract: (input: { projectId: string }) => Promise<unknown>
    generateGraph: (input: { projectId: string }) => Promise<unknown>
  }
  export: {
    handoff: (input: { projectId: string }) => Promise<{
      entries: string[]
      filename: string
      path: string
      size: number
    }>
  }
  frame: {
    extractAnchors: (input: {
      projectId: string
      brief: string
      persist: boolean
    }) => Promise<unknown>
  }
  health: {
    ping: () => Promise<{ ok: true; app: 'atlas'; databasePath: string }>
  }
  llm: {
    info: () => Promise<Array<{ id: string; available: boolean; path?: string }>>
  }
  ops: {
    apply: (input: { projectId: string; writeOps: E2EWriteOp[] }) => Promise<{ applied: number }>
  }
  preflight: {
    run: (input: { projectId: string }) => Promise<{ passed: boolean; items: unknown[] }>
  }
  project: {
    create: (input: { name: string; goal?: string | null }) => Promise<ProjectRow>
    list: () => Promise<ProjectRow[]>
  }
  storyboard: {
    listGraph: (input: { projectId: string }) => Promise<unknown>
  }
}

interface E2EWriteOp {
  kind: string
  table: string
  data?: Record<string, unknown>
  key?: string | Record<string, unknown>
  patch?: Record<string, unknown>
}

const require = createRequire(import.meta.url)
const electronPath = require('electron') as string

const ROUTES: Array<{ path: string; selector: string }> = [
  { path: '/overview', selector: '.ov' },
  { path: '/frame', selector: '.fr' },
  { path: '/frame/focus', selector: '.fr-focus' },
  { path: '/brainstorm', selector: '.bs' },
  { path: '/generated', selector: '.go' },
  { path: '/requirement/R1', selector: '.rd' },
  { path: '/decide', selector: '.dc' },
  { path: '/architect', selector: '.ar' },
  { path: '/storyboard', selector: '.sb' },
  { path: '/ship', selector: '.sh' },
]

test('Atlas v1 can keep new projects blank and export the seeded handoff zip', async () => {
  const tempDir = mkdtempSync(join(tmpdir(), 'atlas-v1-e2e-'))
  let app: ElectronApplication | null = null

  try {
    const launchedAt = Date.now()
    app = await electron.launch({
      executablePath: electronPath,
      args: [resolve('out/main/index.js')],
      cwd: resolve('.'),
      env: {
        ...process.env,
        ATLAS_DB_PATH: join(tempDir, 'atlas.db'),
      },
    })

    const page = await app.firstWindow()
    await page.waitForSelector('.ov')
    const startupMs = Date.now() - launchedAt
    expect(startupMs).toBeLessThan(2_000)

    const health = await page.evaluate(() => {
      const api = (window as unknown as { atlas: E2EAtlasApi }).atlas
      return api.health.ping()
    })
    expect(health.ok).toBe(true)
    expect(health.databasePath).toBe(join(tempDir, 'atlas.db'))

    const providers = await page.evaluate(() => {
      const api = (window as unknown as { atlas: E2EAtlasApi }).atlas
      return api.llm.info()
    })
    expect(providers.find((provider) => provider.id === 'codex')?.available).toBe(true)

    const project = await page.evaluate(async () => {
      const api = (window as unknown as { atlas: E2EAtlasApi }).atlas
      const projects = await api.project.list()
      const seed = projects.find((item) => item.id === 'P_RESERVATION_V2')
      if (!seed) {
        throw new Error('Reservation v2 seed project was not created')
      }
      return seed
    })

    await page.reload()
    await page.waitForSelector('.ov')

    const generatedRequirements = await page.evaluate(async (projectId) => {
      const api = (window as unknown as { atlas: E2EAtlasApi }).atlas
      await api.brainstorm.listGraph({ projectId })
      const generated = await api.brainstorm.generateOutputs({ projectId })
      return generated.requirements
    }, project.id)

    await page.evaluate(async ({ projectId, writeOps }) => {
      const api = (window as unknown as { atlas: E2EAtlasApi }).atlas
      await api.ops.apply({ projectId, writeOps })
    }, { projectId: project.id, writeOps: buildGeneratedOps(project.id, generatedRequirements) })

    await page.evaluate(async (projectId) => {
      const api = (window as unknown as { atlas: E2EAtlasApi }).atlas
      await api.architect.listGraph({ projectId })
      await api.storyboard.listGraph({ projectId })
      await api.doc.generateContract({ projectId })
      await api.doc.generateGraph({ projectId })
      await api.doc.generateAcceptance({ projectId })

      const report = await api.preflight.run({ projectId })
      if (!report.passed || report.items.length !== 7) {
        throw new Error(`Preflight did not pass: ${JSON.stringify(report)}`)
      }
    }, project.id)

    const switchTimes: number[] = []
    for (const route of ROUTES) {
      const duration = await switchRoute(page, route.path, route.selector)
      switchTimes.push(duration)
    }
    expect(Math.max(...switchTimes)).toBeLessThan(150)

    await switchRoute(page, '/frame/focus', '.fr-focus')
    await expect(page.locator('.copilot')).toHaveCount(0)
    await expect(page.locator('.case-card')).toHaveCount(4)
    await expect(page.locator('.ff-foot .btn.primary')).toBeEnabled()
    await switchRoute(page, '/ship', '.sh')

    const shipData = await readShipData(page, project.id)
    expect(shipData.docs).toBe(3)
    expect(shipData.preflightPassed).toBe(true)

    const exportReady = await waitForExportReady(page, 5_000)
    if (!exportReady) {
      throw new Error(`Ship export remained disabled: ${JSON.stringify(await readShipData(page, project.id))}`)
    }
    await expect(page.locator('.sh-export .btn.primary')).toBeEnabled()
    await page.locator('.sh-export .btn.primary').click()
    await expect(page.locator('.copilot')).toContainText('已导出')

    const result = await page.evaluate((projectId) => {
      const api = (window as unknown as { atlas: E2EAtlasApi }).atlas
      return api.export.handoff({ projectId })
    }, project.id)
    expect(result.entries).toEqual([
      'implementation-contract.md',
      'graph-document.json',
      'acceptance-checklist.md',
      'manifest.json',
    ])
    expect(result.size).toBeGreaterThan(1_000)

    const zipEntries = execFileSync('unzip', ['-Z1', result.path], { encoding: 'utf8' })
      .trim()
      .split('\n')
    expect(zipEntries).toEqual(result.entries)

    const graphDocument = execFileSync('unzip', ['-p', result.path, 'graph-document.json'], {
      encoding: 'utf8',
    })
    expect(JSON.parse(graphDocument)).toMatchObject({ schema: 'v2' })

    const blankProject = await page.evaluate(async () => {
      const api = (window as unknown as { atlas: E2EAtlasApi }).atlas
      const created = await api.project.create({
        name: 'E2E 空项目 · Blank',
        goal: null,
      })
      const brainstorm = (await api.brainstorm.listGraph({ projectId: created.id })) as {
        nodes: unknown[]
      }
      const architect = (await api.architect.listGraph({ projectId: created.id })) as {
        nodes: unknown[]
      }
      const storyboard = (await api.storyboard.listGraph({ projectId: created.id })) as {
        nodes: unknown[]
      }
      return {
        brainstormNodes: brainstorm.nodes.length,
        architectNodes: architect.nodes.length,
        storyboardNodes: storyboard.nodes.length,
      }
    })
    expect(blankProject).toEqual({
      brainstormNodes: 0,
      architectNodes: 0,
      storyboardNodes: 0,
    })
  } finally {
    await app?.close()
    rmSync(tempDir, { recursive: true, force: true })
  }
})

async function switchRoute(page: Page, path: string, selector: string): Promise<number> {
  return page.evaluate(
    async ({ path: nextPath, selector: nextSelector }) => {
      const startedAt = performance.now()
      window.location.hash = nextPath
      await new Promise<void>((resolve, reject) => {
        const timeout = window.setTimeout(() => {
          reject(new Error(`Timed out waiting for ${nextSelector}`))
        }, 5_000)

        const check = () => {
          if (document.querySelector(nextSelector)) {
            window.clearTimeout(timeout)
            resolve()
            return
          }
          window.requestAnimationFrame(check)
        }
        check()
      })
      return performance.now() - startedAt
    },
    { path, selector },
  )
}

async function waitForExportReady(page: Page, timeoutMs: number): Promise<boolean> {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    const ready = await page.evaluate(() => {
      const button = document.querySelector<HTMLButtonElement>('.sh-export .btn.primary')
      return Boolean(button && !button.disabled)
    })
    if (ready) {
      return true
    }
    await page.waitForTimeout(100)
  }
  return false
}

async function readShipData(page: Page, projectId: string) {
  return page.evaluate(async (id) => {
    const api = (window as unknown as { atlas: E2EAtlasApi }).atlas
    const docs = await api.data.list({ repo: 'deliverable_docs', filters: { project_id: id } })
    const report = await api.preflight.run({ projectId: id })
    const button = document.querySelector<HTMLButtonElement>('.sh-export .btn.primary')
    return {
      buttonDisabled: button?.disabled ?? null,
      docs: docs.length,
      failed: report.items
        .filter((item) => (item as Record<string, unknown>).passed !== true)
        .map((item) => {
          const record = item as Record<string, unknown>
          return {
            details: Array.isArray(record.details) ? record.details : [],
            id: String(record.id ?? ''),
            label: String(record.label ?? ''),
            passed_n: Number(record.passed_n ?? 0),
            total: Number(record.total ?? 0),
          }
        }),
      fileTag: document.querySelector('.file-tag')?.textContent?.trim() ?? '',
      preflightPassed: report.passed,
      preflightRows: report.items.length,
      readyCardsText: document.querySelector('.sh-ready')?.textContent?.trim() ?? '',
      validationText: document.querySelector('.sh-validation')?.textContent?.trim() ?? '',
    }
  }, projectId)
}

function buildGeneratedOps(projectId: string, requirements: E2EGeneratedRequirement[]): E2EWriteOp[] {
  const now = new Date().toISOString()
  const writeOps: E2EWriteOp[] = [
    ...['N1', 'N2'].map((id) => ({
      kind: 'row.update',
      table: 'nodes',
      key: `N_${projectId}_${id}`,
      patch: { state: 'resolved', updated_at: now },
    })),
  ]

  requirements.forEach((requirement, index) => {
    const reqId = `REQ-${index + 1}`
    const priority = index === 0 ? 'P0' : index === 1 ? 'P1' : 'P2'
    writeOps.push({
      kind: 'row.upsert',
      table: 'requirement_drafts',
      data: {
        id: requirement.id,
        project_id: projectId,
        source_node: requirement.sourceNode,
        name: requirement.title,
        priority,
        one_liner: requirement.body,
        background: 'E2E 从空项目归纳生成的需求草案。',
        what_to_do: requirement.body,
        boundary: requirement.sources.join(' / '),
        prd_score: index === 0 ? 88 : index === 1 ? 82 : 76,
        status: 'locked',
        created_at: now,
        updated_at: now,
        version: 1,
      },
    })
    writeOps.push({
      kind: 'row.upsert',
      table: 'requirements',
      data: {
        id: reqId,
        project_id: projectId,
        draft_id: requirement.id,
        title: requirement.title,
        conclusion: conclusionFor(index),
        demand: requirement.body || requirement.title,
        priority,
        state: 'ready',
        importance: index === 0 ? 88 : index === 1 ? 82 : 58,
        urgency: index === 0 ? 86 : index === 1 ? 64 : 48,
        axis_method: 'requirement',
        locked_at: now,
        created_at: now,
        updated_at: now,
        version: 1,
        deleted_at: null,
      },
    })
    requirement.sources.forEach((source) => {
      writeOps.push({
        kind: 'row.upsert',
        table: 'req_sources',
        data: {
          req_id: reqId,
          source_id: source,
          source_kind: sourceKind(source),
          is_shared: source === 'N1' || source === 'N2' ? 1 : 0,
        },
      })
    })
    writeOps.push({
      kind: 'row.upsert',
      table: 'acceptance_items',
      data: {
        id: `AC_${projectId}_${reqId}`,
        draft_id: null,
        req_id: reqId,
        text: acceptanceFor(index),
        checked: 0,
        ord: index,
      },
    })
  })

  ;[
    {
      id: 'D1',
      title: '分级取消费用',
      body: '下单后 1h 内取消需要先预览费用，再由用户二次确认。',
    },
    {
      id: 'D2',
      title: '真实用户豁免',
      body: '商家拒单、未备餐前取消、VIP 和首次取消不进入用户责任；NG · 不误罚 N1 已消解。',
    },
    {
      id: 'D3',
      title: '取消前预览',
      body: '取消确认页必须调用 POST /orders/:id/cancel-preview 后才能提交。',
    },
    {
      id: 'D4',
      title: '灰度与审计',
      body: '只动后端策略、确认弹窗、审计事件和结果回写，三周灰度；NG · 不扩大工程面 N2 已消解。',
    },
  ].forEach((decision) => {
    writeOps.push({
      kind: 'row.upsert',
      table: 'decisions',
      data: {
        ...decision,
        project_id: projectId,
        created_at: now,
        updated_at: now,
      },
    })
  })

  writeOps.push({
    kind: 'row.update',
    table: 'projects',
    key: projectId,
    patch: { current_stage: 'handoff', updated_at: now },
  })

  return writeOps
}

function conclusionFor(index: number): string {
  return [
    '晚高峰冲动取消必须被成本预览与二次确认拦截。',
    '商家拒单、未备餐前取消、VIP 和首次取消必须豁免。',
    '本轮只交付策略、确认弹窗、审计事件和结果回写。',
  ][index]
}

function acceptanceFor(index: number): string {
  return [
    '在可取消订单上点击取消，先调用 cancel-preview，展示费用与免责状态。',
    '命中商家拒单、未备餐、VIP 或首次取消时，费用规则返回豁免。',
    '取消成功后写入 cancellation_events 并广播 OrderCancelled。',
  ][index]
}

function sourceKind(id: string): string {
  if (id.startsWith('O') || id.startsWith('KR')) {
    return 'anchor'
  }
  if (id.startsWith('S')) {
    return 'scenario'
  }
  if (id.startsWith('P')) {
    return 'problem'
  }
  if (id.startsWith('Q')) {
    return 'question'
  }
  if (id.startsWith('C')) {
    return 'constraint'
  }
  if (id.startsWith('D')) {
    return 'decision'
  }
  if (id.startsWith('N')) {
    return 'ng'
  }
  return 'requirement'
}
