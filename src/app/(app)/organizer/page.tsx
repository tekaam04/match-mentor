import { AlertCircle, CheckCircle2, Clock, Download, UserCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Greeting, LocalDate } from "@/components/local-time";
import { PageHeader, PageSkeleton } from "@/components/page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { CurrentUser } from "@/lib/dal";
import { requireRole } from "@/lib/dal";
import { formatDuration, formatPercent } from "@/lib/stats";
import { cn } from "@/lib/utils";
import { analyticsEnabled, getTopicBreakdown } from "@/server/analytics";
import { getAttentionItems, getDashboardMetrics, getTopicsWithoutFreeMentor, STALE_AFTER_DAYS } from "@/server/metrics";

export const metadata: Metadata = { title: "Overview" };

export default function OrganizerHome() {
  return (
    <Suspense fallback={<PageSkeleton rows={3} />}>
      <OrganizerHomeContent />
    </Suspense>
  );
}

/**
 * O1: what needs the organizer first ("Needs you now", one primary action), then
 * four headline numbers. The rest of the pilot numbers sit below (audit #6, #5).
 */
async function OrganizerHomeContent() {
  const user = await requireRole("organizer");
  const now = new Date();
  const [m, attention, uncovered] = await Promise.all([
    getDashboardMetrics(user, now),
    getAttentionItems(user, now),
    getTopicsWithoutFreeMentor(user),
  ]);
  const finished = m.completedMatches + m.endedMatches + m.staleMatches;
  const utilization = m.mentorUtilization ?? 0;

  const todo: Todo[] = [];
  if (m.openRequests > 0) {
    const waited = attention.waitingRequests.length;
    todo.push({
      icon: <AlertCircle />,
      tone: "warning",
      title: `${m.openRequests} request${m.openRequests === 1 ? " needs" : "s need"} a match`,
      detail: [
        m.openWithoutOffers > 0 && `${m.openWithoutOffers} with no offers yet`,
        waited > 0 && `${waited} waiting 3+ days`,
      ]
        .filter(Boolean)
        .join(" · ") || "Mentors have offered on all of them",
      href: "/organizer/requests",
      action: "Review requests",
    });
  }
  if (m.pendingMentors > 0) {
    todo.push({
      icon: <UserCheck />,
      tone: "primary",
      title: `${m.pendingMentors} mentor${m.pendingMentors === 1 ? "" : "s"} waiting for approval`,
      detail: "Approve them so they can start helping",
      href: "/organizer/mentors",
      action: "Review",
    });
  }
  if (attention.staleMatches.length > 0) {
    const [first] = attention.staleMatches;
    const n = attention.staleMatches.length;
    todo.push({
      icon: <Clock />,
      tone: "neutral",
      title: `${n} match${n === 1 ? " has" : "es have"} had no update for ${STALE_AFTER_DAYS}+ days`,
      detail: `${first.request.student.name.split(" ")[0]} & ${first.mentor.name.split(" ")[0]} · ${first.request.title}`,
      href: n === 1 ? `/matches/${first.id}` : "/organizer/requests?tab=active",
      action: "Check in",
    });
  }

  const headline = [
    {
      label: "Open requests",
      value: m.openRequests,
      note: m.openWithoutOffers ? `${m.openWithoutOffers} with no offers yet` : "All have offers",
      href: "/organizer/requests",
    },
    {
      label: "Active matches",
      value: m.activeMatches,
      note: m.staleMatches ? `${m.staleMatches} quiet for ${STALE_AFTER_DAYS}+ days` : "None are quiet",
      href: "/organizer/requests?tab=active",
    },
    {
      label: "Median time to match",
      value: formatDuration(m.medianDaysToMatch),
      note: "From posted to matched",
    },
    {
      label: "Approved mentors",
      value: m.approvedMentors,
      note: `${formatPercent(m.mentorUtilization)} of their spots in use`,
      href: "/organizer/mentors?status=approved",
    },
  ];

  const more = [
    {
      label: "Match completion rate",
      value: formatPercent(m.completionRate),
      note: finished ? `${m.completedMatches} of ${finished} finished matches` : "No finished matches yet",
    },
    { label: "Time to complete", value: formatDuration(m.medianDaysToComplete), note: "Median, matched to completed" },
    {
      label: "Student rating",
      value: m.averageRating === null ? "—" : `${m.averageRating.toFixed(1)} / 5`,
      note: `${m.ratingCount} rating${m.ratingCount === 1 ? "" : "s"}`,
    },
    { label: "Students", value: m.students, note: "Signed up", href: "/organizer/people?role=student" },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        title={<Greeting name={user.name.split(" ")[0]} />}
        description={
          <>
            <LocalDate date={now} /> ·{" "}
            {todo.length === 0 ? "nothing needs you right now" : `${todo.length} thing${todo.length === 1 ? "" : "s"} need you`}
          </>
        }
      />

      <section aria-labelledby="needs-you" className="-mt-2">
        <h2 id="needs-you" className="sr-only">
          Needs you now
        </h2>
        {todo.length === 0 ? (
          <p className="flex items-center gap-3 rounded-lg border bg-card p-5 text-sm">
            <CheckCircle2 className="size-5 text-success" />
            Every request has a mentor and every match is moving. Nice.
          </p>
        ) : (
          <ul className="divide-y rounded-lg border bg-card px-4 py-2 sm:px-6">
            {todo.map((t, i) => (
              <li key={t.title} className="flex flex-wrap items-center gap-4 py-4">
                <span
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-full [&_svg]:size-5",
                    t.tone === "warning" && "bg-warning-tint text-warning",
                    t.tone === "primary" && "bg-secondary text-secondary-foreground",
                    t.tone === "neutral" && "bg-muted text-muted-foreground",
                  )}
                >
                  {t.icon}
                </span>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="font-semibold">{t.title}</p>
                  <p className="text-muted-foreground">{t.detail}</p>
                </div>
                <Button asChild variant={i === 0 ? "primary" : "secondary"} className="w-full sm:w-auto">
                  <Link href={t.href}>{t.action}</Link>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="numbers">
        <h2 id="numbers" className="sr-only">
          Headline numbers
        </h2>
        <NumberGrid items={headline} />
      </section>

      {uncovered.length > 0 && (
        <section aria-labelledby="uncovered" className="flex flex-wrap items-start gap-3 rounded-lg border bg-card p-5 sm:p-6">
          <div className="min-w-60 flex-1 space-y-1">
            <h2 id="uncovered" className="font-heading text-lg font-semibold">
              Topics with no free mentor
            </h2>
            <p className="text-sm text-muted-foreground">Invite mentors for these before requests come in.</p>
          </div>
          <Button asChild variant="secondary" className="order-last w-full sm:order-none sm:w-auto">
            <Link href="/organizer/people">Invite mentors</Link>
          </Button>
          <ul className="flex basis-full flex-wrap gap-2">
            {uncovered.map((t) => (
              <li key={t.id}>
                <Badge variant="warning">{t.label}</Badge>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="more" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 id="more" className="font-heading text-lg font-semibold">
              Pilot numbers
            </h2>
            <p className="text-sm text-muted-foreground">Outcomes so far, for reports.</p>
          </div>
          {analyticsEnabled() && (
            <Button asChild variant="secondary">
              <a href="/organizer/export" download>
                <Download />
                Export CSV
              </a>
            </Button>
          )}
        </div>
        <NumberGrid items={more} />
        <div className="space-y-2 rounded-lg border bg-card p-5">
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-semibold">Mentor capacity in use</span>
            <span className="text-muted-foreground tabular-nums">{formatPercent(m.mentorUtilization)}</span>
          </div>
          <div
            className="h-2.5 overflow-hidden rounded-full bg-muted"
            role="meter"
            aria-label="Mentor capacity in use"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(utilization * 100)}
          >
            <div
              className={cn("h-full rounded-full", utilization >= 0.85 ? "bg-warning" : "bg-muted-foreground")}
              style={{ width: `${Math.min(100, utilization * 100)}%` }}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            {utilization >= 0.85
              ? "Mentors are nearly full. Invite more mentors or ask current ones to raise their limit."
              : "Active matches compared with how many students approved mentors said they can take."}
          </p>
        </div>
        {analyticsEnabled() && (
          <Suspense fallback={<Skeleton className="h-48 w-full rounded-lg" />}>
            <TopicBreakdownCard user={user} now={now} />
          </Suspense>
        )}
      </section>
    </div>
  );
}

type Todo = {
  icon: React.ReactNode;
  tone: "warning" | "primary" | "neutral";
  title: string;
  detail: string;
  href: string;
  action: string;
};

function NumberGrid({ items }: { items: { label: string; value: React.ReactNode; note: string; href?: string }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {items.map((s) => (
        <div key={s.label} className="relative space-y-1 rounded-lg border bg-card px-4 py-4 sm:px-6 sm:py-5">
          {s.href && <Link href={s.href} className="absolute inset-0 rounded-lg" aria-label={s.label} />}
          <dt className="text-sm text-muted-foreground">{s.label}</dt>
          <dd className="font-heading text-2xl font-semibold tabular-nums">{s.value}</dd>
          <p className="text-xs text-muted-foreground">{s.note}</p>
        </div>
      ))}
    </dl>
  );
}

/** Per-topic results from the Python analytics service. Hidden if the service doesn't answer. */
async function TopicBreakdownCard({ user, now }: { user: CurrentUser; now: Date }) {
  const breakdown = await getTopicBreakdown(user, now);
  if (!breakdown || breakdown.byTopic.length === 0) return null;

  return (
    <section aria-labelledby="by-topic" className="space-y-3">
      <h3 id="by-topic" className="text-sm font-semibold text-muted-foreground">
        By topic
      </h3>
      <div className="rounded-lg border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b text-left text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Topic
                </th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">
                  Requests
                </th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">
                  Waiting
                </th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">
                  Active
                </th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">
                  Completed
                </th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">
                  Completion
                </th>
                <th scope="col" className="px-4 py-3 text-right font-semibold whitespace-nowrap">
                  Time to match
                </th>
              </tr>
            </thead>
            <tbody className="divide-y tabular-nums">
              {breakdown.byTopic.map((t) => (
                <tr key={t.topic}>
                  <th scope="row" className="px-4 py-3 text-left font-semibold">
                    {t.topic}
                  </th>
                  <td className="px-4 py-3 text-right">{t.requests}</td>
                  <td className={cn("px-4 py-3 text-right", t.waiting > 0 && "font-semibold")}>{t.waiting}</td>
                  <td className="px-4 py-3 text-right">{t.active + t.stale}</td>
                  <td className="px-4 py-3 text-right">{t.completed}</td>
                  <td className="px-4 py-3 text-right">{formatPercent(t.completionRate)}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {formatDuration(t.medianHoursToMatch === null ? null : t.medianHoursToMatch / 24)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
