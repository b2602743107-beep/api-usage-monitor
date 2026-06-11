<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useMonitorStore } from '@/stores/monitor'
import LangSwitcher from '@/components/LangSwitcher.vue'

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const store = useMonitorStore()

const navItems = [
  { path: '/', label: () => t('sidebar.dashboard'), icon: '📊' },
  { path: '/apis', label: () => t('sidebar.apiManage'), icon: '⚡' }
]

const isActive = (path: string) => computed(() => route.path === path)

async function handleRefresh() {
  store.lastError = ''
  await store.pollNow()
}
</script>

<template>
  <aside class="sidebar">
    <div class="sidebar-header">
      <div class="logo">
        <span class="logo-icon">◈</span>
        <div>
          <div class="logo-title">{{ $t('sidebar.title') }}</div>
          <div class="logo-sub">{{ $t('sidebar.subtitle') }}</div>
        </div>
      </div>
      <LangSwitcher />
    </div>

    <nav class="sidebar-nav">
      <button
        v-for="item in navItems"
        :key="item.path"
        class="nav-item"
        :class="{ active: route.path === item.path }"
        @click="router.push(item.path)"
      >
        <span class="nav-icon">{{ item.icon }}</span>
        {{ item.label() }}
      </button>
    </nav>

    <div class="sidebar-apis" v-if="store.apis.length">
      <div class="section-label">{{ $t('sidebar.monitorList') }}</div>
      <button
        v-for="api in store.apis"
        :key="api.id"
        class="api-item"
        :class="{ active: store.selectedApiId === api.id && route.path === '/' }"
        @click="store.selectApi(api.id); router.push('/')"
      >
        <span class="api-dot" :class="{ enabled: api.enabled }"></span>
        {{ api.name }}
      </button>
    </div>

    <div class="sidebar-footer">
      <div class="update-info" v-if="store.lastUpdated">
        {{ $t('sidebar.lastUpdate') }} {{ store.lastUpdated }}
      </div>
      <div class="poll-error" v-if="store.lastError" :title="store.lastError">
        ⚠ {{ $t('sidebar.pollError') }}
      </div>
      <button class="btn btn-ghost refresh-btn" :disabled="store.loading" @click="handleRefresh">
        {{ store.loading ? $t('sidebar.refreshing') : `↻ ${$t('sidebar.refresh')}` }}
      </button>
    </div>
  </aside>
</template>

<style scoped>
.sidebar {
  width: 240px;
  min-width: 240px;
  background: var(--bg-secondary);
  border-right: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  padding: 20px 0;
}

.sidebar-header {
  padding: 0 20px 24px;
  border-bottom: 1px solid var(--border);
}

.logo {
  display: flex;
  align-items: center;
  gap: 12px;
}

.logo-icon {
  font-size: 28px;
  color: var(--accent);
  text-shadow: 0 0 20px var(--accent-glow);
}

.logo-title {
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.5px;
}

.logo-sub {
  font-size: 11px;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 1px;
}

.sidebar-nav {
  padding: 16px 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border-radius: 8px;
  background: transparent;
  color: var(--text-secondary);
  font-size: 14px;
  text-align: left;
  transition: all 0.2s;
}

.nav-item:hover {
  background: rgba(56, 189, 248, 0.08);
  color: var(--text-primary);
}

.nav-item.active {
  background: rgba(56, 189, 248, 0.12);
  color: var(--accent);
  border: 1px solid var(--border-active);
}

.nav-icon {
  font-size: 16px;
}

.sidebar-apis {
  flex: 1;
  overflow-y: auto;
  padding: 8px 12px;
}

.section-label {
  font-size: 11px;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 1px;
  padding: 8px 14px 6px;
}

.api-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 8px 14px;
  border-radius: 6px;
  background: transparent;
  color: var(--text-secondary);
  font-size: 13px;
  text-align: left;
  transition: all 0.2s;
}

.api-item:hover {
  background: rgba(255, 255, 255, 0.04);
  color: var(--text-primary);
}

.api-item.active {
  color: var(--accent);
}

.api-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--text-muted);
  flex-shrink: 0;
}

.api-dot.enabled {
  background: var(--success);
  box-shadow: 0 0 6px rgba(52, 211, 153, 0.5);
}

.sidebar-footer {
  padding: 16px 20px 0;
  border-top: 1px solid var(--border);
}

.update-info {
  font-size: 11px;
  color: var(--text-muted);
  margin-bottom: 10px;
}

.refresh-btn {
  width: 100%;
}

.poll-error {
  font-size: 11px;
  color: #f87171;
  background: rgba(248, 113, 113, 0.08);
  border: 1px solid rgba(248, 113, 113, 0.25);
  border-radius: 6px;
  padding: 6px 10px;
  margin-bottom: 8px;
  cursor: default;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
