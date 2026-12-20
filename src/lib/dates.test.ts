import { describe, expect, it } from "vitest";
import {
  daysUntilDeadline,
  describeDeadline,
  formatDate,
  formatDateTime,
  formatDeadlineDate,
  formatTimeAgo,
  formatWaited,
  isDeadlinePassed,
} from "./dates";

const deadline = (ymd: string) => new Date(`${ymd}T00:00:00Z`);

describe("describeDeadline", () => {
  const now = new Date("2026-12-20T10:00:00Z");

  it("counts whole calendar days", () => {
    expect(describeDeadline(deadline("2027-01-01"), now)).toEqual({ days: 12, state: "later", label: "in 12 days" });
    expect(describeDeadline(deadline("2026-12-25"), now)).toEqual({ days: 5, state: "soon", label: "5 days left" });
    expect(describeDeadline(deadline("2026-12-21"), now).label).toBe("1 day left");
    expect(describeDeadline(deadline("2026-12-20"), now)).toEqual({ days: 0, state: "today", label: "Due today" });
  });

  it("says a past deadline has passed instead of counting days ago", () => {
    expect(describeDeadline(deadline("2026-12-19"), now)).toEqual({ days: -1, state: "passed", label: "Deadline passed" });
    expect(describeDeadline(deadline("2026-11-01"), now).label).toBe("Deadline passed");
  });

  it("uses the viewer's today, not the server's", () => {
    // 22:30 UTC on Dec 19 is already Dec 20 in Addis Ababa (UTC+3) but still Dec 19 in New York.
    const late = new Date("2026-12-19T22:30:00Z");
    const due = deadline("2026-12-19");
    expect(daysUntilDeadline(due, late, "Africa/Addis_Ababa")).toBe(-1);
    expect(daysUntilDeadline(due, late, "America/New_York")).toBe(0);
    expect(isDeadlinePassed(due, late, "Africa/Addis_Ababa")).toBe(true);
    expect(isDeadlinePassed(due, late, "America/New_York")).toBe(false);
  });
});

describe("isDeadlinePassed", () => {
  it("is false when there is no deadline", () => {
    expect(isDeadlinePassed(null)).toBe(false);
  });
});

describe("formatting", () => {
  it("shows a deadline's calendar day for everyone", () => {
    expect(formatDeadlineDate(deadline("2026-12-05"))).toBe("Dec 5, 2026");
  });

  it("shows moments in the viewer's zone", () => {
    const matchedAt = new Date("2026-12-19T23:48:00Z");
    expect(formatDate(matchedAt, "America/New_York")).toBe("Dec 19, 2026");
    expect(formatDate(matchedAt, "Africa/Addis_Ababa")).toBe("Dec 20, 2026");
    expect(formatDateTime(matchedAt, "America/New_York")).toBe("Dec 19, 6:48 PM");
  });
});

describe("formatTimeAgo", () => {
  const now = new Date("2026-12-20T12:00:00Z");
  it("rounds to minutes, hours, then days", () => {
    expect(formatTimeAgo(new Date("2026-12-20T11:59:45Z"), now)).toBe("just now");
    expect(formatTimeAgo(new Date("2026-12-20T11:30:00Z"), now)).toBe("30 minutes ago");
    expect(formatTimeAgo(new Date("2026-12-20T10:00:00Z"), now)).toBe("2 hours ago");
    expect(formatTimeAgo(new Date("2026-12-19T12:00:00Z"), now)).toBe("yesterday");
    expect(formatTimeAgo(new Date("2026-12-15T12:00:00Z"), now)).toBe("5 days ago");
    expect(formatTimeAgo(new Date("2026-11-29T12:00:00Z"), now)).toBe("3 weeks ago");
    expect(formatTimeAgo(new Date("2026-10-20T12:00:00Z"), now)).toBe("2 months ago");
  });
});

describe("formatWaited", () => {
  const now = new Date("2026-12-20T12:00:00Z");
  it("says how long, in the largest sensible unit", () => {
    expect(formatWaited(new Date("2026-12-20T08:00:00Z"), now)).toBe("less than a day");
    expect(formatWaited(new Date("2026-12-19T12:00:00Z"), now)).toBe("1 day");
    expect(formatWaited(new Date("2026-12-01T12:00:00Z"), now)).toBe("2 weeks");
    expect(formatWaited(new Date("2026-10-20T12:00:00Z"), now)).toBe("2 months");
  });
});
