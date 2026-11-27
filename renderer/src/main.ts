import { createApp, watch } from 'vue'
import App from './web/App.vue'
import * as I18n from './web/i18n'
import * as Data from './assets/data'
import { initConfig, AppConfig } from './web/Config'
import { Host } from './web/background/IPC'
import { effectiveUiLanguage } from './web/addon/addon-access'

;(async function () {
  await initConfig()
  const i18nPlugin = await I18n.init(effectiveUiLanguage())
  await Data.init(AppConfig().language)
  await Host.init()

  watch(() => AppConfig().language, async () => {
    await Data.loadForLang(AppConfig().language)
  })

  // The UI language can differ from the game language (addon setting).
  watch(effectiveUiLanguage, async (lang) => {
    await I18n.loadLang(lang)
  })

  createApp(App)
    .use(i18nPlugin)
    .mount('#app')
})()
