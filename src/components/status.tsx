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

export { UrgencyBadge } from "@/components/local-time";

export const URGENCY_LABELS: Record<Urgency, string> = { low: "Not urgent", normal: "Soon", high: "Urgent" };

export const FORMAT_LABELS: Record<MeetingFormat, string> = { chat: "Chat", call: "Video / phone call", in_person: "In person" };

export function TopicChip({ label, className }: { label: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full border bg-card px-2.5 py-1 text-xs font-semibold text-muted-foreground", className)}>
      {label}
    </span>
  );
}
