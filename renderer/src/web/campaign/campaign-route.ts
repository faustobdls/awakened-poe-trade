import { ACT_ORDER, actZones, type Poe2Area } from "./poe2-areas";

// The PoE 2 route: one "visit" per campaign zone, in play order. The steps of a visit are
// derived from game data (waypoint, boss, where to go next); there is no written walkthrough.

export type StepKind = "waypoint" | "boss" | "go";

export interface Step {
  /** stable id, used to remember what was ticked */
  id: string;
  kind: StepKind;
  /** only for "go": the zone to travel to */
  target?: Poe2Area;
}

export interface Visit {
  area: Poe2Area;
  steps: Step[];
}

function buildVisits(): Visit[] {
  const zones = ACT_ORDER.flatMap((act) => actZones(act));
  return zones.map((area, i) => {
    const steps: Step[] = [];
    if (area.waypoint) {
      steps.push({ id: `${area.id}:waypoint`, kind: "waypoint" });
    }
    if (area.boss) {
      steps.push({ id: `${area.id}:boss`, kind: "boss" });
    }
    const target = zones[i + 1];
    if (target) {
      steps.push({ id: `${area.id}:go`, kind: "go", target });
    }
    return { area, steps };
  });
}

export const VISITS: Visit[] = buildVisits();

/** Position of a zone (by log id) in the route, or -1. */
export function findVisitIndex(areaId: string): number {
  const id = areaId.toLowerCase();
  return VISITS.findIndex((v) => v.area.id.toLowerCase() === id);
}
