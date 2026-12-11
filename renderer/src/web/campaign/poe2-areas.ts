import data from "./poe2-areas.json";

// Path of Exile 2 campaign areas (data built by tools/build-poe2-areas.mjs).
// The game log only gives the area id ("G1_4"); names, levels and links come from here.

export interface Poe2Area {
  id: string;
  name: string;
  act: number; // 1..6; 0 = Interlude (early access only)
  level: number;
  town: boolean;
  waypoint: boolean;
  boss: boolean;
  connections: string[];
}

const ALL = data.areas as Poe2Area[];
const BY_ID = new Map(ALL.map((a) => [a.id.toLowerCase(), a]));

/** Area by log id (case-insensitive: the client-log parser lowercases it). */
export function findArea(id: string): Poe2Area | undefined {
  return BY_ID.get(id.toLowerCase());
}

const INTERLUDE = 0;

/** Acts present in the data, in play order (the Interlude came after Act 4). */
export const ACT_ORDER = [1, 2, 3, 4, INTERLUDE, 5, 6].filter((act) =>
  ALL.some((a) => a.act === act),
);

export function actLabel(act: number): string {
  return act === INTERLUDE ? "Interlude" : `Act ${act}`;
}

/** Zones of an act (no towns) in the order they are normally played: by area level. */
export function actZones(act: number): Poe2Area[] {
  return ALL.filter((a) => a.act === act && !a.town)
    .map((a, i) => ({ a, i }))
    .sort((x, y) => x.a.level - y.a.level || x.i - y.i)
    .map((x) => x.a);
}

/** The zone that normally comes after `area`, crossing into the next act. */
export function nextZone(area: Poe2Area): Poe2Area | undefined {
  const zones = actZones(area.act);
  const idx = zones.findIndex((z) => z.id === area.id);
  if (idx >= 0 && idx < zones.length - 1) return zones[idx + 1];
  const nextAct = ACT_ORDER[ACT_ORDER.indexOf(area.act) + 1];
  return nextAct === undefined ? undefined : actZones(nextAct)[0];
}

export function connectionNames(area: Poe2Area): string[] {
  return area.connections
    .map((id) => findArea(id))
    .filter((a): a is Poe2Area => !!a && !a.town && a.act === area.act)
    .map((a) => a.name);
}
