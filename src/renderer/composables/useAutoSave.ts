import { computed, onBeforeUnmount, ref } from 'vue'
import { useShellStore } from '../stores/shell'

export function useAutoSave() {
  const shell = useShellStore()
  const now = ref(new Date())
  const interval = window.setInterval(() => {
    now.value = new Date()
  }, 2000)

  const autoSavedLabel = computed(() => {
    const savedAt = shell.lastSavedAt ?? now.value
    return savedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  })

  shell.markSaved(now.value)

  onBeforeUnmount(() => window.clearInterval(interval))

  return { autoSavedLabel }
}
