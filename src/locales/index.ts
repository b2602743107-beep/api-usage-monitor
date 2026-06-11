// 8 major languages
export const languages = [
  { code: 'zh-CN', name: '简体中文', nativeName: '简体中文' },
  { code: 'en-US', name: 'English', nativeName: 'English' },
  { code: 'ja-JP', name: '日本語', nativeName: '日本語' },
  { code: 'ko-KR', name: '한국어', nativeName: '한국어' },
  { code: 'fr-FR', name: 'Français', nativeName: 'Français' },
  { code: 'de-DE', name: 'Deutsch', nativeName: 'Deutsch' },
  { code: 'es-ES', name: 'Español', nativeName: 'Español' },
  { code: 'pt-BR', name: 'Português (BR)', nativeName: 'Português (BR)' }
] as const

export type LangCode = (typeof languages)[number]['code']
