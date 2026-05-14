import { describe, expect, it } from 'vitest'
import { routes } from '../../../src/renderer/router'

describe('renderer router', () => {
  it('registers the Atlas board routes, settings, and root redirect', () => {
    const paths = routes.map((route) => route.path)

    expect(paths).toEqual([
      '/',
      '/overview',
      '/frame',
      '/frame/focus',
      '/brainstorm',
      '/generated',
      '/requirement/:draftId',
      '/decide',
      '/architect',
      '/storyboard',
      '/ship',
      '/settings',
    ])
  })
})
