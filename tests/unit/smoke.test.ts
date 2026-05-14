import { describe, expect, it } from 'vitest'
import { ATLAS_APP_NAME } from '../../src/shared/constants'

describe('project skeleton', () => {
  it('exposes the app name', () => {
    expect(ATLAS_APP_NAME).toBe('Atlas Clarification Workbench')
  })
})

