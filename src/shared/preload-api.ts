import type { HealthPingResponse } from './types/health'

export interface AtlasPreloadApi {
  version: string
  health: {
    ping: () => Promise<HealthPingResponse>
  }
}

