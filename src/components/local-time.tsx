"use client";

import { useSyncExternalStore } from "react";
import { Badge } from "@/components/ui/badge";
import type { Urgency } from "@/generated/prisma/enums";
import {
  describeDeadline,
  formatDate,
  formatDateTime,
  formatDeadlineDate,
  formatTimeAgo,
  isDeadlinePassed,
} from "@/lib/dates";
import { cn } from "@/lib/utils";

const noSubscribe = () => () => {};

/**
 * The viewer's IANA time zone. The server can't know it, so the first render
 * (server and hydration) uses UTC and the browser re-renders with its own zone.
 */
export function useTimeZone() {
  return useSyncExternalStore(
    noSubscribe,
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    () => "UTC",
  );
}

/** A moment (matched at, joined, history) in the viewer's time zone. */
export function LocalDate({ date, withTime = false, className }: { date: Date; withTime?: boolean; className?: string }) {
  const timeZone = useTimeZone();
  return (
    <time dateTime={date.toISOString()} className={className}>
      {withTime ? formatDateTime(date, timeZone) : formatDate(date, timeZone)}
    </time>
  );
}

/** "2 hours ago". Rendered again in the browser so it's measured from the viewer's clock. */
export function TimeAgo({ date, className }: { date: Date; className?: string }) {
  useTimeZone(); // re-render once hydrated
  return (
    <time dateTime={date.toISOString()} className={className} suppressHydrationWarning>
      {formatTimeAgo(date)}
    </time>
  );
}

const DEADLINE_TONE = {
  passed: "text-warning",
  today: "text-warning",
  soon: "text-warning",
  later: "",
} as const;

/**
 * A deadline as the viewer reads it: "in 12 days", "5 days left", "Due today" or
 * "Deadline passed". `withDate` adds the calendar date: "Dec 5, 2026 · in 12 days".
 */
export function DeadlineText({
  deadline,
  withDate = false,
  prefix = "Deadline",
  className,
}: {
  deadline: Date;
  withDate?: boolean;
  /** Put before the relative part when it doesn't already say "deadline", e.g. "Deadline in 12 days". */
  prefix?: string;
  className?: string;
}) {
  const timeZone = useTimeZone();
  const info = describeDeadline(deadline, new Date(), timeZone);
  const relative = info.state === "later" && prefix ? `${prefix} ${info.label}` : info.label;
  return (
    <time
      dateTime={deadline.toISOString().slice(0, 10)}
      className={cn(info.state !== "later" && "font-semibold", DEADLINE_TONE[info.state], className)}
    >
      {withDate ? `${formatDeadlineDate(deadline)} · ${info.label}` : relative}
    </time>
  );
}

/**
 * Only "Urgent" earns a badge, and a request whose deadline has passed is never shown as urgent.
 * `withCountdown` adds the days left when the deadline is close: "Urgent · 5 days left".
 */
export function UrgencyBadge({
  urgency,
  deadline,
  withCountdown = false,
}: {
  urgency: Urgency;
  deadline?: Date | null;
  withCountdown?: boolean;
}) {
  const timeZone = useTimeZone();
  if (urgency !== "high") return null;
  const info = deadline ? describeDeadline(deadline, new Date(), timeZone) : null;
  if (info?.state === "passed") return null;
  const countdown = withCountdown && info && info.state !== "later" ? ` · ${info.label}` : "";
  return <Badge variant="danger">Urgent{countdown}</Badge>;
}

/** "Deadline passed" as a warning badge, so a stale request asks to be updated or closed (audit #4). */
export function DeadlinePassedBadge({ deadline }: { deadline: Date | null }) {
  const timeZone = useTimeZone();
  if (!isDeadlinePassed(deadline, new Date(), timeZone)) return null;
  return <Badge variant="warning">Deadline passed</Badge>;
}
