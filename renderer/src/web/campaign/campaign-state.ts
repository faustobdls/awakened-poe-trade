import { computed, ref, watch } from "vue";
import { useClientLog } from "@/web/client-log/client-log";
import { findArea, type Poe2Area } from "./poe2-areas";
import { noteEvent } from "../addon/addon-debug";

// State of the PoE 2 campaign guide: where the player is (from the game log, through
// Exiled Exchange 2's own client-log tracking) and which zones were already visited.

const STORAGE_KEY = "poe2-campaign-visited-v1";

function load(): string[] {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(value)
      ? value.filter((v) => typeof v === "string")
      : [];
  } catch {
    return [];
  }
}

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...visited.value]));
  } catch {
    // storage unavailable: the guide still works, it just forgets on restart
  }
}

const visited = ref(new Set<string>(load()));
let started = false;

export const visitedIds = computed(() => visited.value);

export function startCampaignTracking() {
  if (started) return;
  started = true;
  const { zoneName } = useClientLog();
  watch(
    zoneName,
    (id) => {
      const area = findArea(id);
      noteEvent(`zone: ${id} -> ${area ? area.name : "unknown area"}`);
      if (area && !visited.value.has(area.id)) {
        visited.value = new Set(visited.value).add(area.id);
        persist();
      }
    },
    { immediate: true },
  );
}

export function useCurrentArea() {
  const { zoneName, areaLevel } = useClientLog();
  return {
    area: computed<Poe2Area | undefined>(() => findArea(zoneName.value)),
    areaLevel,
  };
}

export function resetVisited() {
  visited.value = new Set();
  persist();
}
