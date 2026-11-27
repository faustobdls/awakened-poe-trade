import fs from 'fs/promises'
import path from 'path'
import { app, net } from 'electron'
import type { Server } from 'http'
import { SNAPSHOT } from './snapshot'

// Addon module. Provides the campaign route to the renderer.
//
// The route files live in OUR repository (the routes/ folder, see routes/README.md).
// They are originally exile-leveling's (MIT) and are refreshed by routes/scripts/sync-upstream.mjs;
// the app never talks to exile-leveling itself.
//
// Source flag (env APT_CAMPAIGN_SOURCE = 'local' | 'remote'):
//   local  - read the routes/upstream folder from disk. Default when running from source.
//   remote - download from our repository. Default in a packaged app.
//            Order: fresh disk cache -> network -> stale disk cache -> bundled snapshot.
// The content is only ever treated as DATA (the renderer renders it as text, never as HTML or code).

// TODO: point this at our fork once it exists. Until then the download fails and the
// bundled snapshot is used.
const DEFAULT_REMOTE_BASE_URL = 'https://raw.githubusercontent.com/faustobdls/awakened-poe-trade/master/routes/upstream'
const REMOTE_BASE_URL = (process.env.APT_CAMPAIGN_URL ?? DEFAULT_REMOTE_BASE_URL).replace(/\/+$/, '')

type SourceMode = 'local' | 'remote'

function sourceMode (): SourceMode {
  const env = process.env.APT_CAMPAIGN_SOURCE
  if (env === 'local' || env === 'remote') return env
  return app.isPackaged ? 'remote' : 'local'
}

function localDir (): string {
  // dev layout: main/dist/main.js -> ../../routes/upstream
  return process.env.APT_CAMPAIGN_DIR ?? path.resolve(__dirname, '..', '..', 'routes', 'upstream')
}

const ACT_COUNT = 10
const CACHE_MAX_AGE_MS = 24 * 60 * 60 * 1000
const FETCH_TIMEOUT_MS = 8000
const MAX_FILE_CHARS = 400_000

export interface CampaignArea {
  id: string
  name: string
  act: number
  is_town_area: boolean
  parent_town_area_id: string | null
}

export interface CampaignPayload {
  source: 'local' | 'network' | 'cache' | 'bundled'
  fetchedAt: number | null
  routes: string[]
  areas: Record<string, CampaignArea>
}

/** `url` is the remote it came from: a cache from another remote is ignored. */
type StoredData = Pick<CampaignPayload, 'routes' | 'areas'> & { fetchedAt: number, url: string }

function isValidArea (a: unknown): a is CampaignArea {
  if (typeof a !== 'object' || a === null) return false
  const o = a as Record<string, unknown>
  return typeof o.id === 'string' && typeof o.name === 'string' &&
    typeof o.act === 'number' && typeof o.is_town_area === 'boolean' &&
    (o.parent_town_area_id === null || typeof o.parent_town_area_id === 'string')
}

/** Returns a clean copy (only the fields we use) or null if the shape is not what we expect. */
export function validateData (routes: unknown, areas: unknown): Pick<CampaignPayload, 'routes' | 'areas'> | null {
  if (!Array.isArray(routes) || routes.length !== ACT_COUNT) return null
  for (const r of routes) {
    if (typeof r !== 'string' || r.length < 100 || r.length > MAX_FILE_CHARS || !r.includes('#section')) return null
  }
  if (typeof areas !== 'object' || areas === null) return null
  const clean: Record<string, CampaignArea> = {}
  for (const value of Object.values(areas)) {
    if (!isValidArea(value)) return null
    clean[value.id] = {
      id: value.id,
      name: value.name,
      act: value.act,
      is_town_area: value.is_town_area,
      parent_town_area_id: value.parent_town_area_id
    }
  }
  if (Object.keys(clean).length < 100) return null
  return { routes: routes as string[], areas: clean }
}

async function fetchText (url: string): Promise<string> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS)
  try {
    const res = await net.fetch(url, { signal: ctrl.signal })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const text = await res.text()
    if (text.length > MAX_FILE_CHARS) throw new Error('response too large')
    return text
  } finally {
    clearTimeout(timer)
  }
}

/** Translation of the helper text: English phrase -> translated phrase, plus the widget's own labels. */
export interface HelperDictionary {
  ui: Record<string, string>
  terms: Record<string, string>
}

const LANG_RE = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})?$/
const MAX_DICT_ENTRIES = 2000

function stringMap (value: unknown): Record<string, string> | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null
  const entries = Object.entries(value)
  if (entries.length > MAX_DICT_ENTRIES) return null
  const clean: Record<string, string> = {}
  for (const [k, v] of entries) {
    if (typeof v !== 'string' || v.length > 500 || k.length > 500) return null
    clean[k] = v
  }
  return clean
}

export function validateDictionary (value: unknown): HelperDictionary | null {
  if (typeof value !== 'object' || value === null) return null
  const o = value as Record<string, unknown>
  const ui = stringMap(o.ui)
  const terms = stringMap(o.terms)
  return (ui && terms) ? { ui, terms } : null
}

function remoteDictionaryUrl (lang: string): string {
  return new URL(`../i18n/${lang}.json`, `${REMOTE_BASE_URL}/`).toString()
}

export class CampaignData {
  private readonly dictionaries = new Map<string, { at: number, value: HelperDictionary | null }>()
  private readonly cachePath = path.join(app.getPath('userData'), 'apt-data', 'campaign-cache.json')
  private pending: Promise<CampaignPayload> | null = null
  private result: CampaignPayload | null = null
  private resultAt = 0

