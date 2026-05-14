import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useOverviewStore = defineStore('overview', () => {
  const loading = ref(false)
  return { loading }
})
