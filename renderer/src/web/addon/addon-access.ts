import { AppConfig } from '@/web/Config'
import type { AddonConfig } from './addon-config'

export function addonConfig (): AddonConfig {
  return AppConfig().addon
}

// Language the app UI is shown in.
export function effectiveUiLanguage (): string {
  const { uiLanguage } = addonConfig()
  return uiLanguage === 'game' ? AppConfig().language : uiLanguage
}
