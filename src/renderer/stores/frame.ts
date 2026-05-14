import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

export const useFrameStore = defineStore('frame', () => {
  const brief = ref('')
  const anchors = ref<unknown[]>([])
  const canAdvance = computed(() => brief.value.trim().length >= 50 && anchors.value.length >= 3)
  return { anchors, brief, canAdvance }
})
