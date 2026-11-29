import { describe, expect, it } from "vitest";
import { fullMonthRange } from "./event-dates";

describe("fullMonthRange", () => {
  it("fills in months with no events, newest first", () => {
    const counts = new Map([
      ["2026-11", 3],
      ["2026-08", 1],
    ]);
    expect(fullMonthRange(counts)).toEqual([
      ["2026-11", 3],
      ["2026-10", 0],
      ["2026-09", 0],
      ["2026-08", 1],
    ]);
  });

  it("spans a year boundary", () => {
    const counts = new Map([
      ["2025-12", 2],
      ["2026-02", 1],
    ]);
    expect(fullMonthRange(counts)).toEqual([
      ["2026-02", 1],
      ["2026-01", 0],
      ["2025-12", 2],
    ]);
  });

  it("returns nothing when there are no events", () => {
    expect(fullMonthRange(new Map())).toEqual([]);
  });
});
