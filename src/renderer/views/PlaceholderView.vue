<script setup lang="ts">
defineProps<{
  kicker: string
  title: string
  subtitle: string
}>()
</script>

<template>
  <section class="placeholder-view">
    <p class="kicker">
      {{ kicker }}
    </p>
    <h1>{{ title }}</h1>
    <p>{{ subtitle }}</p>
  </section>
</template>

<style scoped>
.placeholder-view {
  min-height: 100%;
  padding: 48px;
  color: var(--ink-1);
  font-family: var(--font-sans);
}

.kicker {
  margin: 0 0 12px;
  color: var(--ink-4);
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

h1 {
  margin: 0 0 10px;
  font-size: 32px;
  font-weight: 650;
}

p {
  margin: 0;
  color: var(--ink-3);
}
</style>
