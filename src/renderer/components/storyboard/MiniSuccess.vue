<script setup lang="ts">
import Icon from '../icons/Icon.vue'
</script>

<template>
  <div class="mui-mini">
    <div class="mui-bar">
      <div class="dot" />
      <div class="ttl">
        取消成功
      </div>
    </div>
    <div class="mui-success compact">
      <div class="ring">
        <Icon
          name="check"
          :size="14"
          :stroke-width="2.5"
        />
      </div>
      <div class="txt">
        已取消
      </div>
      <div class="sub">
        退款与罚金已同步
      </div>
    </div>
  </div>
</template>
