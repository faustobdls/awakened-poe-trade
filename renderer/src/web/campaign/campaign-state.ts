import { computed, ref, watch } from "vue";
import { useClientLog } from "@/web/client-log/client-log";
import { noteEvent } from "@/web/addon-core/src/debug";
import { findArea, type Poe2Area } from "./poe2-areas";
import { findVisitIndex, VISITS } from "./campaign-route";

// State of the PoE 2 campaign guide. The position follows the zone the player enters (from
// the game log, through Exiled Exchange 2's own client-log tracking); it can also be moved by
// hand, and steps can be ticked. All of it is remembered between runs.

const STORAGE_KEY = "poe2-campaign-v2";

interface Stored {
  cursor: number;
  ticks: string[];
}

function load(): Stored {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    return {
      cursor:
        typeof raw?.cursor === "number" && raw.cursor >= 0 ? raw.cursor : 0,
      ticks: Array.isArray(raw?.ticks)
        ? raw.ticks.filter((t: unknown) => typeof t === "string")
        : [],
    };
  } catch {
    return { cursor: 0, ticks: [] };
  }
}

function persist() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        cursor: cursor.value,
        ticks: [...ticks.value],
      } satisfies Stored),
    );
  } catch {
    // storage unavailable: the guide still works, it just forgets on restart
  }
}

const stored = load();
const cursorRef = ref(Math.min(stored.cursor, VISITS.length - 1));
const ticksRef = ref(new Set<string>(stored.ticks));

export const cursor = computed(() => cursorRef.value);
export const ticks = computed(() => ticksRef.value);
export const currentVisit = computed(() => VISITS[cursorRef.value] ?? null);
export const nextVisit = computed(() => VISITS[cursorRef.value + 1] ?? null);
export const routeLength = VISITS.length;

let started = false;
const currentAreaRef = ref<Poe2Area | undefined>(undefined);

/** The zone the game says the player is in (undefined if it is not a campaign zone). */
export const currentArea = computed(() => currentAreaRef.value);

export function startCampaignTracking() {
  if (started) return;
  started = true;
  const { zoneName } = useClientLog();
  watch(
    zoneName,
    (id) => {
      const area = findArea(id);
      noteEvent(`zone: ${id} -> ${area ? area.name : "unknown area"}`);
      currentAreaRef.value = area;
      const index = findVisitIndex(id);
      if (index >= 0 && index !== cursorRef.value) {
        cursorRef.value = index;
        persist();
      }
    },
    { immediate: true },
  );
}

export function moveCursor(delta: number) {
  cursorRef.value = Math.min(
    Math.max(0, cursorRef.value + delta),
    VISITS.length - 1,
  );
  persist();
}

export function toggleTick(stepId: string) {
  const set = new Set(ticksRef.value);
  if (!set.delete(stepId)) set.add(stepId);
  ticksRef.value = set;
  persist();
}

export function resetProgress() {
  cursorRef.value = 0;
  ticksRef.value = new Set();
  const { zoneName } = useClientLog();
  const index = findVisitIndex(zoneName.value);
  if (index >= 0) cursorRef.value = index;
  persist();
}
