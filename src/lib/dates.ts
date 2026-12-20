/**
 * Date display rules from the v1 style guide:
 * - Deadlines are relative ("in 12 days", "5 days left", "Deadline passed").
 * - A request whose deadline has passed is never shown as urgent.
 * - Every date is shown in the viewer's own time zone.
 *
 * Deadlines are calendar dates, stored as midnight UTC (see `requestSchema`), so
 * their day is read in UTC; "today" is read in the viewer's time zone.
 * Timestamps (matched at, joined, history) are real instants, read in the viewer's zone.
 */

const DAY = 86_400_000;

/** Within this many days, a deadline is counted down ("5 days left") instead of "in 12 days". */
export const DEADLINE_SOON_DAYS = 7;

/** Days since the epoch for the calendar day `date` falls on in `timeZone`. */
function dayNumber(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "numeric", day: "numeric" })
    .formatToParts(date)
    .reduce<Record<string, number>>((acc, p) => (p.type === "literal" ? acc : { ...acc, [p.type]: Number(p.value) }), {});
  return Math.round(Date.UTC(parts.year, parts.month - 1, parts.day) / DAY);
}

/** Whole days from the viewer's today to the deadline's calendar day: 0 is today, negative is past. */
export function daysUntilDeadline(deadline: Date, now = new Date(), timeZone = "UTC") {
  return dayNumber(deadline, "UTC") - dayNumber(now, timeZone);
}

export type DeadlineState = "passed" | "today" | "soon" | "later";

export type DeadlineInfo = {
  days: number;
  state: DeadlineState;
  /** Reads on its own, e.g. "in 12 days", "5 days left", "Due today", "Deadline passed". */
  label: string;
};

export function describeDeadline(deadline: Date, now = new Date(), timeZone = "UTC"): DeadlineInfo {
  const days = daysUntilDeadline(deadline, now, timeZone);
  if (days < 0) return { days, state: "passed", label: "Deadline passed" };
  if (days === 0) return { days, state: "today", label: "Due today" };
  if (days === 1) return { days, state: "soon", label: "1 day left" };
  if (days <= DEADLINE_SOON_DAYS) return { days, state: "soon", label: `${days} days left` };
  return { days, state: "later", label: `in ${days} days` };
}

export function isDeadlinePassed(deadline: Date | null | undefined, now = new Date(), timeZone = "UTC") {
  return deadline ? daysUntilDeadline(deadline, now, timeZone) < 0 : false;
}

/** A deadline's calendar date, e.g. "Dec 5, 2026" (or "Dec 5"). The same day for every viewer. */
export function formatDeadlineDate(deadline: Date, { year = true }: { year?: boolean } = {}) {
  return deadline.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: year ? "numeric" : undefined,
    timeZone: "UTC",
  });
}

/** A moment's date in the viewer's zone, e.g. "Dec 19, 2026". */
export function formatDate(date: Date, timeZone?: string) {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone });
}

/** A moment's date and time in the viewer's zone, e.g. "Dec 19, 11:48 PM". */
export function formatDateTime(date: Date, timeZone?: string) {
  return date.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone });
}

/** "just now", "2 hours ago", "3 days ago": how long since a moment. */
export function formatTimeAgo(date: Date, now = new Date()) {
  const minutes = Math.round((now.getTime() - date.getTime()) / 60_000);
  if (minutes < 1) return "just now";
  const rtf = new Intl.RelativeTimeFormat("en-US", { numeric: "auto" });
  if (minutes < 60) return rtf.format(-minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (hours < 24) return rtf.format(-hours, "hour");
  const days = Math.round(hours / 24);
  if (days < 14) return rtf.format(-days, "day");
  if (days < 60) return rtf.format(-Math.floor(days / 7), "week");
  return rtf.format(-Math.floor(days / 30), "month");
}

/** How long something has been waiting, as a phrase: "3 days", "2 weeks", "2 months". */
export function formatWaited(since: Date, now = new Date()) {
  const days = Math.floor((now.getTime() - since.getTime()) / 86_400_000);
  const n = (count: number, unit: string) => `${count} ${unit}${count === 1 ? "" : "s"}`;
  if (days < 1) return "less than a day";
  if (days < 14) return n(days, "day");
  if (days < 60) return n(Math.floor(days / 7), "week");
  return n(Math.floor(days / 30), "month");
}
