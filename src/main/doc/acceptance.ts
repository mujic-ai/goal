import type { GenerateAcceptanceOutput } from '../../shared/types/doc'
import { collectProjectSnapshot, persistDeliverable, rowBusinessId } from './snapshot'

export function generateAcceptanceChecklist(projectId: string): GenerateAcceptanceOutput {
  const snapshot = collectProjectSnapshot(projectId)
  const items =
    snapshot.acceptanceItems.length > 0
      ? snapshot.acceptanceItems.map((item) => String(item.text))
      : snapshot.requirements.map((req) => {
          const pages = snapshot.pageBindings
            .filter((binding) => binding.req_id === req.id)
            .map((binding) => snapshot.pageNodes.find((page) => page.id === binding.page_node_id))
            .filter((page): page is Record<string, unknown> => Boolean(page))
            .map((page) => rowBusinessId(page, projectId, 'SB'))
          return `验证 ${String(req.title)}：${pages.join(' → ') || '补齐页面动线'}`
        })
  const markdown = `# acceptance-checklist.md\n\n${items.map((item) => `- [ ] ${item}`).join('\n')}\n`
  const row = persistDeliverable({
    content: markdown,
    filename: 'acceptance-checklist.md',
    kind: 'acceptance',
    meta: {
      items: items.length,
      source: 'requirements + storyboard',
    },
    projectId,
  })
  return { markdown, items, row: row as unknown as GenerateAcceptanceOutput['row'] }
}
