export function setupAlertSound(): void {
  if (!window.electronAPI?.onPlayAlertSound) return

  window.electronAPI.onPlayAlertSound(() => {
    playAlertBeep()
  })
}

export function playAlertBeep(): void {
  try {
    const ctx = new AudioContext()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.type = 'sine'
    osc.frequency.setValueAtTime(880, ctx.currentTime)
    osc.frequency.setValueAtTime(660, ctx.currentTime + 0.12)
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.24)
    gain.gain.setValueAtTime(0.35, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.7)
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.7)
  } catch {
    // Audio may be blocked until user interaction
  }
}
