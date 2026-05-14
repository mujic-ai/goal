import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

export const useShipStore = defineStore('ship', () => {
  const deliverables = ref<unknown[]>([])
  const preflightPassed = ref(false)
  const canExport = computed(() => deliverables.value.length >= 3 && preflightPassed.value)
  return { canExport, deliverables, preflightPassed }
})
