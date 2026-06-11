import initSqlJs, { Database as SqlJsDatabase } from 'sql.js'
import { app } from 'electron'
import { join } from 'path'
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'fs'
import type { ApiInput, ApiRecord, UsageRecord } from '../../src/types/api'

let db: SqlJsDatabase | null = null
let dbPath = ''

function getWasmPath(file: string): string {
  const bundled = join(__dirname, file)
  if (existsSync(bundled)) return bundled
  return join(process.cwd(), 'node_modules', 'sql.js', 'dist', file)
}

function getDbPath(): string {
  return join(app.getPath('userData'), 'api-monitor.db')
}

function persistDb(): void {
  if (!db) return
  const data = db.export()
  writeFileSync(dbPath, Buffer.from(data))
}

function queryAll<T>(sql: string, params: unknown[] = []): T[] {
  if (!db) return []
  const stmt = db.prepare(sql)
  stmt.bind(params)
  const rows: T[] = []
  while (stmt.step()) {
    rows.push(stmt.getAsObject() as T)
  }
  stmt.free()
  return rows
}

export function queryOne<T>(sql: string, params: unknown[] = []): T | undefined {
  return queryAll<T>(sql, params)[0]
}

export function runSql(sql: string, params: (string | number)[] = []): number {
  if (!db) return 0
  db.run(sql, params)
  persistDb()
  const result = db.exec('SELECT last_insert_rowid() as id')
  return (result[0]?.values[0]?.[0] as number) ?? 0
}

export async function initDatabase(): Promise<SqlJsDatabase> {
  if (db) return db

  dbPath = getDbPath()
  const dir = app.getPath('userData')
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })

  const SQL = await initSqlJs({ locateFile: getWasmPath })

  if (existsSync(dbPath)) {
    const fileBuffer = readFileSync(dbPath)
    db = new SQL.Database(fileBuffer)
  } else {
    db = new SQL.Database()
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS apis (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      api_key TEXT NOT NULL,
      query_url TEXT NOT NULL,
      headers_json TEXT NOT NULL DEFAULT '{}',
      daily_path TEXT NOT NULL DEFAULT 'daily_usage',
      monthly_path TEXT NOT NULL DEFAULT 'monthly_usage',
      balance_path TEXT NOT NULL DEFAULT '',
      unit_price REAL NOT NULL DEFAULT 0,
      input_price_cache REAL NOT NULL DEFAULT 0,
      input_price_normal REAL NOT NULL DEFAULT 0,
      output_price REAL NOT NULL DEFAULT 0,
      usage_limit REAL NOT NULL DEFAULT 0,
      cost_limit REAL NOT NULL DEFAULT 0,
      platform TEXT NOT NULL DEFAULT '',
      currency TEXT NOT NULL DEFAULT 'CNY',
      baseline_balance REAL NOT NULL DEFAULT 0,
      day_start_balance REAL NOT NULL DEFAULT 0,
      month_start_balance REAL NOT NULL DEFAULT 0,
model TEXT NOT NULL DEFAULT '',
      enabled INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    )
  `)

  // Migration: add new columns if they don't exist
  const columns = db.exec("PRAGMA table_info(apis)")
  const colNames = columns[0]?.values.map((r) => r[1] as string) ?? []
  const migrations = [
    ['input_price_cache', 'REAL NOT NULL DEFAULT 0'],
    ['input_price_normal', 'REAL NOT NULL DEFAULT 0'],
    ['output_price', 'REAL NOT NULL DEFAULT 0'],
    ["platform", "TEXT NOT NULL DEFAULT ''"],
    ["model", "TEXT NOT NULL DEFAULT ''"],
    ["currency", "TEXT NOT NULL DEFAULT 'CNY'"],
    ["balance_path", "TEXT NOT NULL DEFAULT ''"]
  ]
  for (const [col, def] of migrations) {
    if (!colNames.includes(col)) {
      db.run(`ALTER TABLE apis ADD COLUMN ${col} ${def}`)
    }
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS usage_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      api_id INTEGER NOT NULL,
      daily_usage REAL NOT NULL DEFAULT 0,
      monthly_usage REAL NOT NULL DEFAULT 0,
      estimated_cost REAL NOT NULL DEFAULT 0,
      raw_balance REAL NOT NULL DEFAULT 0,
      total_usage REAL NOT NULL DEFAULT 0,
raw_response TEXT,
      recorded_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (api_id) REFERENCES apis(id) ON DELETE CASCADE
    )
  `)

  db.run(`CREATE INDEX IF NOT EXISTS idx_usage_api_time ON usage_records(api_id, recorded_at DESC)`)
  persistDb()

  return db
}


export function getBaselineBalance(apiId: number): number {
  const row = queryOne<{ baseline_balance: number }>(
    'SELECT baseline_balance FROM apis WHERE id = ?',
    [apiId]
  )
  return row?.baseline_balance ?? 0
}


