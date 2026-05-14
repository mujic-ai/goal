import type { OverviewSummaryInput } from '../../shared/types/overview'

export function getOverviewSummary(input: OverviewSummaryInput) {
  return window.atlas.overview.summary(input)
}
