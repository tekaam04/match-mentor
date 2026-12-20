import { ChevronRight, Clock, Inbox, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DeadlineText, LocalDate } from "@/components/local-time";
import { EmptyState, PageHeader, PageSkeleton } from "@/components/page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/dal";
import { isDeadlinePassed } from "@/lib/dates";
import { listMyRequests, type StudentRequest } from "@/server/requests";

export const metadata: Metadata = { title: "My requests" };

export default function StudentHome() {
  return (
    <div className="mx-auto max-w-3xl">
      <Suspense fallback={<PageSkeleton />}>
        <StudentHomeContent />
      </Suspense>
    </div>
  );
}

const askButton = (
  <Button asChild>
    <Link href="/student/requests/new">
      <Plus />
      Ask for help
    </Link>
  </Button>
);

type Group = "update" | "matched" | "waiting" | "past";

const GROUP_TITLES: Record<Group, string> = {
  update: "New update",
  matched: "Matched",
  waiting: "Waiting for mentors",
  past: "Past",
};

/** What the request needs from the student right now, so the list reads top to bottom by urgency. */
function groupOf(r: StudentRequest): Group {
  if (r.status === "completed" || r.status === "cancelled") return "past";
  if (r.match && r.match.status === "active") return "matched";
  if (r.status === "open" && isDeadlinePassed(r.deadline)) return "past";
  if (r.status === "open" && r.responses.length > 0) return "update";
  return "waiting";
}

/**
 * S1: the student's requests, grouped by what needs them. Every card opens the
 * request page (audit #8). "Ask for help" is the tab bar on a phone and this
 * page's button on desktop, never both (audit #6).
 */
async function StudentHomeContent() {
  const user = await requireRole("student");
  const requests = await listMyRequests(user);
  const groups = (Object.keys(GROUP_TITLES) as Group[])
    .map((g) => ({ group: g, items: requests.filter((r) => groupOf(r) === g) }))
    .filter((g) => g.items.length > 0);

  return (
    <>
      <PageHeader
        title="My requests"
        description="Tap a request to see who offered and what happens next."
        actions={requests.length > 0 ? askButton : undefined}
        actionsOnDesktopOnly
      />
      {requests.length === 0 ? (
        <EmptyState icon={<Inbox />} title="No requests yet" action={askButton}>
          Tell mentors what you need help with: an essay, the SAT, a scholarship interview or anything else about
          applying.
        </EmptyState>
      ) : (
        <div className="space-y-6">
          {groups.map(({ group, items }) => (
            <section key={group} className="space-y-3" aria-labelledby={`group-${group}`}>
              <h2 id={`group-${group}`} className="text-sm font-semibold text-muted-foreground">
                {GROUP_TITLES[group]}
              </h2>
              <ul className="space-y-3">
                {items.map((r) => (
                  <li key={r.id}>
                    <RequestCard r={r} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
}

function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || name;
}

function StatusLine({ r }: { r: StudentRequest }) {
  if (r.status === "completed") return <Badge>Completed</Badge>;
  if (r.status === "cancelled") return <Badge>Cancelled</Badge>;
  if (r.match && r.match.status === "active") {
    return <Badge variant="success">Matched with {firstName(r.match.mentor.name)}</Badge>;
  }
  if (isDeadlinePassed(r.deadline)) return <Badge variant="warning">Deadline passed</Badge>;
  const offers = r.responses.length;
  if (offers === 1) return <Badge variant="success">{firstName(r.responses[0].mentor.name)} offered to help</Badge>;
  if (offers > 1) return <Badge variant="success">{offers} mentors offered to help</Badge>;
  return <Badge>No offers yet</Badge>;
}

function RequestCard({ r }: { r: StudentRequest }) {
  return (
    <Link
      href={`/student/requests/${r.id}`}
      className="flex items-center gap-3 rounded-lg border bg-card py-4 pr-3 pl-4 transition-colors outline-none hover:border-input focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <div className="min-w-0 flex-1 space-y-2">
        <StatusLine r={r} />
        <h3 className="font-heading text-lg font-semibold">{r.title}</h3>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Clock aria-hidden className="size-4 shrink-0" />
          {r.deadline ? (
            <DeadlineText deadline={r.deadline} card />
          ) : (
            <span>
              Posted <LocalDate date={r.createdAt} /> · no deadline
            </span>
          )}
        </p>
      </div>
      <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
    </Link>
  );
}
