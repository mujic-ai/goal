<script setup lang="ts">
withDefaults(
  defineProps<{
    title: string
    label?: string
    clearable?: boolean
  }>(),
  {
    label: '已选中',
    clearable: true,
  },
)

const emit = defineEmits<{
  clear: []
}>()
</script>

<template>
  <div class="selection-badge">
    <span
      class="selection-icon"
      aria-hidden="true"
    />
    <span>{{ label }}</span>
    <strong>{{ title }}</strong>
    <button
      v-if="clearable"
      type="button"
      aria-label="clear selected page"
      @click="emit('clear')"
    >
      ×
    </button>
  </div>
</template>

<style scoped>
.selection-badge {
  max-width: 100%;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 28px;
  padding: 4px 6px 4px 8px;
  border-radius: 8px;
  border: 1px solid oklch(0.4 0.1 268);
  background: oklch(0.3 0.08 268 / 0.35);
  color: var(--ink-2, var(--ink-1));
  font-size: 11px;
}

.selection-icon {
  width: 12px;
  height: 12px;
  border: 1.5px solid var(--iris-hi, var(--iris));
  border-radius: 3px;
  flex-shrink: 0;
}

.selection-badge span:not(.selection-icon) {
  color: var(--ink-4);
  font-family: var(--font-mono);
  font-size: 9.5px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  white-space: nowrap;
}

.selection-badge strong {
  min-width: 0;
  overflow: hidden;
  color: var(--ink-1);
  font-size: 11.5px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.selection-badge button {
  width: 18px;
  height: 18px;
  border: 0;
  border-radius: 5px;
  background: var(--bg-elev-2, oklch(0.25 0.014 264));
  color: var(--ink-4);
  display: grid;
  place-items: center;
  padding: 0;
  flex-shrink: 0;
}
</style>
