import type { HealthPingResponse } from '../../shared/types/health'

export function pingHealth(): Promise<HealthPingResponse> {
  return window.atlas.health.ping()
}

