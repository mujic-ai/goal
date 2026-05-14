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
    project?: string
    autoSavedAt?: string
  }>(),
  {
    project: 'Reservation v2 — late-cancel policy',
    autoSavedAt: '14:22',
  },
)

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
  <aside class="rail">
    <div class="rail-head">
      <div class="brand-mark">
        A
      </div>
      <div>
        <div class="brand-name">
          Atlas
        </div>
        <div class="brand-sub">
          Clarify · Hand off
        </div>
      </div>
      <div class="rail-head-action">
        <button class="btn btn-icon ghost rail-search">
          <Icon
            name="search"
            :size="14"
          />
        </button>
      </div>
    </div>

    <div class="rail-project">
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

      <div class="rail-spacer" />
      <div class="rail-section-head overview-head">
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

    <div class="rail-foot">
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

.rail-search {
  width: 28px;
  height: 28px;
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
</style>
