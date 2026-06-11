import { ipcMain } from 'electron'
import {
  createApi,
  deleteApi,
  getAllApis,
  getApiById,
  getUsageHistory,
  updateApi
} from './database'
import { buildDashboardData, pollAllApis, POLL_INTERVAL_MS } from './poller'
import type { ApiInput } from '../../src/types/api'

export function registerIpcHandlers(): void {
  ipcMain.handle('api:getAll', () => getAllApis())

  ipcMain.handle('api:get', (_e, id: number) => getApiById(id) ?? null)

  ipcMain.handle('api:create', (_e, input: ApiInput) => createApi(input))

  ipcMain.handle('api:update', (_e, id: number, input: ApiInput) => updateApi(id, input))

  ipcMain.handle('api:delete', (_e, id: number) => deleteApi(id))

  ipcMain.handle('dashboard:get', (_e, apiId?: number) => {
    const data = buildDashboardData()
    if (apiId) return data.filter((d) => d.api.id === apiId)
    return data
  })

  ipcMain.handle('usage:history', (_e, apiId: number, limit?: number) =>
    getUsageHistory(apiId, limit ?? 120)
  )

  ipcMain.handle('poll:now', async () => {
    await pollAllApis()
  })

  ipcMain.handle('config:getPollInterval', () => Math.floor(POLL_INTERVAL_MS / 1000))
}
