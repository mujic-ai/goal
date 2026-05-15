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
  it('keeps renderer tokens and app css bundled locally', () => {
    expect(read('src/renderer/styles/tokens.css')).toContain('--bg-app')
    expect(read('src/renderer/styles/app.css')).toContain('.app')
  })

  it('keeps screen css modules bundled locally', () => {
    for (const screen of screenStyles) {
      expect(existsSync(join(root, `src/renderer/styles/screens/${screen}.css`))).toBe(true)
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
