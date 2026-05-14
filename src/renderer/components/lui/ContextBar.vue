<script setup lang="ts">
defineProps<{
  contextLine?: string
  selected?: boolean
}>()
</script>

<template>
  <div
    class="copilot-context"
    :class="{ selected }"
  >
    <div class="pulse" />
    <div class="ctx-text">
      <slot>{{ contextLine }}</slot>
    </div>
  </div>
</template>

<style scoped>
.copilot-context {
  margin: 12px 20px 0;
  padding: 10px 12px;
  border-radius: var(--r-md, 10px);
  background: var(--bg-elev-1);
  border: 1px solid var(--line-soft);
  display: flex;
  align-items: center;
  gap: 10px;
}

.copilot-context.selected {
  border-color: oklch(0.4 0.1 268);
  background: oklch(0.3 0.08 268 / 0.28);
}

.pulse {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--green, oklch(0.78 0.13 160));
  box-shadow: 0 0 0 4px oklch(0.78 0.13 160 / 0.18);
  flex-shrink: 0;
}

.ctx-text {
  min-width: 0;
  color: var(--ink-2, var(--ink-1));
  font-size: 11.5px;
}

.ctx-text :deep(strong) {
  color: var(--ink-1);
  font-weight: 600;
}
</style>
