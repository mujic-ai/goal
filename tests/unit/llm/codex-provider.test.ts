import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { CodexProvider } from '../../../src/main/llm/codex'

const tempDirs: string[] = []

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()
    if (dir) {
      rmSync(dir, { recursive: true, force: true })
    }
  }
})

describe('CodexProvider', () => {
  it('detects CLI version through the injected command', async () => {
    const { provider } = createProvider()

    await expect(provider.info()).resolves.toMatchObject({
      id: 'codex',
      available: true,
      version: 'codex-cli fake',
    })
  })

  it('streams Codex JSONL events into LLM events', async () => {
    const { provider } = createProvider()
    const controller = new AbortController()

    const events = await provider.invoke(
      {
        requestId: 'L_TEST',
        userPrompt: 'Return a suggestion',
        schema: { type: 'object' },
      },
      controller.signal,
    )

    expect(events.map((event) => event.type)).toContain('open')
    expect(events).toContainEqual({
      type: 'delta',
      text: '{"suggestion":{"title":"Hello","tag":"SUGGEST"}}',
    })
    expect(events).toContainEqual({ type: 'usage', inputTokens: 3, outputTokens: 4 })
    expect(events.at(-1)).toMatchObject({
      type: 'end',
      parsed: { suggestion: { title: 'Hello', tag: 'SUGGEST' } },
    })
  })
})

function createProvider() {
  const dir = mkdtempSync(join(tmpdir(), 'atlas-fake-codex-'))
  tempDirs.push(dir)
  const scriptPath = join(dir, 'fake-codex.mjs')
  writeFileSync(
    scriptPath,
    `
const args = process.argv.slice(2)
if (args.includes('--version')) {
  console.log('codex-cli fake')
  process.exit(0)
}
if (args.includes('exec')) {
  console.log(JSON.stringify({ type: 'thread.started', thread_id: 'T_FAKE' }))
  console.log(JSON.stringify({
    type: 'item.completed',
    item: { id: 'item_0', type: 'agent_message', text: '{"suggestion":{"title":"Hello","tag":"SUGGEST"}}' }
  }))
  console.log(JSON.stringify({
    type: 'turn.completed',
    usage: { input_tokens: 3, output_tokens: 4 }
  }))
  process.exit(0)
}
console.error('unexpected args ' + args.join(' '))
process.exit(2)
`,
    'utf8',
  )

  return {
    provider: new CodexProvider({
      cliPath: process.execPath,
      commandPrefix: [scriptPath],
      timeoutMs: 1000,
    }),
  }
}
