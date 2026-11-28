import { describe, expect, it } from "vitest";
import { eventMonthKey, formatEventDate } from "./event-dates";

describe("Luna event dates", () => {
  it.each([
    ["2026-11-17T01:30:00.000Z", "Nov 16, 2026 · 7:30 PM"],
    ["2026-11-17T02:46:00.000Z", "Nov 16, 2026 · 8:46 PM"],
    ["2026-11-17T03:05:00.000Z", "Nov 16, 2026 · 9:05 PM"],
  ])("displays the November 16 Central Time value for %s", (started_at, expected) => {
    expect(formatEventDate({ started_at, time_known: true })).toBe(expected);
  });

  it("uses the daylight-saving Central offset for September events", () => {
    expect(
      formatEventDate({ started_at: "2026-09-17T02:13:00.000Z", time_known: true }),
    ).toBe("Sep 16, 2026 · 9:13 PM");
  });

  it("keeps a date-only event on its exact spreadsheet date", () => {
    const event = { started_at: "2026-07-10T00:00:00.000Z", time_known: false };
    expect(formatEventDate(event)).toBe("Jul 10, 2026 · time not recorded");
    expect(eventMonthKey(event)).toBe("2026-07");
  });

  it("groups a late-evening Central event in its local calendar month", () => {
    expect(
      eventMonthKey({ started_at: "2026-11-01T03:30:00.000Z", time_known: true }),
    ).toBe("2026-10");
  });
});
