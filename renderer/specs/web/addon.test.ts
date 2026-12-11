import { describe, expect, it } from "vitest";
import { parsePlaytimeLine } from "@/web/addon-core/src/playtime-parse";
import { parseDeathLine } from "@/web/addon-core/src/deaths-parse";
import { VISITS, findVisitIndex } from "@/web/campaign/campaign-route";
import {
  actLabel,
  actZones,
  findArea,
  nextZone,
  ACT_ORDER,
} from "@/web/campaign/poe2-areas";
import {
  addonNeedsClientLog,
  ensureAddonConfig,
} from "@/web/addon-core/src/config";

const PREFIX = "2026/11/01 10:00:00 123456 abcd1234 [INFO Client 1234] ";

describe("addon: PoE 2 log lines", () => {
  it("reads /played", () => {
    expect(
      parsePlaytimeLine(`${PREFIX}: You have played for 1 hour, 2 minutes.`),
    ).toMatchObject({ type: "played", seconds: 3720 });
  });

  it("detects the PoE 2 login server (session boundary)", () => {
    expect(
      parsePlaytimeLine(
        `${PREFIX}Async connecting to sao.login.pathofexile2.com:20481`,
      ),
    ).toMatchObject({ type: "logout" });
  });

  it("counts deaths and level-ups, ignores chat", () => {
    expect(parseDeathLine(`${PREFIX}: Hero has been slain.`)).toMatchObject({
      type: "death",
      name: "Hero",
    });
    expect(
      parseDeathLine(`${PREFIX}: Hero (Witch) is now level 12`),
    ).toMatchObject({ type: "level", level: 12 });
    expect(parseDeathLine(`${PREFIX}# Someone: Hero has been slain.`)).toBe(
      null,
    );
  });
});

describe("addon: PoE 2 campaign data", () => {
  it("finds areas by log id, case-insensitive", () => {
    expect(findArea("g1_2")?.name).toBe("Clearfell");
    expect(findArea("G3_14")?.name).toBe("Utzaal");
    expect(findArea("nope")).toBeUndefined();
  });

  it("labels the Interlude apart from the numbered acts", () => {
    expect(actLabel(findArea("P1_1")!.act)).toBe("Interlude");
    expect(actLabel(findArea("G1_2")!.act)).toBe("Act 1");
    expect(ACT_ORDER.slice(0, 4)).toEqual([1, 2, 3, 4]);
  });

  it("orders each act by level and chains into the next act", () => {
    for (const act of ACT_ORDER) {
      const levels = actZones(act).map((z) => z.level);
      expect(levels.length).toBeGreaterThan(3);
      expect([...levels].sort((a, b) => a - b)).toEqual(levels);
    }
    expect(nextZone(findArea("G1_1")!)?.name).toBe("Clearfell");
    const lastAct1 = actZones(1).at(-1)!;
    expect(nextZone(lastAct1)?.act).toBe(2);
  });
});

describe("addon: config", () => {
  it("fills in defaults on an old config and keeps what is set", () => {
    const cfg = { addon: { deaths: { enabled: false } } } as never;
    const result = ensureAddonConfig(cfg);
    expect(result.deaths.enabled).toBe(false);
    expect(result.campaign.enabled).toBe(true);
    expect(result.playtime.scale).toBe(1);
  });
});

describe("addon: game log access", () => {
  it("asks the host to read the log while any widget is enabled", () => {
    const cfg = ensureAddonConfig({} as never);
    expect(addonNeedsClientLog(cfg)).toBe(true);
    cfg.campaign.enabled = false;
    cfg.playtime.enabled = false;
    cfg.deaths.enabled = false;
    expect(addonNeedsClientLog(cfg)).toBe(false);
  });
});

describe("addon: PoE 2 route", () => {
  it("has one visit per zone, in play order, with steps from the data", () => {
    expect(VISITS.length).toBeGreaterThan(40);
    const first = VISITS[0];
    expect(first.area.name).toBe("The Riverbank");
    // boss + "go to next zone"; the first zone has no waypoint
    expect(first.steps.map((s) => s.kind)).toEqual(["boss", "go"]);
    expect(first.steps[1].target?.name).toBe("Clearfell");
    const clearfell = VISITS[findVisitIndex("g1_2")];
    expect(clearfell.steps.map((s) => s.kind)).toContain("waypoint");
  });

  it("finds a zone's position by log id (case-insensitive)", () => {
    expect(findVisitIndex("G1_1")).toBe(0);
    expect(findVisitIndex("g1_1")).toBe(0);
    expect(findVisitIndex("G1_town")).toBe(-1);
  });

  it("gives every step a unique id", () => {
    const ids = VISITS.flatMap((v) => v.steps.map((s) => s.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
});
