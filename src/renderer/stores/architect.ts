import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

export const useArchitectStore = defineStore('architect', () => {
  const structureNodes = ref<unknown[]>([])
  const structureEdges = ref<unknown[]>([])
  const canAdvance = computed(() => structureNodes.value.length > 0)
  return { canAdvance, structureEdges, structureNodes }
})
