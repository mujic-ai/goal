import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { STAGE_NAV_ITEMS } from '../../shared/stages'
import type { StageId } from '../../shared/types/stage'

export const useShellStore = defineStore('shell', () => {
  const currentStage = ref<StageId>('overview')
  const sidebarHidden = ref(false)
  const copilotHidden = ref(false)
  const lastSavedAt = ref<Date | null>(null)

  const stages = computed(() => STAGE_NAV_ITEMS)

  function setCurrentStage(stage: StageId): void {
    currentStage.value = stage
  }

  function markSaved(date = new Date()): void {
    lastSavedAt.value = date
  }

  function toggleCopilot(): void {
    copilotHidden.value = !copilotHidden.value
  }

  function toggleSidebar(): void {
    sidebarHidden.value = !sidebarHidden.value
  }

  return {
    copilotHidden,
    currentStage,
    lastSavedAt,
    markSaved,
    setCurrentStage,
    sidebarHidden,
    stages,
    toggleCopilot,
    toggleSidebar,
  }
})
