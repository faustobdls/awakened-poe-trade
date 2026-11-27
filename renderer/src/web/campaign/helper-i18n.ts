import { ref, watch } from 'vue'
import { addonConfig } from '@/web/addon-core/src/access'

// Translation layer of the campaign helper.
//
// The route stays in English (source of truth). Only the INSTRUCTIONS are
// translated: connecting phrases ("Hand in", "Find and kill", the hints...) and
// the widget's own labels. Names (zones, bosses, quests, items) are left as they
// are, because they have to match what the game client shows.
//
// The dictionary comes from our repository (routes/i18n/<lang>.json, served by
// the main process). Anything missing falls back to English.

interface Dictionary {
  ui: Record<string, string>
  terms: Record<string, string>
}

const EMPTY: Dictionary = { ui: {}, terms: {} }
const dictionary = ref<Dictionary>(EMPTY)
let loadedFor = 'en'
let loadToken = 0

export async function loadHelperLanguage (lang: string): Promise<void> {
  if (lang === loadedFor) return
  const token = ++loadToken
  if (lang === 'en') {
    dictionary.value = EMPTY
    loadedFor = lang
    return
  }
  try {
    const res = await fetch(`/campaign/i18n?lang=${encodeURIComponent(lang)}`)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = await res.json() as Dictionary
    if (token !== loadToken) return // a newer request replaced this one
    dictionary.value = { ui: data.ui ?? {}, terms: data.terms ?? {} }
  } catch {
    if (token !== loadToken) return
    dictionary.value = EMPTY
  }
  loadedFor = lang
}

/** Starts following the helper language setting. Safe to call many times. */
let started = false
export function startHelperLanguage () {
  if (started) return
  started = true
  watch(() => addonConfig().campaign.language, (lang) => { loadHelperLanguage(lang) }, { immediate: true })
}

/** Widget label: translated, or the English text given. */
export function ui (key: string, english: string): string {
  return dictionary.value.ui[key] ?? english
}

/** Route text piece: translated (keeping the spaces around it), or as is. */
export function term (text: string): string {
  const terms = dictionary.value.terms
  const trimmed = text.trim()
  if (!trimmed) return text
  const translated = terms[trimmed]
  if (translated === undefined) return text
  const lead = text.slice(0, text.length - text.trimStart().length)
  const trail = text.slice(text.trimEnd().length)
  return lead + translated + trail
}
