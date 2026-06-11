import { Notification, BrowserWindow, app } from 'electron'
import { join } from 'path'
import { existsSync } from 'fs'
import {
  getAllApis,
  getLatestUsage,
  getUsageHistory,
  insertUsageRecord,
  insertUsageWithBalance,
  pruneOldRecords
} from './database'
import { getValueByPath, parseHeadersTemplate } from './utils'
import type { ApiRecord, DashboardData, ThresholdAlert } from '../../src/types/api'

export const POLL_INTERVAL_MS = 30_000
const alertCooldown = new Map<string, number>()
const COOLDOWN_MS = 5 * 60 * 1000

let pollTimer: NodeJS.Timeout | null = null
let mainWindow: BrowserWindow | null = null

type AlertCallback = (alert: ThresholdAlert) => void
type UpdateCallback = (data: DashboardData[]) => void

let onAlert: AlertCallback | null = null
let onUpdate: UpdateCallback | null = null
type ErrorCallback = (apiName: string, message: string) => void
let onPollError: ErrorCallback | null = null

export function setPollErrorCallback(cb: ErrorCallback): void {
  onPollError = cb
}

export function setMainWindow(win: BrowserWindow): void {
  mainWindow = win
}

export function setPollCallbacks(alertCb: AlertCallback, updateCb: UpdateCallback): void {
  onAlert = alertCb
  onUpdate = updateCb
}

async function fetchApiUsage(api: ApiRecord): Promise<{
  daily: number
  monthly: number
  balance: number
  cost: number
  raw: string
}> {
  const headers = parseHeadersTemplate(api.headers_json, api.api_key)

  const response = await fetch(api.query_url, {
    method: 'GET',
    headers
  })

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`)
  }

  const text = await response.text()
  let data: unknown

  try {
    data = JSON.parse(text)
  } catch {
    throw new Error(`Invalid JSON response from ${api.name}`)
  }

  // Extract balance value (DeepSeek returns balance, not usage)
  const balance = getValueByPath(data, api.monthly_path)
  const daily = balance // same field for balance-style APIs

  // Use new pricing if available, fallback to legacy unit_price
  const hasNewPricing = api.input_price_cache > 0 || api.input_price_normal > 0 || api.output_price > 0
  let cost: number
  if (hasNewPricing) {
    cost = daily * (api.input_price_normal / 1_000_000)
  } else {
    cost = daily * api.unit_price
  }

  return { daily, monthly: balance, balance, cost, raw: text }
}

function shouldNotify(apiId: number, type: string): boolean {
  const key = `${apiId}-${type}`
  const last = alertCooldown.get(key) ?? 0
  if (Date.now() - last < COOLDOWN_MS) return false
  alertCooldown.set(key, Date.now())
  return true
}

function checkThresholds(api: ApiRecord, monthly: number, cost: number): ThresholdAlert[] {
  const alerts: ThresholdAlert[] = []

  if (api.usage_limit > 0 && monthly >= api.usage_limit) {
    alerts.push({
      apiId: api.id,
      apiName: api.name,
      type: 'usage',
      current: monthly,
      limit: api.usage_limit
    })
  }

  if (api.cost_limit > 0 && cost >= api.cost_limit) {
    alerts.push({
      apiId: api.id,
      apiName: api.name,
      type: 'cost',
      current: cost,
      limit: api.cost_limit
    })
  }

  return alerts
}

function showDesktopNotification(alert: ThresholdAlert): void {
  if (!Notification.isSupported()) return

  const title =
    alert.type === 'usage'
      ? `${alert.apiName} 用量超限`
      : `${alert.apiName} 费用超限`

  const body =
    alert.type === 'usage'
      ? `当前本月用量 ${alert.current.toLocaleString()}，已超过上限 ${alert.limit.toLocaleString()}`
      : `当前费用 ¥${alert.current.toFixed(2)}，已超过上限 ¥${alert.limit.toFixed(2)}`

  const notification = new Notification({
    title,
    body,
    silent: false
  })

  notification.show()

  notification.on('click', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.show()
      mainWindow.focus()
    }
  })
}

function playAlertSound(): void {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('play-alert-sound')
  }
}

export function buildDashboardData(): DashboardData[] {
  return getAllApis().map((api) => ({
    api,
    latest: getLatestUsage(api.id),
    history: getUsageHistory(api.id, 120).reverse()
  }))
}

export async function pollAllApis(): Promise<DashboardData[]> {
  const apis = getAllApis().filter((a) => a.enabled === 1)

  for (const api of apis) {
    try {
      const { daily, monthly, balance, cost, raw } = await fetchApiUsage(api)
      insertUsageWithBalance(api.id, daily, monthly, cost, raw, balance)
      pruneOldRecords(api.id)

      const alerts = checkThresholds(api, monthly, cost)
      for (const alert of alerts) {
        if (shouldNotify(api.id, alert.type)) {
          showDesktopNotification(alert)
          playAlertSound()
          onAlert?.(alert)
        }
      }
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err)
      try { console.error(`Poll failed for API ${api.name}:`, errMsg) } catch { /* ignore EPIPE */ }
      onPollError?.(api.name, errMsg)
      const latest = getLatestUsage(api.id)
      if (!latest) {
        insertUsageRecord(api.id, 0, 0, 0, JSON.stringify({ error: errMsg }), 0, 0)
      }
    }
  }

  const dashboard = buildDashboardData()
  onUpdate?.(dashboard)
  return dashboard
}

export function startPolling(): void {
  stopPolling()
  const safePoll = () => pollAllApis().catch((e) => { try { console.error(String(e)) } catch { /* ignore */ } })
  safePoll()
  pollTimer = setInterval(safePoll, POLL_INTERVAL_MS)
}

export function stopPolling(): void {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
}

export function getAlertSoundPath(): string | null {
  // In packaged app, resources are in process.resourcesPath
  // In dev, resources are in project root or node_modules
  const candidates = [
    join(process.resourcesPath || '', 'alert.wav'),
    join(__dirname, '../../resources/alert.wav'),
    join(__dirname, '../../../resources/alert.wav'),
    join(process.cwd(), 'resources/alert.wav'),
    join(app.getAppPath(), '../resources/alert.wav')
  ]

  for (const p of candidates) {
    if (existsSync(p)) return p
  }
  return null
}
