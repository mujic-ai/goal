import Mustache from 'mustache'
import type {
  PromptRenderInput,
  PromptRenderOutput,
  PromptTemplateMeta,
} from '../../shared/types/prompt'
import { BUILTIN_TEMPLATES, SYSTEM_TEMPLATE_ID } from './builtin'

interface ParsedTemplate {
  meta: PromptTemplateMeta
  sections: Record<string, string>
  body: string
}

export function listPromptTemplates(): PromptTemplateMeta[] {
  return Object.entries(BUILTIN_TEMPLATES)
    .filter(([id]) => id !== SYSTEM_TEMPLATE_ID)
    .map(([id, raw]) => parseTemplate(id, raw).meta)
    .sort((left, right) => left.id.localeCompare(right.id))
}

export function renderPromptTemplate(input: PromptRenderInput): PromptRenderOutput {
  const vars = {
    stage: input.stage ?? 'unknown',
    ...(input.vars ?? {}),
  }
  const raw = BUILTIN_TEMPLATES[input.template]
  if (!raw) {
    throw new Error(`Unknown prompt template: ${input.template}`)
  }

  const systemRaw = BUILTIN_TEMPLATES[SYSTEM_TEMPLATE_ID]
  const parsed = parseTemplate(input.template, raw)
  const parsedSystem = parseTemplate(SYSTEM_TEMPLATE_ID, systemRaw)
  const globalSystem = renderText(parsedSystem.body, vars)
  const localSystem = renderText(parsed.sections.system ?? '', vars)
  const user = renderText(parsed.sections.user ?? '', vars)
  const expected = renderText(parsed.sections.expected ?? '', vars)

  const systemPrompt = [globalSystem, localSystem].filter(Boolean).join('\n\n')
  const userPrompt = [user, expected].filter(Boolean).join('\n\n')
  return {
    id: parsed.meta.id,
    version: parsed.meta.version,
    description: parsed.meta.description,
    systemPrompt,
    userPrompt,
    prompt: [`# system\n${systemPrompt}`, `# user\n${userPrompt}`].join('\n\n'),
    vars,
  }
}

export function parseTemplate(id: string, raw: string): ParsedTemplate {
  const { frontmatter, body } = splitFrontmatter(raw)
  const meta = parseMeta(id, frontmatter)
  return {
    meta,
    sections: splitSections(body),
    body,
  }
}

function renderText(template: string, vars: Record<string, unknown>): string {
  return Mustache.render(template.trim(), vars).trim()
}

function splitFrontmatter(raw: string): { frontmatter: string; body: string } {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/)
  if (!match) {
    return { frontmatter: '', body: raw }
  }
  return { frontmatter: match[1], body: match[2] }
}

function parseMeta(id: string, frontmatter: string): PromptTemplateMeta {
  const fields = new Map<string, string>()
  const inputs: string[] = []
  for (const line of frontmatter.split(/\r?\n/)) {
    const inputMatch = line.match(/^\s*-\s*name:\s*(.+?)\s*$/)
    if (inputMatch) {
      inputs.push(inputMatch[1])
      continue
    }

    const fieldMatch = line.match(/^([a-zA-Z0-9_-]+):\s*(.*?)\s*$/)
    if (fieldMatch) {
      fields.set(fieldMatch[1], fieldMatch[2])
    }
  }

  return {
    id: fields.get('id') ?? id,
    version: Number(fields.get('version') ?? 1),
    description: stripQuotes(fields.get('description') ?? ''),
    path: id,
    inputs,
  }
}

function splitSections(body: string): Record<string, string> {
  const sections: Record<string, string> = {}
  const pattern = /^# (system|user|expected)\s*$/gm
  const matches = [...body.matchAll(pattern)]
  for (let index = 0; index < matches.length; index += 1) {
    const current = matches[index]
    const next = matches[index + 1]
    const name = current[1]
    const start = (current.index ?? 0) + current[0].length
    const end = next?.index ?? body.length
    sections[name] = body.slice(start, end).trim()
  }
  return sections
}

function stripQuotes(value: string): string {
  return value.replace(/^['"]|['"]$/g, '')
}
