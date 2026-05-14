import type { ApplyOpsInput } from '../../shared/types/lui'

export function applyOps(input: ApplyOpsInput) {
  return window.atlas.ops.apply(input)
}
