<script setup lang="ts">
const version = window.atlas?.version ?? 'dev'
</script>

<template>
  <main class="atlas-boot">
    <section
      class="boot-card"
      aria-label="Atlas boot screen"
    >
      <div class="brand-mark">
        A
      </div>
      <div>
        <p class="eyebrow">
          Atlas Clarification Workbench
        </p>
        <h1>Atlas</h1>
        <p class="sub">
          Electron v1 skeleton is ready.
        </p>
        <p class="meta">
          v{{ version }} · 1440 × 920 desktop shell
        </p>
      </div>
    </section>
  </main>
</template>

<style scoped>
.atlas-boot {
  min-height: 100vh;
  display: grid;
  place-items: center;
  background: var(--bg-canvas);
  color: var(--ink-1);
  font-family: var(--font-sans);
}

.boot-card {
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 26px 30px;
  border: 1px solid var(--line-soft);
  border-radius: 18px;
  background: var(--bg-elev-1);
  box-shadow: var(--shadow-2);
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

h1 {
  margin: 4px 0 2px;
  color: var(--ink-1);
  font-size: 26px;
  font-weight: 650;
  letter-spacing: -0.02em;
}

.sub {
  margin: 0 0 8px;
  color: var(--ink-3);
  font-size: 13px;
}
</style>
