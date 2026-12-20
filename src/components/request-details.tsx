import type { MeetingFormat, Urgency } from "@/generated/prisma/enums";
import { DeadlineText } from "@/components/local-time";
import { FORMAT_LABELS, URGENCY_LABELS } from "@/components/status";

type Details = {
  description: string;
  targetUniversities: string[];
  deadline: Date | null;
  urgency: Urgency;
  format: MeetingFormat;
  availability: string | null;
  createdAt: Date;
};

/** The body of a request, shared by the student, mentor and match views: what they wrote, then the facts. */
export function RequestDetails({ request }: { request: Details }) {
  const facts: { label: string; value: React.ReactNode; wide?: boolean }[] = [
    {
      label: "Deadline",
      value: request.deadline ? <DeadlineText deadline={request.deadline} withDate /> : "No fixed deadline",
    },
    { label: "Meet by", value: FORMAT_LABELS[request.format] },
    {
      label: "Universities",
      value: request.targetUniversities.length ? request.targetUniversities.join(", ") : "Not given",
    },
    { label: "Urgency", value: URGENCY_LABELS[request.urgency] },
  ];
  if (request.availability) facts.push({ label: "Free", value: request.availability, wide: true });

  return (
    <div className="space-y-5">
      <p className="whitespace-pre-line">{request.description}</p>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg border bg-card p-4">
        {facts.map((f) => (
          <div key={f.label} className={f.wide ? "col-span-2" : undefined}>
            <dt className="text-xs font-semibold text-muted-foreground">{f.label}</dt>
            <dd className="text-sm">{f.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
