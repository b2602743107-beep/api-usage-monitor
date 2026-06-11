<script setup lang="ts">
defineProps<{
  label: string
  value: string | number
  unit?: string
  status?: 'normal' | 'warning' | 'danger'
  subtext?: string
}>()
</script>

<template>
  <div class="stat-card card">
    <div class="stat-header">
      <span class="stat-label">{{ label }}</span>
      <span v-if="status" class="badge" :class="`badge-${status === 'normal' ? 'success' : status}`">
        {{ status === 'normal' ? '正常' : status === 'warning' ? '接近上限' : '已超限' }}
      </span>
    </div>
    <div class="stat-body">
      <span class="stat-value">{{ value }}</span>
      <span v-if="unit" class="stat-unit">{{ unit }}</span>
    </div>
    <div v-if="subtext" class="stat-sub">{{ subtext }}</div>
  </div>
</template>

<style scoped>
.stat-card {
  min-height: 120px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.stat-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.stat-body {
  display: flex;
  align-items: baseline;
  gap: 6px;
  margin: 8px 0;
}

.stat-unit {
  font-size: 14px;
  color: var(--text-muted);
}

.stat-sub {
  font-size: 12px;
  color: var(--text-muted);
}
</style>
