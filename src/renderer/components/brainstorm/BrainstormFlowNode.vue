<script setup lang="ts">
import { Handle, Position } from '@vue-flow/core'
import type { BrainstormNodeVm } from '../../stores/brainstorm'

defineProps<{
  connectable: boolean
  node: BrainstormNodeVm
  selected: boolean
}>()

const emit = defineEmits<{
  select: [node: BrainstormNodeVm]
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
    <p>{{ node.body }}</p>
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
  </div>
</template>
