import type {
  PreflightRunInput,
  PreflightStageCheckInput,
} from '../../shared/types/preflight'

export function runPreflightChecks(input: PreflightRunInput) {
  return window.atlas.preflight.run(input)
}

export function checkPreflightStage(input: PreflightStageCheckInput) {
  return window.atlas.preflight.checkStage(input)
}
