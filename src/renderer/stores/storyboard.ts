import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

export const useStoryboardStore = defineStore('storyboard', () => {
  const pageNodes = ref<unknown[]>([])
  const flowEdges = ref<unknown[]>([])
  const selectedPageId = ref<string | null>(null)
  const canAdvance = computed(() => pageNodes.value.length > 0)
  return { canAdvance, flowEdges, pageNodes, selectedPageId }
})
