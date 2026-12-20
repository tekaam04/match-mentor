import { Check, ChevronRight, Clock, Inbox } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState, PageHeader, PageSkeleton } from "@/components/page";
import { DeadlineBadge } from "@/components/deadline-badge";
import { DeadlineText, LocalDate } from "@/components/local-time";
import { StatusBadge } from "@/components/status";
import { TabsNav } from "@/components/tabs-nav";
import { requireRole } from "@/lib/dal";
import { listQueue, queueCounts, type QueueItem, type QueueTab } from "@/server/matching";
import { staleCutoff } from "@/server/metrics";

export const metadata: Metadata = { title: "Requests" };

const TABS: { key: QueueTab; label: string }[] = [
  { key: "open", label: "Needs a match" },
  { key: "active", label: "Matched" },
  { key: "closed", label: "Closed" },
];

export default function OrganizerRequestsPage({ searchParams }: PageProps<"/organizer/requests">) {
  return (
    <>
      <PageHeader
        title="Requests"
        description="Pair each open request with a mentor. Most urgent and oldest first."
      />
      <Suspense fallback={<PageSkeleton />}>
        <Queue searchParams={searchParams} />
      </Suspense>
    </>
  );
}

function daysSince(date: Date) {
  return Math.floor((Date.now() - date.getTime()) / 86_400_000);
}

async function Queue({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireRole("organizer");
  const raw = (await searchParams).tab;
  const tab: QueueTab = TABS.some((t) => t.key === raw) ? (raw as QueueTab) : "open";
  const [items, counts] = await Promise.all([listQueue(user, tab), queueCounts(user)]);

  return (
    <>
      <TabsNav
        label="Filter requests"
        active={tab}
        items={TABS.map((t) => ({
          key: t.key,
          label: t.label,
          count: counts[t.key],
          href: t.key === "open" ? "/organizer/requests" : `/organizer/requests?tab=${t.key}`,
        }))}
      />
      {items.length === 0 ? (
        <EmptyState icon={<Inbox />} title={tab === "open" ? "Every request has a mentor" : "Nothing here yet"}>
          {tab === "open" ? "New requests from students will show up here." : null}
        </EmptyState>
      ) : (
        <div className="overflow-hidden rounded-lg border bg-card">
          <div
            aria-hidden
            className="hidden grid-cols-[minmax(0,1fr)_11rem_10rem_10rem_1.25rem] gap-4 border-b bg-muted/60 px-6 py-3 text-xs font-semibold text-muted-foreground md:grid"
          >
            <span>Request</span>
            <span>Topic</span>
            <span>Deadline</span>
            <span>{tab === "open" ? "Offers" : tab === "active" ? "Mentor" : "Outcome"}</span>
            <span />
          </div>
          <ul className="divide-y">
            {items.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/organizer/requests/${r.id}`}
                  className="grid grid-cols-[minmax(0,1fr)_1.25rem] items-center gap-x-4 gap-y-2 px-4 py-4 transition-colors outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset md:grid-cols-[minmax(0,1fr)_11rem_10rem_10rem_1.25rem] md:px-6"
                >
                  <div className="min-w-0 text-sm">
                    <p className="font-semibold">{r.title}</p>
                    <p className="text-muted-foreground">
                      {r.student.name} · posted <LocalDate date={r.createdAt} />
                    </p>
                  </div>
                  <ChevronRight aria-hidden className="col-start-2 row-span-2 size-5 text-muted-foreground md:col-start-5 md:row-span-1" />
                  <div className="col-start-1 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm md:contents">
                    <span className="md:col-start-2 md:row-start-1">{r.topic.label}</span>
                    <span className="md:col-start-3 md:row-start-1">
                      {tab === "open" ? <DeadlineBadge deadline={r.deadline} urgency={r.urgency} /> : r.deadline ? (
                        <DeadlineText deadline={r.deadline} prefix="" className="text-muted-foreground" />
                      ) : (
                        <span className="text-muted-foreground">No deadline</span>
                      )}
                    </span>
                    <span className="md:col-start-4 md:row-start-1">
                      <RowStatus r={r} tab={tab} />
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

function RowStatus({ r, tab }: { r: QueueItem; tab: QueueTab }) {
  if (tab === "open") {
    const n = r._count.responses;
    return n > 0 ? (
      <span className="inline-flex items-center gap-1.5 text-success">
        <Check className="size-4" />
        {n} offer{n === 1 ? "" : "s"}
      </span>
    ) : (
      <span className="inline-flex items-center gap-1.5 text-muted-foreground">
        <Clock className="size-4" />
        No offers yet
      </span>
    );
  }
  if (tab === "active" && r.match) {
    const quiet = r.match.status === "active" && r.match.matchedAt < staleCutoff();
    return (
      <span className="inline-flex flex-col">
        <span>{r.match.mentor.name}</span>
        {quiet && <span className="text-xs font-semibold text-warning">Quiet for {daysSince(r.match.matchedAt)} days</span>}
      </span>
    );
  }
  return <StatusBadge status={r.status} />;
}