export function getDayStartBalance(apiId: number): number {
  const row = queryOne<{ day_start_balance: number }>(
    'SELECT day_start_balance FROM apis WHERE id = ?', [apiId]
  )
  return row?.day_start_balance ?? 0
}

export function setDayStartBalance(apiId: number, value: number): void {
  runSql('UPDATE apis SET day_start_balance = ? WHERE id = ?', [value, apiId])
}

export function getMonthStartBalance(apiId: number): number {
  const row = queryOne<{ month_start_balance: number }>(
    'SELECT month_start_balance FROM apis WHERE id = ?', [apiId]
  )
  return row?.month_start_balance ?? 0
}

export function setMonthStartBalance(apiId: number, value: number): void {
  runSql('UPDATE apis SET month_start_balance = ? WHERE id = ?', [value, apiId])
}

export function setBaselineBalance(apiId: number, value: number): void {
  runSql('UPDATE apis SET baseline_balance = ? WHERE id = ?', [value, apiId])
}


// ---- Balance-style API usage resolution ----
// For APIs that return remaining balance (not usage), track baselines and compute deltas.
export interface BalanceResult {
  effectiveDaily: number
  effectiveMonthly: number
  effectiveTotal: number
  rawBalance: number
}

export function resolveBalanceUsage(
  apiId: number,
  rawDaily: number,
  rawMonthly: number,
  rawBalanceParam = 0
): BalanceResult {
  const currentBalance = rawBalanceParam > 0 ? rawBalanceParam : rawMonthly
  const now = new Date()

  // Get stored baselines
  const row = queryOne<{ baseline_balance: number; day_start_balance: number; month_start_balance: number }>(
    'SELECT baseline_balance, day_start_balance, month_start_balance FROM apis WHERE id = ?',
    [apiId]
  )
  let baseline = row?.baseline_balance ?? 0
  let dayStart = row?.day_start_balance ?? 0
  let monthStart = row?.month_start_balance ?? 0

  let effectiveDaily = 0
  let effectiveMonthly = 0
  let effectiveTotal = 0

  // First-ever poll: set all baselines
  if (baseline === 0) {
    runSql('UPDATE apis SET baseline_balance = ?, day_start_balance = ?, month_start_balance = ? WHERE id = ?',
      [currentBalance, currentBalance, currentBalance, apiId])
    return { effectiveDaily: 0, effectiveMonthly: 0, effectiveTotal: 0, rawBalance: currentBalance }
  }

  // Reset day baseline if new day
  const lastRecord = queryOne<{ recorded_at: string }>(
    'SELECT recorded_at FROM usage_records WHERE api_id = ? ORDER BY recorded_at DESC LIMIT 1',
    [apiId]
  )
  const lastDate = lastRecord ? new Date(lastRecord.recorded_at) : null
  const isNewDay = !lastDate || 
    lastDate.getFullYear() !== now.getFullYear() ||
    lastDate.getMonth() !== now.getMonth() ||
    lastDate.getDate() !== now.getDate()
  
  if (isNewDay) {
    dayStart = currentBalance
    runSql('UPDATE apis SET day_start_balance = ? WHERE id = ?', [currentBalance, apiId])
    effectiveDaily = 0
  } else if (dayStart > 0) {
    effectiveDaily = Math.max(0, dayStart - currentBalance)
  }

  // Reset month baseline if new month
  const isNewMonth = !lastDate || 
    lastDate.getFullYear() !== now.getFullYear() ||
    lastDate.getMonth() !== now.getMonth()
  
  if (isNewMonth) {
    monthStart = currentBalance
    runSql('UPDATE apis SET month_start_balance = ? WHERE id = ?', [currentBalance, apiId])
    effectiveMonthly = 0
  } else if (monthStart > 0) {
    effectiveMonthly = Math.max(0, monthStart - currentBalance)
  }

  // Total usage since monitoring started
  effectiveTotal = Math.max(0, baseline - currentBalance)

  // Update baseline if topped up (balance went up)
  if (currentBalance > baseline) {
    baseline = currentBalance
    dayStart = currentBalance
    monthStart = currentBalance
    runSql('UPDATE apis SET baseline_balance = ?, day_start_balance = ?, month_start_balance = ? WHERE id = ?',
      [baseline, dayStart, monthStart, apiId])
    effectiveTotal = 0
    effectiveMonthly = 0
    effectiveDaily = 0
  }

  return { effectiveDaily, effectiveMonthly, effectiveTotal, rawBalance: currentBalance }
}


export function insertUsageWithBalance(
  apiId: number,
  rawDaily: number,
  rawMonthly: number,
  estimatedCost: number,
  rawResponse: string,
  balance = 0
): UsageRecord {
  const bal = resolveBalanceUsage(apiId, rawDaily, rawMonthly, balance)
  return insertUsageRecord(apiId, bal.effectiveDaily, bal.effectiveMonthly, estimatedCost, rawResponse, bal.rawBalance, bal.effectiveTotal)
}

