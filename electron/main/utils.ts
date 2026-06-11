export function getValueByPath(obj: unknown, path: string): number {
  if (!path) return 0

  const keys = path.split('.').filter(Boolean)
  let current: unknown = obj

  for (const key of keys) {
    if (current === null || current === undefined || typeof current !== 'object') {
      return 0
    }
    current = (current as Record<string, unknown>)[key]
  }

  const num = Number(current)
  return Number.isFinite(num) ? num : 0
}

export function parseHeadersTemplate(template: string, apiKey: string): Record<string, string> {
  try {
    // Support both {{API_KEY}} and %API_KEY% placeholders
    const replaced = template
      .replace(/\{\{API_KEY\}\}/g, apiKey)
      .replace(/%API_KEY%/g, apiKey)
    const parsed = JSON.parse(replaced) as Record<string, unknown>
    const headers: Record<string, string> = {}

    for (const [key, value] of Object.entries(parsed)) {
      headers[key] = String(value)
    }

    return headers
  } catch {
    return { Authorization: `Bearer ${apiKey}` }
  }
}

export function formatNumber(value: number, decimals = 2): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(decimals)}M`
  if (value >= 1_000) return `${(value / 1_000).toFixed(decimals)}K`
  return value.toLocaleString(undefined, { maximumFractionDigits: decimals })
}
