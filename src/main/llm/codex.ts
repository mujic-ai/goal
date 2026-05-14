import { spawn } from 'node:child_process'
import { constants, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { access } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Readable } from 'node:stream'
import type { LLMProviderInfo, LLMRequest, LLMStreamEvent } from '../../shared/types/llm'
import { JsonStreamParser } from './json-stream-parser'
import type { LLMProvider } from './provider'

interface CodexProviderOptions {
  cliPath?: string
  commandPrefix?: string[]
  cwd?: string
  env?: NodeJS.ProcessEnv
  timeoutMs?: number
}

interface ProcessResult {
  stdout: string
  stderr: string
  exitCode: number | null
}

interface TranslatedCodexEvent {
  kind: 'delta' | 'usage' | 'error' | 'ignore'
  text?: string
  inputTokens?: number
  outputTokens?: number
  code?: string
  message?: string
}

export class CodexProvider implements LLMProvider {
  private resolvedCliPath?: string

  constructor(private readonly options: CodexProviderOptions = {}) {}

  async info(): Promise<LLMProviderInfo> {
    try {
      const cliPath = await this.resolveCliPath()
      const result = await this.runCommand(['--version'])
      if (result.exitCode !== 0) {
        throw new Error(result.stderr || `codex --version exited ${result.exitCode}`)
      }

      return {
        id: 'codex',
        displayName: '本地 Codex CLI',
        version: result.stdout.trim() || cliPath,
        path: cliPath,
        capabilities: ['chat', 'json-mode', 'multi-turn'],
        available: true,
      }
    } catch (error) {
      return {
        id: 'codex',
        displayName: '本地 Codex CLI',
        version: '',
        capabilities: [],
        available: false,
        reason: errorToMessage(error),
      }
    }
  }

  async *stream(req: LLMRequest, signal: AbortSignal): AsyncIterable<LLMStreamEvent> {
    const cliPath = await this.resolveCliPath()
    const schemaDir = req.schema ? mkdtempSync(join(tmpdir(), 'atlas-codex-schema-')) : null
    const schemaPath = schemaDir ? join(schemaDir, 'schema.json') : null
    if (schemaPath) {
      writeFileSync(schemaPath, JSON.stringify(req.schema), 'utf8')
    }

    const args = [
      ...this.execGlobalArgs(),
      'exec',
      '--json',
      '--ephemeral',
      '--ignore-rules',
      '--skip-git-repo-check',
      ...this.modelArgs(req),
      ...(schemaPath ? ['--output-schema', schemaPath] : []),
      '-',
    ]

    const child = spawn(cliPath, [...(this.options.commandPrefix ?? []), ...args], {
      cwd: this.options.cwd,
      env: this.options.env,
      stdio: ['pipe', 'pipe', 'pipe'],
    })

    const stderrChunks: string[] = []
    void collectStream(child.stderr, (chunk) => stderrChunks.push(chunk))

    let timedOut = false
    const timeout = setTimeout(() => {
      timedOut = true
      child.kill('SIGTERM')
    }, this.options.timeoutMs ?? 120_000)
    const abort = () => child.kill('SIGTERM')
    signal.addEventListener('abort', abort, { once: true })

    yield { type: 'open', provider: 'codex' }

    child.stdin.end(composePrompt(req))

    let full = ''
    let pending = ''
    const parser = new JsonStreamParser()

    try {
      for await (const chunk of child.stdout) {
        pending += chunk.toString()
        const lines = pending.split(/\r?\n/)
        pending = lines.pop() ?? ''

        for (const line of lines) {
          for (const event of this.translateLine(line)) {
            if (event.kind === 'delta' && event.text) {
              full += event.text
              yield { type: 'delta', text: event.text }
              for (const partial of parser.feed(event.text)) {
                yield { type: 'json-partial', ...partial }
              }
            } else if (event.kind === 'usage') {
              yield {
                type: 'usage',
                inputTokens: event.inputTokens,
                outputTokens: event.outputTokens,
              }
            } else if (event.kind === 'error') {
              yield {
                type: 'error',
                code: event.code ?? 'CODEX_EVENT_ERROR',
                message: event.message ?? 'Codex emitted an error event',
              }
            }
          }
        }
      }

      if (pending.trim()) {
        for (const event of this.translateLine(pending)) {
          if (event.kind === 'delta' && event.text) {
            full += event.text
            yield { type: 'delta', text: event.text }
            for (const partial of parser.feed(event.text)) {
              yield { type: 'json-partial', ...partial }
            }
          }
        }
      }

      const exitCode = await waitForExit(child)
      if (signal.aborted) {
        yield { type: 'cancelled' }
      } else if (timedOut) {
        yield { type: 'error', code: 'CODEX_TIMEOUT', message: 'Codex CLI timed out' }
      } else if (exitCode !== 0) {
        yield {
          type: 'error',
          code: 'CODEX_EXIT',
          message: stderrChunks.join('').trim() || `Codex CLI exited ${exitCode}`,
        }
      } else {
        yield { type: 'end', full, parsed: parser.finalize(full) }
      }
    } finally {
      clearTimeout(timeout)
      signal.removeEventListener('abort', abort)
      if (schemaDir) {
        rmSync(schemaDir, { recursive: true, force: true })
      }
    }
  }

