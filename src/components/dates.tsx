"use client";

import { useSyncExternalStore } from "react";
import { Badge } from "@/components/ui/badge";
import type { Urgency } from "@/generated/prisma/enums";
import { describeDeadline, formatDate, formatDateTime, formatDeadlineDate, isDeadlinePassed } from "@/lib/dates";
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

const DEADLINE_TONE = {
  passed: "text-destructive",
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

/** Only "Urgent" earns a badge, and a request whose deadline has passed is never shown as urgent. */
export function UrgencyBadge({ urgency, deadline }: { urgency: Urgency; deadline?: Date | null }) {
  const timeZone = useTimeZone();
  if (urgency !== "high" || isDeadlinePassed(deadline, new Date(), timeZone)) return null;
  return <Badge variant="danger">Urgent</Badge>;
}
