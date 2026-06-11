import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { ApiRecord, DashboardData, ThresholdAlert } from '@/types/api'

export const useMonitorStore = defineStore('monitor', () => {
  const apis = ref<ApiRecord[]>([])
  const dashboard = ref<DashboardData[]>([])
  const selectedApiId = ref<number | null>(null)
  const loading = ref(false)
  const lastUpdated = ref<string>('')
  const lastError = ref<string>('')
  const alerts = ref<ThresholdAlert[]>([])

  const selectedDashboard = computed(() => {
    if (!selectedApiId.value) return dashboard.value[0] ?? null
    return dashboard.value.find((d) => d.api.id === selectedApiId.value) ?? null
  })

  async function fetchApis(): Promise<void> {
    apis.value = await window.electronAPI.getApis()
    if (!selectedApiId.value && apis.value.length > 0) {
      selectedApiId.value = apis.value[0].id
    }
  }

  async function fetchDashboard(): Promise<void> {
    loading.value = true
    try {
      dashboard.value = await window.electronAPI.getDashboard()
      lastUpdated.value = new Date().toLocaleTimeString()
    } finally {
      loading.value = false
    }
  }

  async function refresh(): Promise<void> {
    await fetchApis()
    await fetchDashboard()
  }

  async function pollNow(): Promise<void> {
    loading.value = true
    lastError.value = ''
    try {
      await window.electronAPI.pollNow()
      await fetchDashboard()
    } catch (err) {
      lastError.value = String(err)
    } finally {
      loading.value = false
    }
  }

  function selectApi(id: number): void {
    selectedApiId.value = id
  }

  function handleUsageUpdate(data: DashboardData[]): void {
    dashboard.value = data
    lastUpdated.value = new Date().toLocaleTimeString()
  }

  function handleThresholdAlert(alert: ThresholdAlert): void {
    alerts.value.unshift(alert)
    if (alerts.value.length > 20) alerts.value.pop()
  }

  function initListeners(): () => void {
    const unsubUpdate = window.electronAPI.onUsageUpdated(handleUsageUpdate)
    const unsubAlert = window.electronAPI.onThresholdAlert(handleThresholdAlert)
    const unsubError = window.electronAPI.onPollError((info) => {
      lastError.value = `${info.apiName}: ${info.message}`
    })
    return () => {
      unsubUpdate()
      unsubAlert()
      unsubError()
    }
  }

  return {
    apis,
    dashboard,
    selectedApiId,
    selectedDashboard,
    loading,
    lastUpdated,
    lastError,
    alerts,
    fetchApis,
    fetchDashboard,
    refresh,
    pollNow,
    selectApi,
    initListeners
  }
})