  async invoke(req: LLMRequest, signal: AbortSignal): Promise<LLMStreamEvent[]> {
    const events: LLMStreamEvent[] = []
    for await (const event of this.stream(req, signal)) {
      events.push(event)
    }
    return events
  }

  private async resolveCliPath(): Promise<string> {
    if (this.resolvedCliPath) {
      return this.resolvedCliPath
    }
    const command = this.options.cliPath ?? 'codex'
    this.resolvedCliPath = await findExecutable(command)
    return this.resolvedCliPath
  }

  private execGlobalArgs(): string[] {
    return ['-a', 'never', '-s', 'read-only']
  }

  private modelArgs(req: LLMRequest): string[] {
    return req.modelOptions?.model ? ['--model', req.modelOptions.model] : []
  }

  private translateLine(line: string): TranslatedCodexEvent[] {
    const trimmed = line.trim()
    if (!trimmed) {
      return [{ kind: 'ignore' }]
    }

    const parsed = tryParseRecord(trimmed)
    if (!parsed) {
      return [{ kind: 'delta', text: `${line}\n` }]
    }

    if (parsed.type === 'turn.completed' && isRecord(parsed.usage)) {
      return [
        {
          kind: 'usage',
          inputTokens: readNumber(parsed.usage.input_tokens) ?? readNumber(parsed.usage.input),
          outputTokens: readNumber(parsed.usage.output_tokens) ?? readNumber(parsed.usage.output),
        },
      ]
    }

    if (parsed.type === 'error') {
      return [
        {
          kind: 'error',
          code: readString(parsed.code),
          message: readString(parsed.message),
        },
      ]
    }

    const delta = extractTextDelta(parsed)
    return delta ? [{ kind: 'delta', text: delta }] : [{ kind: 'ignore' }]
  }

  private async runCommand(args: string[]): Promise<ProcessResult> {
    const cliPath = await this.resolveCliPath()
    const child = spawn(cliPath, [...(this.options.commandPrefix ?? []), ...args], {
      cwd: this.options.cwd,
      env: this.options.env,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    const stdoutChunks: string[] = []
    const stderrChunks: string[] = []
    await Promise.all([
      collectStream(child.stdout, (chunk) => stdoutChunks.push(chunk)),
      collectStream(child.stderr, (chunk) => stderrChunks.push(chunk)),
    ])
    return {
      stdout: stdoutChunks.join(''),
      stderr: stderrChunks.join(''),
      exitCode: await waitForExit(child),
    }
  }
}

export function composePrompt(req: LLMRequest): string {
  const parts: string[] = []
  if (req.systemPrompt) {
    parts.push(`# System\n${req.systemPrompt}`)
  }
  if (req.context?.length) {
    const context = req.context.map((chunk) => `[${chunk.role}] ${chunk.content}`).join('\n\n')
    parts.push(`# Context\n${context}`)
  }
  if (req.metadata?.template || req.metadata?.vars) {
    parts.push(`# Atlas Metadata\n${JSON.stringify(req.metadata, null, 2)}`)
  }
  if (req.schema) {
    parts.push('Return only JSON that conforms to the provided output schema.')
  }
  parts.push(`# User\n${req.userPrompt}`)
  return parts.join('\n\n')
}

async function findExecutable(command: string): Promise<string> {
  if (command.includes('/')) {
    await access(command, constants.X_OK)
    return command
  }

  for (const dir of (process.env.PATH ?? '').split(':')) {
    if (!dir) {
      continue
    }
    const candidate = join(dir, command)
    try {
      await access(candidate, constants.X_OK)
      return candidate
    } catch {
      // Keep searching PATH.
    }
  }

  throw new Error(`Cannot find executable: ${command}`)
}

async function collectStream(stream: Readable, onChunk: (chunk: string) => void): Promise<void> {
  for await (const chunk of stream) {
    onChunk(chunk.toString())
  }
}

function waitForExit(child: ReturnType<typeof spawn>): Promise<number | null> {
  return new Promise((resolve, reject) => {
    if (child.exitCode !== null) {
      resolve(child.exitCode)
      return
    }
    child.once('error', reject)
    child.once('close', (code) => resolve(code))
  })
}

function extractTextDelta(event: Record<string, unknown>): string | undefined {
  const directDelta = readString(event.delta)
  if (directDelta) {
    return directDelta
  }

  const directText = readString(event.text)
  if (directText && event.type !== 'thread.started' && event.type !== 'turn.started') {
    return directText
  }

  if (isRecord(event.item) && event.item.type === 'agent_message') {
    return readString(event.item.text)
  }

  if (isRecord(event.message)) {
    return readString(event.message.content) ?? readString(event.message.text)
  }

  return undefined
}

function tryParseRecord(line: string): Record<string, unknown> | null {
  try {
    const parsed = JSON.parse(line)
    return isRecord(parsed) ? parsed : null
  } catch {
    return null
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined
}

function readNumber(value: unknown): number | undefined {
  return typeof value === 'number' ? value : undefined
}

function errorToMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}
