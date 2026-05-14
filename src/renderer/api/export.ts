import type { ExportHandoffInput } from '../../shared/types/export'

export function exportHandoffZip(input: ExportHandoffInput) {
  return window.atlas.export.handoff(input)
}
