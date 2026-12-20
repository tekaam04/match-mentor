import type { MeetingFormat, RequestStatus, Urgency } from "@/generated/prisma/enums";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type Tone = "neutral" | "primary" | "success" | "warning" | "danger";

/** Gray for plain states, green once a mentor is matched. Indigo is kept for actions and selection. */
const STATUS: Record<RequestStatus, { label: string; tone: Tone }> = {
  draft: { label: "Draft", tone: "neutral" },
  open: { label: "Open", tone: "neutral" },
  matched: { label: "Matched", tone: "success" },
  in_progress: { label: "In progress", tone: "success" },
  completed: { label: "Completed", tone: "neutral" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

export function StatusBadge({ status }: { status: RequestStatus }) {
  const s = STATUS[status];
  return <Badge variant={s.tone}>{s.label}</Badge>;
}

export const URGENCY_LABELS: Record<Urgency, string> = { low: "Not urgent", normal: "Soon", high: "Urgent" };

/** Only "Urgent" earns a badge; a request whose deadline has passed is never shown as urgent. */
export function UrgencyBadge({ urgency, deadlinePassed = false }: { urgency: Urgency; deadlinePassed?: boolean }) {
  if (urgency !== "high" || deadlinePassed) return null;
  return <Badge variant="danger">{URGENCY_LABELS[urgency]}</Badge>;
}

export const FORMAT_LABELS: Record<MeetingFormat, string> = { chat: "Chat", call: "Video / phone call", in_person: "In person" };

export function TopicChip({ label, className }: { label: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full border bg-card px-2.5 py-1 text-xs font-semibold text-muted-foreground", className)}>
      {label}
    </span>
  );
}

export function formatDate(date: Date) {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

/** "in 5 days", "today", "3 days ago" relative to now, for deadlines stored as UTC dates. */
export function relativeDays(date: Date, now = new Date()) {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const days = Math.round((date.getTime() - today) / 86_400_000);
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days > 1) return `in ${days} days`;
  return days === -1 ? "yesterday" : `${-days} days ago`;
}
