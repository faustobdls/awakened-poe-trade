import { AppConfig } from "@/web/Config";
import type { AddonConfig } from "./addon-config";

export function addonConfig(): AddonConfig {
  return AppConfig().addon;
}

// Language of the addon texts. Exiled Exchange 2 has its own translation
// system (Crowdin), so the addon keeps a small dictionary of its own
// (addon-strings.ts) and never touches the upstream i18n files.
export function effectiveUiLanguage(): "en" | "pt-BR" {
  const { uiLanguage } = addonConfig();
  if (uiLanguage === "game")
    return AppConfig().language === "pt" ? "pt-BR" : "en";
  return uiLanguage;
}
