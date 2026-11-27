import { ref } from 'vue'

// Addon module: tracks the area the player is in by reading Client.txt lines.
//
// Two lines are written on every area change:
//   ... [DEBUG Client 1] Generating level 2 area "1_1_2" with seed 123
//   ... [INFO Client 1] : You have entered The Coast.
//
// The area ID ("1_1_2") is language independent, so it is what we match the route
// against. The localized name is only kept to display areas that are not in the route.

const GENERATED_RE = /\] Generating level \d+ area "(?<id>[^"]+)"/
const ENTERED_PATTERNS: RegExp[] = [
  /\] : You have entered (?<zone>.+?)\.\s*$/, // en
  /\] : Você entrou em (?<zone>.+?)\.\s*$/ // pt
]

export const currentAreaId = ref<string | null>(null)
export const currentZone = ref<string | null>(null)

export function handleZoneLine (line: string) {
  const gen = line.match(GENERATED_RE)
  if (gen) {
    currentAreaId.value = gen.groups!.id
    return
  }
  for (const re of ENTERED_PATTERNS) {
    const match = line.match(re)
    if (match) {
      currentZone.value = match.groups!.zone
      return
    }
  }
}
