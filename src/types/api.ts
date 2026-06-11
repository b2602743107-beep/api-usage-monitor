export interface ApiRecord {
  id: number
  name: string
  api_key: string
  query_url: string
  headers_json: string
  daily_path: string
  monthly_path: string
  unit_price: number
  input_price_cache: number
  input_price_normal: number
  output_price: number
  usage_limit: number
  cost_limit: number
  platform: string
  baseline_balance: number
  currency: string
  model: string
  enabled: number
  created_at: string
  updated_at: string
}

export interface UsageRecord {
  id: number
  api_id: number
  daily_usage: number
  monthly_usage: number
  estimated_cost: number
  raw_balance: number
  total_usage: number
  raw_response: string
  recorded_at: string
}

export interface ApiInput {
  name: string
  apiKey: string
  queryUrl: string
  headersJson: string
  dailyPath?: string
  monthlyPath?: string
  unitPrice?: number
  inputPriceCache?: number
  inputPriceNormal?: number
  outputPrice?: number
  usageLimit?: number
  costLimit?: number
  platform?: string
  currency?: string
  model?: string
  enabled?: boolean
}

export interface PlatformPreset {
  id: string
  name: string
  queryUrl: string
  headersJson: string
  dailyPath: string
  monthlyPath: string
  models: ModelPreset[]
}

export interface ModelPreset {
  id: string
  name: string
  inputCachePrice: number
  inputNormalPrice: number
  outputPrice: number
}

export interface DashboardData {
  api: ApiRecord
  latest: UsageRecord | null
  history: UsageRecord[]
}

export interface ThresholdAlert {
  apiId: number
  apiName: string
  type: 'usage' | 'cost'
  current: number
  limit: number
}

export interface ElectronAPI {
  getApis: () => Promise<ApiRecord[]>
  getApi: (id: number) => Promise<ApiRecord | null>
  createApi: (input: ApiInput) => Promise<ApiRecord>
  updateApi: (id: number, input: ApiInput) => Promise<ApiRecord>
  deleteApi: (id: number) => Promise<boolean>
  getDashboard: (apiId?: number) => Promise<DashboardData[]>
  getUsageHistory: (apiId: number, limit?: number) => Promise<UsageRecord[]>
  pollNow: () => Promise<void>
  onUsageUpdated: (callback: (data: DashboardData[]) => void) => () => void
  onThresholdAlert: (callback: (alert: ThresholdAlert) => void) => () => void
  onPlayAlertSound: (callback: () => void) => () => void
  onPollError: (callback: (info: { apiName: string; message: string }) => void) => () => void

  getPollInterval: () => Promise<number>
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}

export {}
