<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { STAGE_NAV_ITEMS } from '../../../shared/stages'
import type { StageId, StageNavItem } from '../../../shared/types/stage'
import { PROTOTYPE_STAGE_PROGRESS } from '../../services/progress'
import Icon from '../icons/Icon.vue'

const props = withDefaults(
  defineProps<{
    activeStage: StageId
    collapsed?: boolean
    project?: string
    autoSavedAt?: string
  }>(),
  {
    collapsed: false,
    project: 'Reservation v2 — late-cancel policy',
    autoSavedAt: '14:22',
  },
)
defineEmits<{
  'toggle-collapse': []
}>()

type LinearStageItem = StageNavItem & { id: Exclude<StageId, 'overview'> }

const linearStages = computed(() =>
  STAGE_NAV_ITEMS.filter((stage): stage is LinearStageItem => stage.id !== 'overview'),
)
const activeLinearIndex = computed(() =>
  linearStages.value.findIndex((stage) => stage.id === props.activeStage),
)

function stageProgress(stage: LinearStageItem) {
  return PROTOTYPE_STAGE_PROGRESS[stage.id]
}
</script>

<template>
  <aside
    class="rail"
    :class="{ collapsed }"
  >
    <div class="rail-head">
      <div class="brand-mark">
        A
      </div>
      <div class="brand-copy">
        <div class="brand-name">
          Atlas
        </div>
        <div class="brand-sub">
          Clarify · Hand off
        </div>
      </div>
      <div class="rail-head-action">
        <button
          class="btn btn-icon ghost rail-toggle"
          :title="collapsed ? '展开左侧栏' : '折叠左侧栏'"
          @click="$emit('toggle-collapse')"
        >
          <Icon
            name="chevL"
            :size="14"
            :class="{ flip: collapsed }"
          />
        </button>
      </div>
    </div>

    <div
      v-if="!collapsed"
      class="rail-project"
    >
      <div class="lbl">
        Project
      </div>
      <div class="proj">
        <span>{{ project }}</span>
        <span class="chev">
          <Icon
            name="chevD"
            :size="12"
          />
        </span>
      </div>
    </div>

    <nav class="rail-stages">
      <div class="rail-section-head">
        <span class="kicker">Stages</span>
        <span class="mono rail-mode">6 · LINEAR</span>
      </div>

      <RouterLink
        v-for="(stage, index) in linearStages"
        :key="stage.id"
        :to="stage.path"
        class="stage-item"
        :class="{
          active: activeStage === stage.id,
          done:
            stageProgress(stage).progress === 100 ||
            (activeLinearIndex >= 0 && index < activeLinearIndex),
        }"
      >
        <div class="stage-node">
          <Icon
            v-if="
              stageProgress(stage).progress === 100 ||
                (activeLinearIndex >= 0 && index < activeLinearIndex)
            "
            name="check"
            :size="13"
            :stroke-width="2.25"
          />
          <template v-else>
            {{ stage.no }}
          </template>
        </div>
        <div class="stage-meta">
          <div class="stage-name">
            {{ stage.zhName }}
          </div>
          <div class="stage-kicker">
            {{ stage.shortName }}
          </div>
        </div>
        <div
          class="stage-progress"
          :class="{ warn: stageProgress(stage).blocked > 0 }"
        >
          {{
            stageProgress(stage).blocked > 0
              ? `${stageProgress(stage).blocked}!`
              : `${stageProgress(stage).progress}%`
          }}
        </div>
      </RouterLink>

      <div
        v-if="!collapsed"
        class="rail-spacer"
      />
      <div
        v-if="!collapsed"
        class="rail-section-head overview-head"
      >
        <span class="kicker">Overview</span>
      </div>

      <RouterLink
        to="/overview"
        class="stage-item"
        :class="{ active: activeStage === 'overview' }"
      >
        <div
          class="stage-node overview-node"
          :class="{ active: activeStage === 'overview' }"
        >
          <Icon
            name="map"
            :size="13"
          />
        </div>
        <div class="stage-meta">
          <div class="stage-name">
            全景图
          </div>
          <div class="stage-kicker">
            CONSTELLATION
          </div>
        </div>
        <div class="stage-progress mono">
          ⌘O
        </div>
      </RouterLink>
    </nav>

    <div
      v-if="!collapsed"
      class="rail-foot"
    >
      <div class="lbl">
        Auto-saved · {{ autoSavedAt }}
      </div>
      <div class="who">
        <div class="avatar">
          YT
        </div>
        <span>Yutian Tang</span>
        <span class="pill owner-pill">Owner</span>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.rail-head-action {
  margin-left: auto;
}

.rail-toggle {
  width: 28px;
  height: 28px;
}

.rail-toggle .flip {
  transform: rotate(180deg);
}

.proj span:first-child {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rail-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 10px 10px;
}

.rail-mode {
  color: var(--ink-4);
  font-size: 10px;
}

.stage-item {
  text-decoration: none;
}

.rail-spacer {
  height: 18px;
}

.overview-head {
  padding-bottom: 6px;
}

.overview-node {
  background: transparent;
  border-style: dashed;
  color: var(--ink-3);
}

.overview-node.active {
  background: var(--iris);
  border-style: solid;
  color: var(--bg-canvas);
}

.owner-pill {
  margin-left: auto;
}

.rail.collapsed {
  align-items: stretch;
}

.rail.collapsed .rail-head {
  padding: 18px 12px 12px;
  flex-direction: column;
  gap: 10px;
}

.rail.collapsed .brand-copy,
.rail.collapsed .rail-section-head,
.rail.collapsed .stage-meta,
.rail.collapsed .stage-progress {
  display: none;
}

.rail.collapsed .rail-head-action {
  margin-left: 0;
}

.rail.collapsed .rail-stages {
  padding: 10px 8px;
  align-items: center;
  gap: 8px;
}

.rail.collapsed .stage-item {
  width: 40px;
  height: 40px;
  padding: 6px;
  display: grid;
  grid-template-columns: 1fr;
  place-items: center;
}

.rail.collapsed .stage-item.active::before {
  left: -8px;
}

.rail.collapsed .stage-node {
  width: 28px;
  height: 28px;
}
</style>
