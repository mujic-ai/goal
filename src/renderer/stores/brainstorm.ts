import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

export const useBrainstormStore = defineStore('brainstorm', () => {
  const nodes = ref<unknown[]>([])
  const edges = ref<unknown[]>([])
  const canAdvance = computed(() => nodes.value.length > 0)
  return { canAdvance, edges, nodes }
})
