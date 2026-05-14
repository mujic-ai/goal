import { describe, expect, it } from 'vitest'
import { listPromptTemplates, renderPromptTemplate } from '../../../src/main/prompt'

describe('prompt renderer', () => {
  it('lists all built-in templates except the global system template', () => {
    const templates = listPromptTemplates()

    expect(templates).toHaveLength(24)
    expect(templates.map((template) => template.id)).toContain('brainstorm/cluster-suggest')
  })

  it('renders global system, local system, user, and expected sections', () => {
    const rendered = renderPromptTemplate({
      template: 'brainstorm/cluster-suggest',
      stage: 'brainstorm',
      vars: {
        materials: [{ id: 'S1', title: '取消流程', body: '用户不知道罚金' }],
        existingClusters: [{ id: 'C1', title: '费用透明度' }],
        userQuery: '看强结论',
      },
    })

    expect(rendered.systemPrompt).toContain('当前阶段是 brainstorm')
    expect(rendered.systemPrompt).toContain('当前在 02 Brainstorm')
    expect(rendered.userPrompt).toContain('[S1] 取消流程')
    expect(rendered.userPrompt).toContain('CONFIDENT / SUGGEST / WEAK / CLARIFY')
  })
})
