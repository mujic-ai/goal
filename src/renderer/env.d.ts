/// <reference types="vite/client" />

import type { AtlasPreloadApi } from '../shared/preload-api'

declare global {
  interface Window {
    atlas: AtlasPreloadApi
  }
}

export {}
