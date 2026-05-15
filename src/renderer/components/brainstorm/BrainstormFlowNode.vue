<script setup lang="ts">
/* eslint-disable vue/no-v-html */
import { Handle, Position } from '@vue-flow/core'
import type { BrainstormNodeVm } from '../../stores/brainstorm'
import { richTextToHtml } from '../../../shared/rich-text'

defineProps<{
  connectable: boolean
  node: BrainstormNodeVm
  selected: boolean
}>()

const emit = defineEmits<{
  select: [node: BrainstormNodeVm]
  resizeStart: [node: BrainstormNodeVm, event: PointerEvent]
}>()
</script>

<template>
  <div
    class="bs-flow-node"
    :class="[node.toneClass, { selected }]"
    @click="emit('select', node)"
  >
    <Handle
      id="in"
      class="bs-node-handle in"
      type="target"
      :position="Position.Left"
      :connectable="connectable"
      :connectable-start="false"
    />

    <div class="bs-node-id">
      {{ node.bid }}
    </div>
    <h4>{{ node.title }}</h4>
    <div
      class="bs-node-body"
      v-html="richTextToHtml(node.body)"
    />
    <div
      v-if="node.col === 'goal'"
      class="bs-node-action"
    >
      纳入 O 树
    </div>
    <div
      v-if="node.col === 'demand'"
      class="bs-node-action"
    >
      生成 02C
    </div>

    <Handle
      id="out"
      class="bs-node-handle out"
      type="source"
      :position="Position.Right"
      :connectable="connectable"
      :connectable-end="false"
    />
    <button
      class="bs-node-resize nodrag nopan"
      type="button"
      aria-label="拖动调整卡片高度"
      title="拖动调整卡片高度"
      @pointerdown.stop.prevent="emit('resizeStart', node, $event)"
    />
  </div>
</template>
