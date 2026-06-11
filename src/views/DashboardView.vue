<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { useMonitorStore } from '@/stores/monitor'
import StatCard from '@/components/StatCard.vue'
import UsageChart from '@/components/UsageChart.vue'

const { t } = useI18n()
const store = useMonitorStore()
const router = useRouter()
const pollInterval = ref(30)

onMounted(async () => {
  try {
    pollInterval.value = await window.electronAPI.getPollInterval()
  } catch {
    pollInterval.value = 30
  }
})

async function handleRefresh() {
  await store.pollNow()
}

const current = computed(() => store.selectedDashboard)

// DeepSeek / balance-style APIs: raw_balance is the actual balance
// daily_usage / monthly_usage are computed deltas (balance spent)
const rawBalance = computed(() => current.value?.latest?.raw_balance ?? 0)
const dailyUsage = computed(() => current.value?.latest?.daily_usage ?? 0)
const monthlyUsage = computed(() => current.value?.latest?.monthly_usage ?? 0)
const estimatedCost = computed(() => current.value?.latest?.estimated_cost ?? 0)

function getUsageStatus(): 'normal' | 'warning' | 'danger' {
  const api = current.value?.api
  if (!api || api.usage_limit <= 0) return 'normal'
  const ratio = monthlyUsage.value / api.usage_limit
  if (ratio >= 1) return 'danger'
  if (ratio >= 0.8) return 'warning'
  return 'normal'
}

function getCostStatus(): 'normal' | 'warning' | 'danger' {
  const api = current.value?.api
  if (!api || api.cost_limit <= 0) return 'normal'
  const ratio = estimatedCost.value / api.cost_limit
  if (ratio >= 1) return 'danger'
  if (ratio >= 0.8) return 'warning'
  return 'normal'
}

function getBalanceStatus(): 'normal' | 'warning' | 'danger' {
  if (rawBalance.value <= 0) return 'danger'
  if (rawBalance.value < 5) return 'warning'
  return 'normal'
}

function formatNum(n: number): string {
  return n.toLocaleString(undefined, { maximumFractionDigits: 2 })
}

const usageSubtext = computed(() => {
  const limit = current.value?.api.usage_limit
  if (!limit || limit <= 0) return t('dashboard.noLimit')
  const pct = ((monthlyUsage.value / limit) * 100).toFixed(1)
  return t('dashboard.usagePct', { pct, limit: formatNum(limit) })
})

const costSubtext = computed(() => {
  const limit = current.value?.api.cost_limit
  if (!limit || limit <= 0) return t('dashboard.noLimit')
  const pct = ((estimatedCost.value / limit) * 100).toFixed(1)
  return t('dashboard.costPct', { pct, limit: formatNum(limit) })
})
</script>

<template>
  <div class="dashboard">
    <header class="page-header">
      <div>
        <h1>{{ current?.api.name || t('dashboard.title') }}</h1>
        <p class="subtitle">
          {{ current ? t('dashboard.subtitle') : '' }}
        </p>
      </div>
      <div class="header-actions">
        <div class="poll-error-inline" v-if="store.lastError" :title="store.lastError">
          ⚠ {{ $t('sidebar.pollError') }}
        </div>
        <button v-if="!store.apis.length" class="btn btn-primary" @click="router.push('/apis')">
          {{ $t('dashboard.addApi') }}
        </button>
        <button
          v-else
          class="btn btn-ghost"
          :disabled="store.loading"
          @click="handleRefresh"
        >
          {{ store.loading ? `⟳ ${$t('sidebar.refreshing')}` : `↻ ${$t('sidebar.refresh')}` }}
        </button>
      </div>
    </header>

    <template v-if="current">
      <div class="stats-grid">
        <StatCard
          :label="t('dashboard.balance')"
          :value="`¥${formatNum(rawBalance)}`"
          :status="getBalanceStatus()"
        />
        <StatCard
          :label="t('dashboard.dailyUsage')"
          :value="formatNum(dailyUsage)"
          :unit="t('dashboard.yuan')"
          status="normal"
        />
        <StatCard
          :label="t('dashboard.monthlyUsage')"
          :value="formatNum(monthlyUsage)"
          :unit="t('dashboard.yuan')"
          :status="getUsageStatus()"
          :subtext="usageSubtext"
        />
        <StatCard
          :label="t('dashboard.estimatedCost')"
          :value="`¥${formatNum(estimatedCost)}`"
          :status="getCostStatus()"
          :subtext="costSubtext"
        />
        <StatCard
          :label="t('dashboard.pollInterval')"
          :value="String(pollInterval)"
          :unit="t('dashboard.seconds')"
          :subtext="t('dashboard.autoRefresh')"
        />
      </div>

      <UsageChart
        :history="current.history"
        :title="`${current.api.name} - ${t('dashboard.balanceTrend')}`"
      />

      <div v-if="store.alerts.length" class="alerts-section card">
        <h3>{{ $t('alert.recentAlerts') }}</h3>
        <div class="alert-list">
          <div
            v-for="(alert, i) in store.alerts.slice(0, 5)"
            :key="i"
            class="alert-item"
          >
            <span class="badge badge-danger">{{ alert.type === 'usage' ? t('alert.usage') : t('alert.cost') }}</span>
            <span>{{ alert.apiName }}：{{ $t(alert.type === 'usage' ? 'alert.usageDetail' : 'alert.costDetail', { current: formatNum(alert.current), limit: formatNum(alert.limit) }) }}</span>
          </div>
        </div>
      </div>
    </template>

    <div v-else class="empty-state card">
      <div class="empty-icon">◈</div>
      <h2>{{ $t('dashboard.noData') }}</h2>
      <p>{{ $t('dashboard.noDataDesc') }}</p>
      <button class="btn btn-primary" @click="router.push('/apis')">{{ $t('dashboard.startConfig') }}</button>
    </div>
  </div>
</template>

<style scoped>
.dashboard {
  max-width: 1200px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 24px;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.poll-error-inline {
  font-size: 12px;
  color: #f87171;
  background: rgba(248, 113, 113, 0.08);
  border: 1px solid rgba(248, 113, 113, 0.25);
  border-radius: 6px;
  padding: 6px 10px;
  max-width: 260px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.page-header h1 {
  font-size: 24px;
  font-weight: 700;
}

.subtitle {
  color: var(--text-secondary);
  font-size: 14px;
  margin-top: 4px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 16px;
  margin-bottom: 20px;
}

.alerts-section {
  margin-top: 20px;
}

.alerts-section h3 {
  font-size: 15px;
  margin-bottom: 12px;
}

.alert-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.alert-item {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;
  color: var(--text-secondary);
}

.empty-state {
  text-align: center;
  padding: 60px 40px;
}

.empty-icon {
  font-size: 48px;
  color: var(--accent);
  margin-bottom: 16px;
  opacity: 0.6;
}

.empty-state h2 {
  font-size: 20px;
  margin-bottom: 8px;
}

.empty-state p {
  color: var(--text-muted);
  margin-bottom: 20px;
}
</style>
