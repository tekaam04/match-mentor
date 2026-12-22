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
 * A deadline as the viewer reads it.
 * - default: "Deadline in 12 days", "5 days left", "Due today", "Deadline passed"
 * - `withDate`: "Dec 5, 2026 · in 12 days"
 * - `card`: a quiet list line, "Deadline Dec 25 · 5 days left", or for a passed
 *   deadline "Deadline was Dec 5 · update or close it"
 */
export function DeadlineText({
  deadline,
  withDate = false,
  card = false,
  prefix = "Deadline",
  className,
}: {
  deadline: Date;
  withDate?: boolean;
  card?: boolean;
  /** Put before the relative part when it doesn't already say "deadline", e.g. "Deadline in 12 days". */
  prefix?: string;
  className?: string;
}) {
  const timeZone = useTimeZone();
  const info = describeDeadline(deadline, new Date(), timeZone);
  let text: string;
  if (card) {
    const day = formatDeadlineDate(deadline, { year: false });
    text = info.state === "passed" ? `Deadline was ${day} · update or close it` : `Deadline ${day} · ${info.label}`;
  } else if (withDate) {
    text = `${formatDeadlineDate(deadline)} · ${info.label}`;
  } else {
    text = info.state === "later" && prefix ? `${prefix} ${info.label}` : info.label;
  }
  return (
    <time
      dateTime={deadline.toISOString().slice(0, 10)}
      className={cn(!card && info.state !== "later" && "font-semibold", !card && DEADLINE_TONE[info.state], className)}
    >
      {text}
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

const greetingNow = () => {
  const hour = new Date().getHours();
  return hour >= 5 && hour < 12 ? "Good morning" : hour >= 12 && hour < 17 ? "Good afternoon" : "Good evening";
};

/** "Good evening, Olivia" by the viewer's clock; "Welcome back" until the browser knows the hour. */
export function Greeting({ name }: { name: string }) {
  const greeting = useSyncExternalStore(noSubscribe, greetingNow, () => "Welcome back");
  return (
    <>
      {greeting}, {name}
    </>
  );
}
