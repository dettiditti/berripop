import { describe, expect, it } from "vitest";
import { didJourneyDay, isSharedComplete, journeyDaysOf, journeyIn, journeyStateFor } from "@/lib/domain/rules";
import type { CircleDTO } from "@/lib/domain/types";

const circle = (journey: Record<string, Record<number, string>>, ids = ["a", "b"]) =>
  ({ members: ids.map(id => ({ id })), participation: { journey, daily: {} } }) as unknown as CircleDTO;

describe("a circle's own journey", () => {
  it("starts at day 1 in a circle where the member has done nothing", () => {
    const c = circle({ a: { 1: "2027-01-01", 2: "2027-01-02" } });
    expect(journeyStateFor(journeyIn(c, "a"), "2027-01-03").next?.day).toBe(3);
    expect(journeyStateFor(journeyIn(c, "b"), "2027-01-03").next?.day).toBe(1);
  });
  it("opens one stop a day in each circle", () => {
    const c = circle({ a: { 1: "2027-01-03" } });
    expect(journeyStateFor(journeyIn(c, "a"), "2027-01-03").canStart(2)).toBe(false);
    expect(journeyStateFor(journeyIn(c, "a"), "2027-01-04").canStart(2)).toBe(true);
  });
  it("does not send back a member who came in at a later day", () => {
    const c = circle({ a: { 11: "2027-01-02", 12: "2027-01-03" }, b: { 1: "2027-01-03" } });
    expect(journeyDaysOf(c, "a")).toBe(12);
    expect(Object.keys(journeyIn(c, "a"))).toHaveLength(12);
    expect(journeyStateFor(journeyIn(c, "a"), "2027-01-04").next?.day).toBe(13);
    expect(didJourneyDay(c, "a", 13)).toBe(false);
    expect(isSharedComplete(1, c)).toBe(true);
    expect(isSharedComplete(2, c)).toBe(false);
  });
});