  get (opts: { refresh?: boolean, bundledOnly?: boolean } = {}): Promise<CampaignPayload> {
    if (opts.bundledOnly) return Promise.resolve(this.bundled())
    // Local files are cheap and are being edited: always read them fresh.
    if (sourceMode() === 'local') return this.loadLocal()
    if (opts.refresh) this.result = null
    // A bundled result means the network failed: retry after a few minutes.
    const fresh = this.result != null &&
      (this.result.source !== 'bundled' || Date.now() - this.resultAt < 10 * 60 * 1000)
    if (fresh) return Promise.resolve(this.result!)
    this.pending ??= this.load(opts.refresh === true)
      .then((r) => { this.result = r; this.resultAt = Date.now(); return r })
      .finally(() => { this.pending = null })
    return this.pending
  }

  private bundled (): CampaignPayload {
    return { source: 'bundled', fetchedAt: null, routes: SNAPSHOT.routes, areas: SNAPSHOT.areas as Record<string, CampaignArea> }
  }

  private async loadLocal (): Promise<CampaignPayload> {
    try {
      const dir = localDir()
      const routes = await Promise.all(
        Array.from({ length: ACT_COUNT }, (_, i) => fs.readFile(path.join(dir, `act-${i + 1}.txt`), 'utf8'))
      )
      const areas = JSON.parse(await fs.readFile(path.join(dir, 'areas.json'), 'utf8'))
      const valid = validateData(routes, areas)
      if (valid) return { source: 'local', fetchedAt: null, ...valid }
    } catch {}
    return this.bundled()
  }

  /** Helper translation. Null when there is none: the renderer then shows English. */
  async getDictionary (lang: string): Promise<HelperDictionary | null> {
    if (!LANG_RE.test(lang)) return null
    const hit = this.dictionaries.get(lang)
    if (hit && Date.now() - hit.at < (hit.value ? CACHE_MAX_AGE_MS : 10 * 60 * 1000)) return hit.value
    let value: HelperDictionary | null = null
    try {
      const text = sourceMode() === 'local'
        ? await fs.readFile(path.join(localDir(), '..', 'i18n', `${lang}.json`), 'utf8')
        : await fetchText(remoteDictionaryUrl(lang))
      value = validateDictionary(JSON.parse(text))
    } catch {}
    // local files are being edited: do not keep them
    if (sourceMode() !== 'local') this.dictionaries.set(lang, { at: Date.now(), value })
    return value
  }

  private async readCache (): Promise<StoredData | null> {
    try {
      const parsed = JSON.parse(await fs.readFile(this.cachePath, 'utf8')) as Partial<StoredData>
      const valid = validateData(parsed.routes, parsed.areas)
      if (!valid || typeof parsed.fetchedAt !== 'number' || parsed.url !== REMOTE_BASE_URL) return null
      return { ...valid, fetchedAt: parsed.fetchedAt, url: REMOTE_BASE_URL }
    } catch {
      return null
    }
  }

  private async fetchRemote (): Promise<StoredData | null> {
    try {
      const [areasText, ...routes] = await Promise.all([
        fetchText(`${REMOTE_BASE_URL}/areas.json`),
        ...Array.from({ length: ACT_COUNT }, (_, i) => fetchText(`${REMOTE_BASE_URL}/act-${i + 1}.txt`))
      ])
      const valid = validateData(routes, JSON.parse(areasText))
      if (!valid) return null
      return { ...valid, fetchedAt: Date.now(), url: REMOTE_BASE_URL }
    } catch {
      return null
    }
  }

  private async load (forceNetwork: boolean): Promise<CampaignPayload> {
    const cached = await this.readCache()
    if (cached && !forceNetwork && Date.now() - cached.fetchedAt < CACHE_MAX_AGE_MS) {
      return { source: 'cache', routes: cached.routes, areas: cached.areas, fetchedAt: cached.fetchedAt }
    }

    const remote = await this.fetchRemote()
    if (remote) {
      try {
        await fs.mkdir(path.dirname(this.cachePath), { recursive: true })
        await fs.writeFile(this.cachePath, JSON.stringify(remote))
      } catch {}
      return { source: 'network', routes: remote.routes, areas: remote.areas, fetchedAt: remote.fetchedAt }
    }

    if (cached) return { source: 'cache', routes: cached.routes, areas: cached.areas, fetchedAt: cached.fetchedAt }
    return this.bundled()
  }
}

export function addCampaignRoutes (server: Server): CampaignData {
  const data = new CampaignData()
  // warm up in the background so the first request is fast
  // (net.fetch only works once the app is ready)
  void app.whenReady().then(() => data.get())

  server.addListener('request', async (req, res) => {
    if (req.method !== 'GET' || !req.url) return
    const url = new URL(req.url, 'http://localhost')
    if (url.pathname === '/campaign/i18n') {
      const dictionary = await data.getDictionary(url.searchParams.get('lang') ?? '')
      res.setHeader('content-type', 'application/json')
      res.end(JSON.stringify(dictionary ?? { ui: {}, terms: {} }))
      return
    }
    if (url.pathname !== '/campaign/route') return
    const payload = await data.get({
      refresh: url.searchParams.get('refresh') === '1',
      bundledOnly: url.searchParams.get('source') === 'bundled'
    })
    res.setHeader('content-type', 'application/json')
    res.end(JSON.stringify(payload))
  })

  return data
}
