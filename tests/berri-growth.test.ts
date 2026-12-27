import { describe, expect, it } from "vitest";
import { bornOnFor, GROWTH_FROM, growthOf, stageFor, stageScene as bigScene } from "@/lib/berriGrowth";

const NEW = "2026-12-20"; // after GROWTH_FROM
const OLD = "2026-11-01"; // before GROWTH_FROM
const days = (from: string, n: number) => Array.from({ length: n }, (_, i) => {
  const d = new Date(from + "T12:00:00");
  d.setDate(d.getDate() + i);
  return d.toISOString().slice(0, 10);
});

describe("Berri's stages", () => {
  it("grows by fed days: seed for 3 days, Tiny Berri on day 3, Big Berri (the last stage) on day 7", () => {
    expect(stageFor(0)).toBe("seed");
    expect(stageFor(1)).toBe("seed");
    expect(stageFor(2)).toBe("seed");
    expect(stageFor(3)).toBe("sprout");
    expect(stageFor(6)).toBe("sprout");
    expect(stageFor(7)).toBe("big");
    expect(stageFor(60)).toBe("big");
  });

  it("counts distinct days, not meals or a streak", () => {
    const g = growthOf({ fedDates: [NEW, NEW, "2026-12-25", "2026-12-26"], createdOn: NEW, bornOn: null });
    expect(g.fedDays).toBe(3);
    expect(g.stage).toBe("sprout");
    expect(g.next).toEqual({ stage: "big", at: 7 });
    expect(growthOf({ fedDates: days(NEW, 8), createdOn: NEW, bornOn: null }).next).toBeNull();
  });

  it("a new member starts as a seed and is never asked", () => {
    const g = growthOf({ fedDates: [], createdOn: NEW, bornOn: null });
    expect(g).toMatchObject({ stage: "seed", fedDays: 0, ask: false });
  });

  it("an earlier member keeps a grown Berri (Big Berri) and is asked once", () => {
    const g = growthOf({ fedDates: days(OLD, 3), createdOn: OLD, bornOn: null });
    expect(g).toMatchObject({ stage: "big", fedDays: 3, ask: true, next: null });
  });

  it("keeping today's Berri stops the question and changes nothing else", () => {
    const g = growthOf({ fedDates: days(OLD, 3), createdOn: OLD, bornOn: bornOnFor("keep", OLD, NEW) });
    expect(g).toMatchObject({ stage: "big", fedDays: 3, ask: false });
  });

  it("raising from a seed counts only the days from the restart on", () => {
    const born = bornOnFor("restart", OLD, NEW);
    const g = growthOf({ fedDates: [...days(OLD, 10), NEW, "2026-12-21", "2026-12-22"], createdOn: OLD, bornOn: born });
    expect(g).toMatchObject({ stage: "sprout", fedDays: 3, ask: false });
    expect(growthOf({ fedDates: days(OLD, 10), createdOn: OLD, bornOn: born }).stage).toBe("seed");
  });

  it("the restart day is never before growing up started", () => {
    expect(bornOnFor("restart", OLD, GROWTH_FROM) >= GROWTH_FROM).toBe(true);
    // Restarting on the day growing up went live starts from a seed, not as Big Berri.
    expect(growthOf({ fedDates: [GROWTH_FROM], createdOn: OLD, bornOn: bornOnFor("restart", OLD, GROWTH_FROM) }).stage).toBe("seed");
  });

  it("the last stage has no next one", () => {
    expect(growthOf({ fedDates: days(NEW, 60), createdOn: NEW, bornOn: null }).next).toBeNull();
  });
});

describe("Berri's stage pictures", () => {
  it("show nothing new until both the seed and the sprout are drawn", async () => {
    const { stageArt, stageScene } = await import("@/lib/berriGrowth");
    expect(stageArt("seed", "hungry", { seed: true })).toBeNull();
    expect(stageScene("seed", "hungry", "meadow", { seed: true })).toBeNull();
    expect(stageArt("seed", "hungry", { seed: true, sprout: true })).toBe("/berri/stage/mag-alszik-large.webp");
    expect(stageScene("seed", "calm", "city", { seed: true, sprout: true })).toEqual({ video: "/berri/stage/mag-alszik-city.mp4", poster: "/berri/stage/mag-alszik-city.jpg" });
    expect(stageScene("sprout", "calm", "city", { seed: true, sprout: true })).toEqual({ video: "/berri/stage/pici-vidam-city.mp4", poster: "/berri/stage/pici-vidam-city.jpg" });
    expect(stageScene("sprout", "missed", "meadow", { seed: true, sprout: true })?.video).toBe("/berri/stage/pici-hianyzol-meadow.mp4");
    expect(stageScene("sprout", "hungry", "meadow", { seed: true, sprout: true })?.video).toBe("/berri/stage/pici-ehes-meadow.mp4");
    expect(stageScene("sprout", "eat", "exotic", { seed: true, sprout: true })).toEqual({ video: "/berri/stage/pici-eszik-exotic.mp4", poster: "/berri/stage/pici-eszik-exotic.jpg", once: true });
    expect(stageArt("sprout", "eat", { seed: true, sprout: true })).toBeNull();
    expect(stageArt("big", "eat", { seed: true, sprout: true, big: true })).toBeNull();
  });
});

describe("Big Berri's scenes", () => {
  const ready = { seed: true, sprout: true, big: true };
  it("plays the cheerful clip in the member's scene", () => {
    expect(bigScene("big", "calm", "city", ready)).toEqual({ video: "/berri/stage/nagy-vidam-city.mp4", poster: "/berri/stage/nagy-vidam-city.jpg", big: true });
  });
  it("misses the member after days away", () => {
    expect(bigScene("big", "missed", "meadow", ready)).toEqual({ video: "/berri/stage/nagy-hianyzol-meadow.mp4", poster: "/berri/stage/nagy-hianyzol-meadow.jpg", big: true });
  });
  it("looks hungry when Berri is peckish or hungry", () => {
    expect(bigScene("big", "hungry", "meadow", ready)).toEqual({ video: "/berri/stage/nagy-ehes-meadow.mp4", poster: "/berri/stage/nagy-ehes-meadow.jpg", big: true });
    expect(bigScene("big", "peckish", "exotic", ready)?.video).toBe("/berri/stage/nagy-ehes-exotic.mp4");
  });
  it("stays cheerful behind the star treat while eating", () => {
    expect(bigScene("big", "eat", "city", ready)).toEqual({ video: "/berri/stage/nagy-vidam-city.mp4", poster: "/berri/stage/nagy-vidam-city.jpg", big: true });
  });
  it("is on by default", () => {
    expect(bigScene("big", "calm", "city")?.video).toBe("/berri/stage/nagy-vidam-city.mp4");
  });
});
