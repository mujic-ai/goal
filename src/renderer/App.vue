<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { pingHealth } from './api/health'
import { STAGE_NAV_ITEMS } from '../shared/stages'
import type { StageId } from '../shared/types/stage'
import { useShellStore } from './stores/shell'

const version = window.atlas.version
const healthStatus = ref('checking IPC...')
const shell = useShellStore()
const route = useRoute()

const navItems = computed(() => STAGE_NAV_ITEMS)

watch(
  () => route.path,
  (path) => {
    const item = STAGE_NAV_ITEMS.find((stage) => stage.path === path)
    if (item) {
      shell.setCurrentStage(item.id as StageId)
    }
  },
  { immediate: true },
)

onMounted(async () => {
  try {
    const health = await pingHealth()
    healthStatus.value = `IPC ${health.ok ? 'ok' : 'failed'} · ${health.databasePath}`
  } catch (error) {
    healthStatus.value = error instanceof Error ? error.message : 'IPC health check failed'
  }
})
</script>

<template>
  <main class="atlas-app">
    <aside
      class="route-rail"
      aria-label="Atlas stage navigation"
    >
      <div class="brand">
        <div class="brand-mark">
          A
        </div>
        <div>
          <p class="eyebrow">
            Atlas
          </p>
          <p class="meta">
            v{{ version }}
          </p>
        </div>
      </div>

      <nav>
        <RouterLink
          v-for="item in navItems"
          :key="item.id"
          :to="item.path"
          class="route-link"
        >
          <span>{{ item.no }}</span>
          <strong>{{ item.zhName }}</strong>
          <small>{{ item.shortName }}</small>
        </RouterLink>
      </nav>

      <p class="health">
        {{ healthStatus }}
      </p>
    </aside>

    <section class="route-stage">
      <RouterView />
    </section>
  </main>
</template>

<style scoped>
.atlas-app {
  min-height: 100vh;
  display: grid;
  grid-template-columns: 256px 1fr;
  background: var(--bg-canvas);
  color: var(--ink-1);
  font-family: var(--font-sans);
}

.route-rail {
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-height: 100vh;
  padding: 24px;
  border-right: 1px solid var(--line-soft);
  background: oklch(0.18 0.014 264);
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.brand-mark {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  display: grid;
  place-items: center;
  background: linear-gradient(150deg, var(--iris) 0%, oklch(0.62 0.18 290) 100%);
  color: var(--bg-canvas);
  font-family: var(--font-mono);
  font-size: 18px;
  font-weight: 700;
}

.eyebrow,
.meta {
  margin: 0;
  color: var(--ink-4);
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.route-link {
  display: grid;
  grid-template-columns: 34px 1fr auto;
  align-items: center;
  gap: 10px;
  min-height: 42px;
  padding: 0 10px;
  border: 1px solid transparent;
  border-radius: 10px;
  color: var(--ink-3);
  font-size: 12px;
  text-decoration: none;
}

.route-link.router-link-active {
  border-color: var(--line-soft);
  background: var(--bg-elev-1);
  color: var(--ink-1);
}

.route-link span,
.route-link small {
  color: var(--ink-4);
  font-family: var(--font-mono);
  font-size: 10px;
}

.route-link strong {
  font-weight: 600;
}

.route-stage {
  min-width: 0;
  min-height: 100vh;
}

.health {
  margin: auto 0 0;
  color: var(--ink-3);
  font-family: var(--font-mono);
  font-size: 10px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
