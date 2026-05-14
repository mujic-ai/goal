<script setup lang="ts">
import type { GeneratedObjectiveNode } from '../../../shared/types/brainstorm'

defineProps<{
  node: GeneratedObjectiveNode
}>()
</script>

<template>
  <div class="go-node">
    <div class="go-card">
      <div class="go-head">
        <span>{{ node.idx }}</span>
        <b>FROM {{ node.source }}</b>
      </div>
      <h4>{{ node.text }}</h4>
      <div class="go-lists">
        <p
          v-for="item in node.krs"
          :key="`kr-${item}`"
        >
          <strong>KR</strong>{{ item }}
        </p>
        <p
          v-for="item in node.ngs"
          :key="`ng-${item}`"
          class="ng"
        >
          <strong>NG</strong>{{ item }}
        </p>
      </div>
    </div>
    <div
      v-if="node.children.length > 0"
      class="go-children"
    >
      <OutputTreeNode
        v-for="child in node.children"
        :key="child.idx"
        :node="child"
      />
    </div>
  </div>
</template>
