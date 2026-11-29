export const EVENT_TIME_ZONE = "America/Chicago";

type EventDateLike = Pick<{ started_at: string; time_known: boolean }, "started_at" | "time_known">;

function displayTimeZone(event: EventDateLike) {
  // Imported date-only records are stored at midnight UTC to preserve their source date.
  return event.time_known ? EVENT_TIME_ZONE : "UTC";
}

export function formatEventDate(event: EventDateLike) {
  const date = new Date(event.started_at);
  const formattedDate = date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: displayTimeZone(event),
  });
  if (!event.time_known) return `${formattedDate} · time not recorded`;
  return `${formattedDate} · ${formatClockTime(event.started_at)}`;
}

export function formatClockTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: EVENT_TIME_ZONE,
  });
}

export function eventMonthKey(event: EventDateLike) {
  const parts = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "2-digit",
    timeZone: displayTimeZone(event),
  }).formatToParts(new Date(event.started_at));
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  if (!year || !month) throw new Error("Could not determine the event month.");
  return `${year}-${month}`;
}

export function formatEventMonth(event: EventDateLike) {
  return new Date(event.started_at).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: displayTimeZone(event),
  });
}

// Every calendar month between the first and last recorded event, newest first,
// including months with no events so gaps in the history are visible.
export function fullMonthRange(byMonth: Map<string, number>): [string, number][] {
  const keys = [...byMonth.keys()].sort();
  const firstKey = keys[0];
  const lastKey = keys[keys.length - 1];
  if (!firstKey || !lastKey) return [];

  const [firstYear, firstMonth] = firstKey.split("-").map(Number);
  const [lastYear, lastMonth] = lastKey.split("-").map(Number);
  const start = (firstYear ?? 0) * 12 + (firstMonth ?? 1) - 1;
  const end = (lastYear ?? 0) * 12 + (lastMonth ?? 1) - 1;

  const range: [string, number][] = [];
  for (let absolute = start; absolute <= end; absolute++) {
    const key = `${Math.floor(absolute / 12)}-${String((absolute % 12) + 1).padStart(2, "0")}`;
    range.push([key, byMonth.get(key) ?? 0]);
  }
  return range.reverse();
}
