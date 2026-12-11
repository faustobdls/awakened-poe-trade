// Builds renderer/src/web/campaign/poe2-areas.json from RePoE-fork's PoE 2 world_areas.json
// (game data: area id, name, act, level, waypoint, connections).
//
//   node tools/build-poe2-areas.mjs [path-or-url]
//
// Default source: https://repoe-fork.github.io/poe2/world_areas.json
import fs from "node:fs";

const SOURCE =
  process.argv[2] ?? "https://repoe-fork.github.io/poe2/world_areas.json";
const OUT = new URL(
  "../renderer/src/web/campaign/poe2-areas.json",
  import.meta.url,
);
// Version 1.0 added Acts 5 and 6 and removed the Interludes. In the 0.x data the Interlude
// zones (ids P1_*, P2_*, P3_*) are marked as act 6; we store them as act 0.
const ACTS = new Set([1, 2, 3, 4, 5, 6]);
const INTERLUDE = 0;
// an act with fewer zones than this is unfinished data, not a playable act
const MIN_ZONES_PER_ACT = 4;

const raw = SOURCE.startsWith("http")
  ? await (await fetch(SOURCE)).json()
  : JSON.parse(fs.readFileSync(SOURCE, "utf8"));

const rows = Object.values(raw).filter(
  (a) =>
    ACTS.has(a.act) &&
    /^(G\d|P\d)/.test(a.id) &&
    !a.id.endsWith("WorldMap") &&
    !a.name.includes("[DNT") &&
    a.area_level > 0,
);

// Variants of the same zone (G2_3 / G2_3a / G2_3s, G4_8a / G4_8b ...) share a name:
// keep one per (act, name), preferring the one with a boss.
const byKey = new Map();
for (const a of rows) {
  const key = `${a.act}|${a.name.trim()}`;
  const prev = byKey.get(key);
  if (!prev || (!prev.bosses.length && a.bosses.length)) byKey.set(key, a);
}

const all = [...byKey.values()].map((a) => ({
  id: a.id,
  name: a.name.trim(),
  act: a.id.startsWith("P") ? INTERLUDE : a.act,
  level: a.area_level,
  town: a.is_town,
  waypoint: a.has_waypoint,
  boss: a.bosses.length > 0,
  connections: [...new Set(a.connections)],
}));

const zonesIn = (act) => all.filter((a) => a.act === act && !a.town).length;
const released = (act) => zonesIn(act) >= MIN_ZONES_PER_ACT;
const fullRelease = released(5) && released(6);
const areas = all.filter((a) =>
  a.act === INTERLUDE ? !fullRelease : released(a.act),
);

fs.writeFileSync(
  OUT,
  JSON.stringify(
    { source: "RePoE-fork world_areas (Path of Exile 2)", areas },
    null,
    1,
  ) + "\n",
);
console.log(
  `wrote ${areas.length} areas (${fullRelease ? "1.0 campaign" : "early access campaign"})`,
);
