"use client";

import { useTimeZone } from "@/components/local-time";
import { Badge } from "@/components/ui/badge";
import type { Urgency } from "@/generated/prisma/enums";
import { describeDeadline } from "@/lib/dates";

/**
 * One badge for a request's timing, as in the organizer's lists:
 * "Urgent · 5 days left" (danger), "in 12 days", "No deadline", or
 * "Deadline passed" (warning). A passed deadline is never shown as urgent.
 */
export function DeadlineBadge({ deadline, urgency }: { deadline: Date | null; urgency: Urgency }) {
  const timeZone = useTimeZone();
  const info = deadline ? describeDeadline(deadline, new Date(), timeZone) : null;
  if (info?.state === "passed") return <Badge variant="warning">Deadline passed</Badge>;
  if (urgency === "high") {
    return <Badge variant="danger">{info && info.state !== "later" ? `Urgent · ${info.label}` : "Urgent"}</Badge>;
  }
  return <Badge>{info ? info.label : "No deadline"}</Badge>;
}
