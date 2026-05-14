export interface JsonPartial {
  path: string
  value: unknown
}

export class JsonStreamParser {
  private buffer = ''
  private readonly emitted = new Map<string, string>()

  feed(text: string): JsonPartial[] {
    this.buffer += text
    const parsed = parseJsonLike(this.buffer)
    if (!isRecord(parsed)) {
      return []
    }

    const partials: JsonPartial[] = []
    for (const [key, value] of Object.entries(parsed)) {
      const signature = JSON.stringify(value)
      if (this.emitted.get(key) === signature) {
        continue
      }
      this.emitted.set(key, signature)
      partials.push({ path: `$.${key}`, value })
    }
    return partials
  }

  finalize(full = this.buffer): unknown {
    return parseJsonLike(full)
  }
}

export function parseJsonLike(raw: string): unknown {
  const text = raw.trim()
  if (!text) {
    return undefined
  }

  const direct = tryParseJson(text)
  if (direct !== undefined) {
    return direct
  }

  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fenced) {
    const parsed = tryParseJson(fenced[1].trim())
    if (parsed !== undefined) {
      return parsed
    }
  }

  const firstObject = text.indexOf('{')
  const lastObject = text.lastIndexOf('}')
  if (firstObject >= 0 && lastObject > firstObject) {
    const parsed = tryParseJson(text.slice(firstObject, lastObject + 1))
    if (parsed !== undefined) {
      return parsed
    }
  }

  const firstArray = text.indexOf('[')
  const lastArray = text.lastIndexOf(']')
  if (firstArray >= 0 && lastArray > firstArray) {
    const parsed = tryParseJson(text.slice(firstArray, lastArray + 1))
    if (parsed !== undefined) {
      return parsed
    }
  }

  return undefined
}

function tryParseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
