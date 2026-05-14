<script setup lang="ts">
import type { TopbarAction } from './types'
import Icon from '../icons/Icon.vue'

withDefaults(
  defineProps<{
    kicker: string
    title: string
    sub: string
    actions?: TopbarAction[]
  }>(),
  {
    actions: () => [],
  },
)
</script>

<template>
  <header class="topbar">
    <div class="topbar-left">
      <div class="topbar-title">
        <span class="step-tag">{{ kicker }}</span>
        <h1>{{ title }}</h1>
      </div>
      <div class="topbar-sub">
        {{ sub }}
      </div>
    </div>
    <div class="topbar-actions">
      <button
        v-for="action in actions"
        :key="action.label"
        class="btn"
        :class="{ ghost: action.variant === 'ghost', primary: action.variant === 'primary' }"
      >
        <Icon
          v-if="action.icon"
          :name="action.icon"
          :size="13"
          :stroke-width="action.icon === 'check' ? 2.25 : 1.75"
        />
        {{ action.label }}
      </button>
    </div>
  </header>
</template>
