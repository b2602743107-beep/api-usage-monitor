import { createI18n } from 'vue-i18n'
import zhCN from './zh-CN'
import enUS from './en-US'
import jaJP from './ja-JP'
import koKR from './ko-KR'
import frFR from './fr-FR'
import deDE from './de-DE'
import esES from './es-ES'
import ptBR from './pt-BR'

const messages = {
  'zh-CN': zhCN,
  'en-US': enUS,
  'ja-JP': jaJP,
  'ko-KR': koKR,
  'fr-FR': frFR,
  'de-DE': deDE,
  'es-ES': esES,
  'pt-BR': ptBR
}

// Detect saved language or fallback to browser/system default
function getLocale(): string {
  try {
    // In Electron sandboxed renderer, localStorage may not be available at init time
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem('app-locale')
      if (saved && messages[saved as keyof typeof messages]) return saved
    }
  } catch { /* ignore */ }
  // Fallback: check browser language
  const navLang = (typeof navigator !== 'undefined' ? navigator.language : '') || ''
  for (const code of Object.keys(messages)) {
    if (navLang.toLowerCase().startsWith(code.split('-')[0])) return code
  }
  return 'en-US' // Default
}

const i18n = createI18n({
  legacy: false,
  locale: getLocale(),
  fallbackLocale: 'en-US',
  messages
})

export function setLocale(code: string): void {
  i18n.global.locale.value = code
  try { if (typeof localStorage !== 'undefined') localStorage.setItem('app-locale', code) } catch { /* ignore */ }
  if (typeof document !== 'undefined') document.documentElement.lang = code
}

export function getCurrentLocale(): string {
  return i18n.global.locale.value
}

export default i18n
