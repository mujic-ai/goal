import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { useCopilotStore } from '../../../src/renderer/stores/copilot'
import { useShellStore } from '../../../src/renderer/stores/shell'

describe('renderer stores', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('tracks shell stage navigation state', () => {
    const shell = useShellStore()

    shell.setCurrentStage('frame')
    shell.markSaved(new Date('2026-05-14T00:00:00.000Z'))

    expect(shell.currentStage).toBe('frame')
    expect(shell.stages).toHaveLength(7)
    expect(shell.lastSavedAt?.toISOString()).toBe('2026-05-14T00:00:00.000Z')
  })

  it('boots copilot context for a stage once', () => {
    const copilot = useCopilotStore()

    copilot.boot('frame', '在 **立目标** · 提炼案由与边界', ['帮我润色'])
    copilot.boot('frame', '在 **立目标** · 提炼案由与边界', ['帮我润色'])

    expect(copilot.contextLine).toBe('在 **立目标** · 提炼案由与边界')
    expect(copilot.quickActions).toEqual(['帮我润色'])
    expect(copilot.messages).toHaveLength(1)
  })
})