export function closeDatabase(): void {
  if (db) {
    persistDb()
    db.close()
    db = null
  }
}

export function getAllApis(): ApiRecord[] {
  return queryAll<ApiRecord>('SELECT * FROM apis ORDER BY id ASC')
}

export function getApiById(id: number): ApiRecord | undefined {
  return queryOne<ApiRecord>('SELECT * FROM apis WHERE id = ?', [id])
}

export function createApi(input: ApiInput): ApiRecord {
  const inputCache = input.inputPriceCache ?? 0
  const inputNormal = input.inputPriceNormal ?? 0
  const output = input.outputPrice ?? 0
  const unitPrice = ((inputCache + inputNormal) / 2) || (input.unitPrice ?? 0)

  const id = runSql(
    `INSERT INTO apis (name, api_key, query_url, headers_json, daily_path, monthly_path, balance_path, unit_price, input_price_cache, input_price_normal, output_price, usage_limit, cost_limit, platform, model, enabled, currency)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.name,
      input.apiKey,
      input.queryUrl,
      input.headersJson || '{}',
      input.dailyPath || 'daily_usage',
      input.monthlyPath || 'monthly_usage',
      input.balancePath || '',
      unitPrice,
      inputCache,
      inputNormal,
      output,
      input.usageLimit ?? 0,
      input.costLimit ?? 0,
      input.platform || '',
      input.model || '',
      input.enabled === false ? 0 : 1,
      input.currency || 'CNY'
    ]
  )
  return getApiById(id)!
}

export function updateApi(id: number, input: ApiInput): ApiRecord {
  const inputCache = input.inputPriceCache ?? 0
  const inputNormal = input.inputPriceNormal ?? 0
  const output = input.outputPrice ?? 0
  const unitPrice = ((inputCache + inputNormal) / 2) || (input.unitPrice ?? 0)

  runSql(
    `UPDATE apis SET
      name = ?, api_key = ?, query_url = ?, headers_json = ?,
      daily_path = ?, monthly_path = ?, balance_path = ?, unit_price = ?,
      input_price_cache = ?, input_price_normal = ?, output_price = ?,
      usage_limit = ?, cost_limit = ?, platform = ?, model = ?, currency = ?, enabled = ?,
      updated_at = datetime('now', 'localtime')
     WHERE id = ?`,
    [
      input.name,
      input.apiKey,
      input.queryUrl,
      input.headersJson || '{}',
      input.dailyPath || 'daily_usage',
      input.monthlyPath || 'monthly_usage',
      input.balancePath || '',
      unitPrice,
      inputCache,
      inputNormal,
      output,
      input.usageLimit ?? 0,
      input.costLimit ?? 0,
      input.platform || '',
      input.model || '',
      input.currency || 'CNY',
      input.enabled === false ? 0 : 1,
      id
    ]
  )
  return getApiById(id)!
}

export function deleteApi(id: number): boolean {
  runSql('DELETE FROM usage_records WHERE api_id = ?', [id])
  runSql('DELETE FROM apis WHERE id = ?', [id])
  return true
}

export function insertUsageRecord(
  apiId: number,
  dailyUsage: number,
  monthlyUsage: number,
  estimatedCost: number,
  rawResponse: string,
  rawBalance = 0,
  totalUsage = 0
): UsageRecord {
  const id = runSql(
    `INSERT INTO usage_records (api_id, daily_usage, monthly_usage, estimated_cost, raw_response, raw_balance, total_usage)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [apiId, dailyUsage, monthlyUsage, estimatedCost, rawResponse, rawBalance, totalUsage]
  )
  return queryOne<UsageRecord>('SELECT * FROM usage_records WHERE id = ?', [id])!
}

export function getLatestUsage(apiId: number): UsageRecord | null {
  return queryOne<UsageRecord>(
    'SELECT * FROM usage_records WHERE api_id = ? ORDER BY recorded_at DESC LIMIT 1',
    [apiId]
  ) ?? null
}

export function getUsageHistory(apiId: number, limit = 120): UsageRecord[] {
  return queryAll<UsageRecord>(
    'SELECT * FROM usage_records WHERE api_id = ? ORDER BY recorded_at DESC LIMIT ?',
    [apiId, limit]
  )
}

export function pruneOldRecords(apiId: number, keepCount = 5000): void {
  runSql(
    `DELETE FROM usage_records
     WHERE api_id = ? AND id NOT IN (
       SELECT id FROM usage_records WHERE api_id = ? ORDER BY recorded_at DESC LIMIT ?
     )`,
    [apiId, apiId, keepCount]
  )
}
