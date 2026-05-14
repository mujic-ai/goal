import { describe, expect, it } from 'vitest'
import { IPC_CHANNELS } from '../../../src/shared/ipc-channels'

describe('IPC channel registry', () => {
  it('keeps channel names unique', () => {
    const names = Object.values(IPC_CHANNELS).flatMap((group) => Object.values(group))
    expect(new Set(names).size).toBe(names.length)
  })

  it('contains the health ping smoke channel', () => {
    expect(IPC_CHANNELS.health.ping).toBe('health:ping')
  })
})

