<script setup lang="ts">
import { computed } from 'vue'

export interface BrainstormSankeyEdgeData {
  toneClass: string
  weight: number
}

const props = defineProps<{
  data: BrainstormSankeyEdgeData
  id: string
  sourceX: number
  sourceY: number
  targetX: number
  targetY: number
}>()

const path = computed(() => {
  const tension = Math.max(38, (props.targetX - props.sourceX) * 0.54)
  return `M ${props.sourceX} ${props.sourceY} C ${props.sourceX + tension} ${props.sourceY}, ${
    props.targetX - tension
  } ${props.targetY}, ${props.targetX} ${props.targetY}`
})

const hitWidth = computed(() => Math.max(14, props.data.weight + 8))
</script>

<template>
  <g class="bs-flow-edge">
    <path
      :id="id"
      class="bs-flow-link"
      :class="data.toneClass"
      :d="path"
      :stroke-width="data.weight"
      fill="none"
    />
    <path
      class="bs-flow-link-hit"
      :d="path"
      :stroke-width="hitWidth"
      fill="none"
    />
  </g>
</template>
