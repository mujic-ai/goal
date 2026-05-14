import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { closeMainDatabase, initializeMainDatabase } from '../../../src/main/db/bootstrap'
import { getConfigEntry, setConfigEntry } from '../../../src/main/ipc/config'

const tempDirs: string[] = []

afterEach(async () => {
  await closeMainDatabase()
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()
    if (dir) {
      rmSync(dir, { recursive: true, force: true })
    }
  }
})

describe('config IPC helpers', () => {
  it('stores and updates config entries in SQLite', () => {
    const dir = mkdtempSync(join(tmpdir(), 'atlas-config-'))
    tempDirs.push(dir)
    initializeMainDatabase(dir)

    expect(getConfigEntry({ key: 'llm.provider' })).toBeNull()

    const created = setConfigEntry({ key: 'llm.provider', value: 'codex' })
    expect(created.key).toBe('llm.provider')
    expect(created.value).toBe('codex')
    expect(getConfigEntry({ key: 'llm.provider' })?.value).toBe('codex')

    const updated = setConfigEntry({ key: 'llm.provider', value: 'codex-local' })
    expect(updated.value).toBe('codex-local')
    expect(getConfigEntry({ key: 'llm.provider' })?.value).toBe('codex-local')
  })
})
