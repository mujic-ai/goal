import { describe, expect, it } from 'vitest'
import { JsonStreamParser, parseJsonLike } from '../../../src/main/llm/json-stream-parser'

describe('JsonStreamParser', () => {
  it('parses fenced or surrounded JSON on finalize', () => {
    expect(parseJsonLike('```json\n{"tag":"SUGGEST"}\n```')).toEqual({ tag: 'SUGGEST' })
    expect(parseJsonLike('prefix {"ok":true} suffix')).toEqual({ ok: true })
  })

  it('emits changed top-level fields when complete JSON arrives', () => {
    const parser = new JsonStreamParser()

    expect(parser.feed('{"title":"A"')).toEqual([])
    expect(parser.feed(',"tag":"TRACE"}')).toEqual([
      { path: '$.title', value: 'A' },
      { path: '$.tag', value: 'TRACE' },
    ])
    expect(parser.feed('')).toEqual([])
  })
})
