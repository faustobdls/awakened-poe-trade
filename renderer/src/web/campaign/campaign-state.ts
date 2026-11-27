import { computed, ref, shallowRef, watch } from 'vue'
import { findVisit, isHealthy, parseRoute, routeVersion, type AreaInfo, type Route } from './route-parser'
import { currentAreaId } from './zone-tracker'

// Addon module: state of the campaign guide (route, position in it, manual progress).

interface CampaignPayload {
  source: 'local' | 'network' | 'cache' | 'bundled'
  fetchedAt: number | null
  routes: string[]
  areas: Record<string, AreaInfo>
}

interface ModeProgress {
  cursor: number
  /** global step indexes ticked by hand */
  ticks: number[]
}

interface Stored {
  version: string
  leagueStart: boolean
  modes: { ls: ModeProgress, normal: ModeProgress }
}

const STORAGE_KEY = 'campaign-guide-v2'

function load (): Stored | null {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
  } catch {
    return null
  }
}

function save (value: Stored) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
  } catch {}
}

const emptyMode = (): ModeProgress => ({ cursor: 0, ticks: [] })

export const route = shallowRef<Route | null>(null)
export const dataSource = ref<'local' | 'network' | 'cache' | 'bundled' | null>(null)
export const loadError = ref<string | null>(null)
export const leagueStart = ref(load()?.leagueStart ?? true)

const modes = ref<Stored['modes']>({ ls: emptyMode(), normal: emptyMode() })
let version = ''
let payload: CampaignPayload | null = null

const mode = computed(() => leagueStart.value ? modes.value.ls : modes.value.normal)

export const cursor = computed(() => mode.value.cursor)
export const currentVisit = computed(() => route.value?.visits[cursor.value] ?? null)
export const nextVisit = computed(() => route.value?.visits[cursor.value + 1] ?? null)
export const ticks = computed(() => new Set(mode.value.ticks))

function persist () {
  save({ version, leagueStart: leagueStart.value, modes: modes.value })
}

function build () {
  if (!payload) return
  const defines = new Set<string>(leagueStart.value ? ['LEAGUE_START'] : [])
  route.value = parseRoute(payload.routes, payload.areas, { defines })
  const max = route.value.visits.length - 1
  if (mode.value.cursor > max) mode.value.cursor = Math.max(0, max)
}

async function fetchPayload (query: string): Promise<CampaignPayload> {
  const res = await fetch(`/campaign/route${query}`)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return await res.json() as CampaignPayload
}

export async function initCampaign () {
  try {
    let data = await fetchPayload('')
    let parsed = parseRoute(data.routes, data.areas, { defines: new Set(['LEAGUE_START']) })
    if (!isHealthy(parsed)) {
      // The upstream format probably changed: use the bundled snapshot instead.
      data = await fetchPayload('?source=bundled')
      parsed = parseRoute(data.routes, data.areas, { defines: new Set(['LEAGUE_START']) })
      if (!isHealthy(parsed)) throw new Error('route data is not usable')
    }
    payload = data
    dataSource.value = data.source
    version = routeVersion(data.routes)

    const stored = load()
    if (stored && stored.version === version) {
      modes.value = stored.modes
    } // else: route changed upstream, positions would not match any more -> start over

    build()
    loadError.value = null
    applyArea(currentAreaId.value)
  } catch (e) {
    loadError.value = (e as Error).message
  }
}

function applyArea (areaId: string | null) {
  if (!route.value || !areaId) return
  const target = findVisit(route.value, mode.value.cursor, areaId)
  if (target !== null && target !== mode.value.cursor) {
    mode.value.cursor = target
    persist()
  }
}

watch(currentAreaId, applyArea)

watch(leagueStart, () => {
  build()
  persist()
  applyArea(currentAreaId.value)
})

export function moveCursor (delta: number) {
  if (!route.value) return
  const next = Math.min(Math.max(0, mode.value.cursor + delta), route.value.visits.length - 1)
  mode.value.cursor = next
  persist()
}

export function toggleTick (stepIndex: number) {
  const set = new Set(mode.value.ticks)
  if (!set.delete(stepIndex)) set.add(stepIndex)
  mode.value.ticks = [...set]
  persist()
}

export function resetProgress () {
  modes.value = { ls: emptyMode(), normal: emptyMode() }
  persist()
  applyArea(currentAreaId.value)
}
