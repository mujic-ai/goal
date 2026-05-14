import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

export const useDecideStore = defineStore('decide', () => {
  const requirements = ref<unknown[]>([])
  const canAdvance = computed(() => requirements.value.length > 0)
  return { canAdvance, requirements }
})
