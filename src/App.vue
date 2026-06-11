<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { useMonitorStore } from '@/stores/monitor'
import AppSidebar from '@/components/AppSidebar.vue'

const store = useMonitorStore()
let cleanup: (() => void) | null = null

onMounted(async () => {
  cleanup = store.initListeners()
  await store.refresh()
})

onUnmounted(() => {
  cleanup?.()
})
</script>

<template>
  <div class="app-layout">
    <AppSidebar />
    <main class="app-main">
      <router-view />
    </main>
  </div>
</template>

<style scoped>
.app-layout {
  display: flex;
  height: 100vh;
  background:
    radial-gradient(ellipse at 20% 0%, rgba(56, 189, 248, 0.08) 0%, transparent 50%),
    radial-gradient(ellipse at 80% 100%, rgba(129, 140, 248, 0.06) 0%, transparent 50%),
    var(--bg-primary);
}

.app-main {
  flex: 1;
  overflow: auto;
  padding: 24px 28px;
}
</style>
