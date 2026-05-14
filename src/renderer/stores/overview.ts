import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { OverviewSummary } from '../../shared/types/overview'
import { getOverviewSummary } from '../api/overview'

export const useOverviewStore = defineStore('overview', () => {
  const loading = ref(false)
  const summary = ref<OverviewSummary | null>(null)

  async function fetch(projectId: string): Promise<void> {
    loading.value = true
    try {
      summary.value = await getOverviewSummary({ projectId })
    } finally {
      loading.value = false
    }
  }

  return { fetch, loading, summary }
})
