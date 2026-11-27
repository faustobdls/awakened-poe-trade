// Addon module: parser for the exile-leveling route format.
// https://github.com/HeartofPhos/exile-leveling (MIT) - see main/src/campaign/exile-leveling-LICENSE.txt
//
// The route is one long list of steps. We simulate where the player is after every
// step (like exile-leveling does) so that each step knows in WHICH AREA it is done.
// Output is plain data (strings/numbers) - it is rendered as text, never as HTML.

export interface AreaInfo {
  id: string
  name: string
  act: number
  is_town_area: boolean
  parent_town_area_id: string | null
}

export type SegmentKind = 'text' | 'area' | 'arena' | 'kill' | 'quest' | 'item' | 'keyword' | 'dir'

export interface Segment {
  kind: SegmentKind
  text: string
  /** only for kind === 'dir': degrees clockwise, 0 = up */
  angle?: number
}

export interface Step {
  section: string
  /** area where the player is when doing this step (before any transition in it) */
  areaBefore: string
  areaAfter: string
  parts: Segment[]
  subs: Segment[][]
}

/** Consecutive steps done in the same area. */
export interface Visit {
  area: string
  steps: number[]
}

export interface Route {
  steps: Step[]
  visits: Visit[]
  /** step index -> visit index */
  stepVisit: number[]
  areas: Record<string, AreaInfo>
  warnings: string[]
  errorCount: number
  lineCount: number
}

export interface ParseOptions {
  /** preprocessor definitions, e.g. 'LEAGUE_START' */
  defines: ReadonlySet<string>
}

interface State {
  currentAreaId: string
  lastTownAreaId: string
  portalAreaId: string | null
}

const INITIAL_AREA = '1_1_1'
const INITIAL_TOWN = '1_1_town'

export function parseRoute (routes: string[], areas: Record<string, AreaInfo>, opts: ParseOptions): Route {
  const result: Route = {
    steps: [], visits: [], stepVisit: [], areas, warnings: [], errorCount: 0, lineCount: 0
  }
  const state: State = { currentAreaId: INITIAL_AREA, lastTownAreaId: INITIAL_TOWN, portalAreaId: null }
  let section = 'Default'

  const warn = (msg: string) => { if (result.warnings.length < 50) result.warnings.push(msg) }
  const error = (msg: string) => { result.errorCount++; warn(msg) }

  const transition = (id: string) => {
    const area = areas[id]
    if (!area) { error(`unknown area ${id}`); return }
    if (area.is_town_area) state.lastTownAreaId = id
    state.currentAreaId = id
  }

  for (const source of routes) {
    const conditionals: boolean[] = []
    const lines = source.split(/\r\n|\r|\n/g)

    for (const rawLine of lines) {
      if (!rawLine.trim()) continue
      result.lineCount++

      const sectionMatch = /^ *#section *(.*)/.exec(rawLine)
      if (sectionMatch) { section = sectionMatch[1] || 'Default'; continue }

      const ifdef = /^ *#ifdef *(.*)/.exec(rawLine)
      if (ifdef) { conditionals.push(opts.defines.has(ifdef[1].trim())); continue }
      const ifndef = /^ *#ifndef *(.*)/.exec(rawLine)
      if (ifndef) { conditionals.push(!opts.defines.has(ifndef[1].trim())); continue }
      if (/^ *#endif/.test(rawLine)) {
        if (conditionals.pop() === undefined) warn('unexpected #endif')
        continue
      }
      if (!conditionals.every(Boolean)) continue

      const sub = /^ *#sub *(.*)/.exec(rawLine)
      const text = (sub ? sub[1] : rawLine).trim()
      const areaBefore = state.currentAreaId
      const parts = parseFragments(text, state, areas, transition, error)
      if (!parts.length) continue

      if (sub) {
        const prev = result.steps[result.steps.length - 1]
        if (!prev) { warn('substep without step'); continue }
        prev.subs.push(parts)
      } else {
        result.steps.push({ section, areaBefore, areaAfter: state.currentAreaId, parts, subs: [] })
      }
    }
    if (conditionals.length) warn('missing #endif')
  }

  // group into visits
  for (let i = 0; i < result.steps.length; i++) {
    const area = result.steps[i].areaBefore
    const last = result.visits[result.visits.length - 1]
    if (last && last.area === area) {
      last.steps.push(i)
    } else {
      result.visits.push({ area, steps: [i] })
    }
    result.stepVisit.push(result.visits.length - 1)
  }

  return result
}

function areaName (areas: Record<string, AreaInfo>, id: string) {
  return areas[id]?.name ?? id
}

