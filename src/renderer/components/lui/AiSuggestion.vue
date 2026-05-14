<script setup lang="ts">
import type { LuiSuggestion } from '../../../shared/types/lui'

withDefaults(
  defineProps<{
    suggestion: LuiSuggestion
    disabled?: boolean
    accepted?: boolean
    ignored?: boolean
  }>(),
  {
    disabled: false,
    accepted: false,
    ignored: false,
  },
)

const emit = defineEmits<{
  accept: [suggestion: LuiSuggestion]
  ignore: [suggestion: LuiSuggestion]
  action: [actionId: string, suggestion: LuiSuggestion]
}>()
</script>

<template>
  <div
    class="ai-suggestion"
    :class="{ accepted, ignored }"
  >
    <div class="sug-head">
      <div class="sug-title">
        {{ suggestion.title }}
      </div>
      <div
        class="sug-tag"
        :data-tag="suggestion.tag"
      >
        {{ suggestion.tag }}
      </div>
    </div>
    <div class="sug-body">
      {{ suggestion.body }}
    </div>
    <div class="sug-actions">
      <button
        class="btn btn-sm primary"
        :disabled="disabled || accepted || ignored"
        @click="emit('accept', suggestion)"
      >
        {{ suggestion.acceptLabel ?? '采纳' }}
      </button>
      <button
        class="btn btn-sm"
        :disabled="disabled || accepted || ignored"
        @click="emit('ignore', suggestion)"
      >
        {{ suggestion.ignoreLabel ?? '忽略' }}
      </button>
      <button
        v-for="action in suggestion.actions ?? []"
        :key="action.id"
        class="btn btn-sm"
        :disabled="disabled"
        @click="emit('action', action.id, suggestion)"
      >
        {{ action.label }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.ai-suggestion {
  margin-top: 8px;
  padding: 10px 12px;
  border-radius: var(--r-md, 10px);
  background: var(--bg-elev-1);
  border: 1px solid var(--line-soft);
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.ai-suggestion.accepted,
.ai-suggestion.ignored {
  opacity: 0.68;
}

.sug-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
}

.sug-title {
  min-width: 0;
  overflow: hidden;
  color: var(--ink-1);
  font-size: 12px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sug-tag {
  flex-shrink: 0;
  color: var(--iris-hi, var(--iris));
  font-family: var(--font-mono);
  font-size: 9.5px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  white-space: nowrap;
}

.sug-tag[data-tag='WEAK'] {
  color: var(--ink-3);
}

.sug-tag[data-tag='CLARIFY'],
.sug-tag[data-tag='Q'] {
  color: var(--amber, oklch(0.76 0.14 76));
}

.sug-tag[data-tag='TRACE'] {
  color: var(--teal, oklch(0.75 0.12 190));
}

.sug-tag[data-tag='PREFLIGHT'],
.sug-tag[data-tag='READY'] {
  color: var(--green, oklch(0.78 0.13 160));
}

.sug-tag[data-tag='BRANCH'] {
  color: var(--rose, oklch(0.78 0.13 20));
}

.sug-body {
  color: var(--ink-3);
  font-size: 11.5px;
  line-height: 1.5;
}

.sug-actions {
  display: flex;
  gap: 6px;
}

.btn {
  min-width: 0;
  border: 1px solid var(--line-soft);
  border-radius: 8px;
  background: var(--bg-elev-2, oklch(0.25 0.014 264));
  color: var(--ink-2, var(--ink-1));
  font: inherit;
}

.btn-sm {
  flex: 1;
  min-height: 28px;
  padding: 0 10px;
  font-size: 11.5px;
}

.btn.primary {
  border-color: transparent;
  background: var(--iris);
  color: var(--bg-canvas);
  font-weight: 600;
}

.btn:disabled {
  cursor: default;
  opacity: 0.55;
}
</style>
