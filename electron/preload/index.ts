import { contextBridge, ipcRenderer } from 'electron'
import type { ApiInput, DashboardData, ThresholdAlert } from '../../src/types/api'

const electronAPI = {
  getApis: (): Promise<import('../../src/types/api').ApiRecord[]> =>
    ipcRenderer.invoke('api:getAll'),

  getApi: (id: number) => ipcRenderer.invoke('api:get', id),

  createApi: (input: ApiInput) => ipcRenderer.invoke('api:create', input),

  updateApi: (id: number, input: ApiInput) => ipcRenderer.invoke('api:update', id, input),

  deleteApi: (id: number): Promise<boolean> => ipcRenderer.invoke('api:delete', id),

  getDashboard: (apiId?: number): Promise<DashboardData[]> =>
    ipcRenderer.invoke('dashboard:get', apiId),

  getUsageHistory: (apiId: number, limit?: number) =>
    ipcRenderer.invoke('usage:history', apiId, limit),

  pollNow: (): Promise<void> => ipcRenderer.invoke('poll:now'),

  onUsageUpdated: (callback: (data: DashboardData[]) => void) => {
    const handler = (_: Electron.IpcRendererEvent, data: DashboardData[]) => callback(data)
    ipcRenderer.on('usage-updated', handler)
    return () => ipcRenderer.removeListener('usage-updated', handler)
  },

  onThresholdAlert: (callback: (alert: ThresholdAlert) => void) => {
    const handler = (_: Electron.IpcRendererEvent, alert: ThresholdAlert) => callback(alert)
    ipcRenderer.on('threshold-alert', handler)
    return () => ipcRenderer.removeListener('threshold-alert', handler)
  },

  onPlayAlertSound: (callback: () => void) => {
    const handler = () => callback()
    ipcRenderer.on('play-alert-sound', handler)
    return () => ipcRenderer.removeListener('play-alert-sound', handler)
  },

  onPollError: (callback: (info: { apiName: string; message: string }) => void) => {
    const handler = (_: Electron.IpcRendererEvent, info: { apiName: string; message: string }) => callback(info)
    ipcRenderer.on('poll-error', handler)
    return () => ipcRenderer.removeListener('poll-error', handler)
  },

  getPollInterval: (): Promise<number> => ipcRenderer.invoke('config:getPollInterval')
}

contextBridge.exposeInMainWorld('electronAPI', electronAPI)