function parseFragments (
  text: string,
  state: State,
  areas: Record<string, AreaInfo>,
  transition: (id: string) => void,
  error: (msg: string) => void
): Segment[] {
  const parts: Segment[] = []
  let comment: string | null = null
  let questIndex = -1
  let i = 0

  while (i < text.length) {
    const ch = text[i]
    if (ch === '#') {
      comment = text.slice(i + 1).trim()
      break
    }
    if (ch === '{') {
      const end = text.indexOf('}', i)
      if (end === -1) { error(`unclosed fragment in "${text}"`); break }
      const raw = text.slice(i + 1, end).split('|')
      const seg = evaluate(raw, state, areas, transition, error)
      for (const s of seg) parts.push(s)
      if (raw[0] === 'quest') questIndex = parts.length - 1
      i = end + 1
      continue
    }
    const next = text.slice(i).search(/[{#]/)
    const chunk = next === -1 ? text.slice(i) : text.slice(i, i + next)
    parts.push({ kind: 'text', text: chunk })
    i += chunk.length
  }

  // `Hand in {quest|a1q1} #Enemy at the Gate`: the comment is the quest's name
  if (questIndex >= 0 && comment) parts[questIndex].text = comment

  // drop leading/trailing whitespace-only text noise
  while (parts.length && parts[0].kind === 'text' && !parts[0].text.trim()) parts.shift()
  while (parts.length && parts[parts.length - 1].kind === 'text' && !parts[parts.length - 1].text.trim()) parts.pop()
  return parts
}

function evaluate (
  raw: string[],
  state: State,
  areas: Record<string, AreaInfo>,
  transition: (id: string) => void,
  error: (msg: string) => void
): Segment[] {
  const [name, ...args] = raw
  const kw = (text: string): Segment => ({ kind: 'keyword', text })

  switch (name) {
    case 'kill':
      return [{ kind: 'kill', text: args[0] ?? '?' }]
    case 'arena':
      return [{ kind: 'arena', text: args[0] ?? '?' }]
    case 'area':
      return [{ kind: 'area', text: areaName(areas, args[0]) }]
    case 'enter':
      transition(args[0])
      return [{ kind: 'area', text: areaName(areas, args[0]) }]
    case 'logout': {
      const town = state.lastTownAreaId
      transition(town)
      state.portalAreaId = null
      return [kw('Logout')]
    }
    case 'waypoint':
      if (args.length === 0) return [kw('waypoint')]
      transition(args[0])
      return [kw('Waypoint to '), { kind: 'area', text: areaName(areas, args[0]) }]
    case 'waypoint_get':
      return [kw('the waypoint')]
    case 'portal':
      if (args[0] === 'set') {
        state.portalAreaId = state.currentAreaId
        return [kw('Set portal')]
      }
      if (args[0] === 'use') {
        const current = areas[state.currentAreaId]
        const portal = state.portalAreaId ? areas[state.portalAreaId] : null
        if (current && !current.is_town_area && state.portalAreaId !== current.id) {
          state.portalAreaId = current.id
        }
        const target = state.portalAreaId ? areas[state.portalAreaId] : null
        if (current && target) {
          if (current.id === target.id) {
            if (current.parent_town_area_id) transition(current.parent_town_area_id)
          } else if (current.id === target.parent_town_area_id) {
            transition(target.id)
            state.portalAreaId = null
          }
        } else if (!portal) {
          error('portal used before it was set')
        }
        return [kw('Use portal')]
      }
      error(`bad portal fragment: ${args.join('|')}`)
      return []
    case 'quest':
      return [{ kind: 'quest', text: 'quest' }]
    case 'quest_text':
    case 'generic':
    case 'reward_quest':
      return [{ kind: 'item', text: args[0] ?? '?' }]
    case 'reward_vendor':
      return [{ kind: 'item', text: args[1] ? `${args[0]} (${args[1]})` : (args[0] ?? '?') }]
    case 'trial':
      return [kw('the Ascendancy trial')]
    case 'ascend':
      return [kw("Lord's Labyrinth")]
    case 'crafting':
      return [kw('crafting recipe')]
    case 'copy':
      return [{ kind: 'text', text: args[0] ?? '' }]
    case 'dir': {
      const angle = Number.parseFloat(args[0])
      if (Number.isNaN(angle)) { error('dir is not a number'); return [] }
      return [{ kind: 'dir', text: '', angle }]
    }
    default:
      error(`unknown fragment {${name}}`)
      return []
  }
}

/**
 * Which visit should be shown when the player enters `areaId`?
 * Returns null when the cursor should stay where it is.
 */
export function findVisit (route: Route, cursor: number, areaId: string): number | null {
  const { visits, areas } = route
  if (!visits.length) return null
  if (visits[cursor]?.area === areaId) return cursor

  // The route moves in small steps: first look a few visits ahead.
  const lookahead = Math.min(visits.length - 1, cursor + 3)
  for (let i = cursor + 1; i <= lookahead; i++) {
    if (visits[i].area === areaId) return i
  }

  // Selling trips: a town far ahead in the route is not where we are in the route.
  if (areas[areaId]?.is_town_area) return null

  for (let i = lookahead + 1; i < visits.length; i++) {
    if (visits[i].area === areaId) return i
  }
  for (let i = Math.min(cursor, visits.length) - 1; i >= 0; i--) {
    if (visits[i].area === areaId) return i
  }
  return null
}

/** A route is usable if it produced a reasonable number of steps with few errors. */
export function isHealthy (route: Route): boolean {
  return route.steps.length >= 100 && route.lineCount > 0 && route.errorCount / route.lineCount < 0.05
}

/** Small stable hash, used to detect that the route data changed (to reset progress). */
export function routeVersion (routes: string[]): string {
  let h = 2166136261
  for (const r of routes) {
    for (let i = 0; i < r.length; i++) {
      h ^= r.charCodeAt(i)
      h = Math.imul(h, 16777619)
    }
  }
  return (h >>> 0).toString(16)
}
