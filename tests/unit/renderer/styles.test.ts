import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = process.cwd()
const screenStyles = [
  'overview',
  'frame',
  'brainstorm',
  'requirement-detail',
  'decide',
  'architect',
  'storyboard',
  'ship',
]

describe('renderer style assets', () => {
  it('keeps copied prototype tokens and app css byte-for-byte aligned', () => {
    expect(read('src/renderer/styles/tokens.css')).toBe(
      read('express-yourself-html/styles/tokens.css'),
    )
    expect(read('src/renderer/styles/app.css')).toBe(read('express-yourself-html/styles/app.css'))
  })

  it('keeps copied screen css byte-for-byte aligned with linked prototypes', () => {
    for (const screen of screenStyles) {
      expect(read(`src/renderer/styles/screens/${screen}.css`)).toBe(
        read(`express-yourself-html/styles/screens/${screen}.css`),
      )
    }
  })

  it('bundles local Geist font files', () => {
    for (const family of ['geist-sans', 'geist-mono']) {
      for (const weight of ['400', '500', '600', '700']) {
        expect(
          existsSync(
            join(root, `src/renderer/assets/fonts/${family}-latin-${weight}-normal.woff2`),
          ),
        ).toBe(true)
      }
    }
  })
})

function read(path: string): string {
  return readFileSync(join(root, path), 'utf8')
}
