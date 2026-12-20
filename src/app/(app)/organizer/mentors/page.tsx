import { Clock, UserCheck } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { EmptyState, PageHeader, PageSkeleton } from "@/components/page";
import { LocalDate, TimeAgo } from "@/components/local-time";
import { PersonAvatar } from "@/components/person-avatar";
import { TabsNav } from "@/components/tabs-nav";
import { Badge } from "@/components/ui/badge";
import { formatWaited } from "@/lib/dates";
import { requireRole } from "@/lib/dal";
import { cn } from "@/lib/utils";
import { listMentorsByStatus, mentorStatusCounts } from "@/server/mentoring";
import { ReviewButtons } from "./review-buttons";

export const metadata: Metadata = { title: "Mentors" };

const TABS = [
  { status: "pending", label: "Waiting for review", short: "Waiting" },
  { status: "approved", label: "Approved", short: undefined },
  { status: "rejected", label: "Declined", short: undefined },
] as const;
type Status = (typeof TABS)[number]["status"];

/** A sign-up waiting longer than this gets the warning tone. */
const LONG_WAIT_DAYS = 3;

export default function OrganizerMentorsPage({ searchParams }: PageProps<"/organizer/mentors">) {
  return (
    <>
      <PageHeader title="Mentors" description="Approve new mentors before they can see and respond to requests." />
      <Suspense fallback={<PageSkeleton />}>
        <MentorList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const first = (name: string) => name.trim().split(/\s+/)[0] || name;
const listTopics = (labels: string[]) =>
  labels.length <= 2 ? labels.join(" or ") : `${labels.slice(0, 2).join(", ")} or ${labels.length - 2} more topics`;

/** O6: one card per mentor; Approve is the one primary, and a waiting sign-up says how long it has waited. */
async function MentorList({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireRole("organizer");
  const raw = (await searchParams).status;
  const status: Status = TABS.some((t) => t.status === raw) ? (raw as Status) : "pending";
  const [mentors, counts] = await Promise.all([listMentorsByStatus(user, status), mentorStatusCounts(user)]);
  const now = new Date();

  return (
    <>
      <TabsNav
        label="Filter mentors"
        active={status}
        items={TABS.map((t) => ({
          key: t.status,
          label: t.label,
          short: t.short,
          count: t.status === "rejected" && counts.rejected === 0 ? undefined : counts[t.status],
          href: t.status === "pending" ? "/organizer/mentors" : `/organizer/mentors?status=${t.status}`,
        }))}
      />
      {mentors.length === 0 ? (
        <EmptyState icon={<UserCheck />} title={status === "pending" ? "No one is waiting" : "Nobody here yet"}>
          {status === "pending" ? "New mentor sign-ups will appear here for review." : null}
        </EmptyState>
      ) : (
        <ul className="space-y-4">
          {mentors.map((m) => {
            const name = first(m.user.name);
            const waitedDays = (now.getTime() - m.createdAt.getTime()) / 86_400_000;
            return (
              <li key={m.userId} className="space-y-4 rounded-lg border bg-card p-4 sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <PersonAvatar name={m.user.name} email={m.user.email} />
                    <div className="min-w-0 text-sm">
                      <p className="font-semibold">{m.user.name}</p>
                      <p className="text-muted-foreground">
                        {[m.university, m.user.email].filter(Boolean).join(" · ")} · applied{" "}
                        <LocalDate date={m.createdAt} /> (<TimeAgo date={m.createdAt} />)
                      </p>
                    </div>
                  </div>
                  <ReviewButtons mentorId={m.userId} firstName={name} current={m.status} />
                </div>
                {m.bio && <p className="text-base">“{m.bio}”</p>}
                <div className="flex flex-wrap gap-x-6 gap-y-4">
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-muted-foreground">Can help with</p>
                    <div className="flex flex-wrap gap-1.5">
                      {m.topics.length ? (
                        m.topics.map((t) => <Badge key={t.label}>{t.label}</Badge>)
                      ) : (
                        <span className="text-sm text-muted-foreground">No topics chosen yet</span>
                      )}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-muted-foreground">Capacity</p>
                    <p className="text-sm">
                      Up to {m.capacity} {m.capacity === 1 ? "student" : "students"}
                    </p>
                  </div>
                </div>
                {m.status === "pending" && (
                  <p
                    className={cn(
                      "flex w-fit items-start gap-2 rounded-md px-3 py-2.5 text-sm",
                      waitedDays >= LONG_WAIT_DAYS ? "bg-warning-tint text-warning" : "bg-muted text-muted-foreground",
                    )}
                  >
                    <Clock className="mt-0.5 size-4 shrink-0" />
                    <span>
                      Waiting {formatWaited(m.createdAt, now)}.
                      {m.topics.length > 0 &&
                        ` Students asking about ${listTopics(m.topics.map((t) => t.label))} would see ${name} once approved.`}
                    </span>
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
