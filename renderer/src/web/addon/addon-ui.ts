import { AppConfig } from '@/web/Config'
import { addonConfig } from '@/web/addon-core/src/access'

// Language the app UI is shown in (independent from the game language).
export function effectiveUiLanguage (): string {
  const { uiLanguage } = addonConfig()
  return uiLanguage === 'game' ? AppConfig().language : uiLanguage
}
