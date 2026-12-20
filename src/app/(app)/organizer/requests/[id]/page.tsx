import { ArrowLeft, Check, CheckCircle2, ExternalLink, Mail, Star } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DeadlinePassedBadge, DeadlineText, LocalDate, TimeAgo, UrgencyBadge } from "@/components/local-time";
import { MatchTimeline } from "@/components/match-timeline";
import { PageSkeleton } from "@/components/page";
import { PersonAvatar } from "@/components/person-avatar";
import { FORMAT_LABELS, StatusBadge } from "@/components/status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/dal";
import { ActionError } from "@/server/errors";
import { getRequestForOrganizer, suggestMentors, type Suggestion } from "@/server/matching";
import { CancelMatchButton, MatchButton, ReassignButton } from "./match-controls";

export const metadata: Metadata = { title: "Request" };

export default function OrganizerRequestPage({ params }: PageProps<"/organizer/requests/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton rows={2} />}>
      <OrganizerRequest params={params} />
    </Suspense>
  );
}

type Request = Awaited<ReturnType<typeof getRequestForOrganizer>>;

/**
 * O3: the organizer's matching screen. The decision is the focal point: the best
 * mentor first, with reasons and the one primary button, then the other options.
 * Request details sit to the side on desktop and below on a phone (audit #1).
 */
async function OrganizerRequest({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireRole("organizer");
  const request = await getRequestForOrganizer(user, id).catch((e) => {
    if (e instanceof ActionError && e.code === "not_found") notFound();
    throw e;
  });
  const match = request.match;
  const activeMatch = match?.status === "active" ? match : null;
  const canMatch = request.status === "open";
  const suggestions = canMatch || activeMatch ? await suggestMentors(user, id) : [];
  const offers = request.responses.filter((r) => r.kind === "interested");
  const passed = request.responses.length - offers.length;
  const offeredAt = new Map(offers.map((r) => [r.mentorId, r.createdAt]));

  const [best, ...others] = canMatch ? suggestions.filter((s) => s.remaining > 0) : [];
  const full = canMatch ? suggestions.filter((s) => s.remaining === 0) : [];

  return (
    <div className="space-y-6">
      <Link
        href="/organizer/requests"
        className="-my-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        All requests
      </Link>

      <header className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {canMatch ? <Badge variant="warning">Needs a match</Badge> : <StatusBadge status={request.status} />}
          <UrgencyBadge urgency={request.urgency} deadline={request.deadline} withCountdown />
          <DeadlinePassedBadge deadline={request.deadline} />
          <Badge>{request.topic.label}</Badge>
        </div>
        <h1 className="font-heading text-2xl font-semibold text-balance">{request.title}</h1>
        <p className="text-sm text-muted-foreground">
          Posted by {request.student.name} · <LocalDate date={request.createdAt} /> ·{" "}
          {offers.length === 0
            ? "No offers yet"
            : `${offers.length} mentor${offers.length === 1 ? "" : "s"} offered to help`}
        </p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_25rem]">
        <div className="min-w-0 space-y-4">
          {activeMatch && (
            <section className="flex flex-col gap-4 rounded-lg border border-success/40 bg-success-tint p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" />
                <div>
                  <p className="font-semibold">Matched with {activeMatch.mentor.name}</p>
                  <p className="text-sm text-success-foreground">
                    Since <LocalDate date={activeMatch.matchedAt} /> ·{" "}
                    <a href={`mailto:${activeMatch.mentor.email}`} className="underline-offset-4 hover:underline">
                      {activeMatch.mentor.email}
                    </a>
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button asChild>
                  <Link href={`/matches/${activeMatch.id}`}>
                    <ExternalLink />
                    Open match
                  </Link>
                </Button>
                <CancelMatchButton matchId={activeMatch.id} />
              </div>
            </section>
          )}

          {canMatch && (
            <>
              <div className="space-y-1">
                <h2 className="font-heading text-lg font-semibold">Choose a mentor</h2>
                <p className="text-sm text-muted-foreground">
                  Ranked by who offered, topic fit and how many students they already have.
                  {passed > 0 && ` ${passed} mentor${passed === 1 ? "" : "s"} passed and ${passed === 1 ? "is" : "are"} hidden.`}
                </p>
              </div>

              {best ? (
                <BestMatch s={best} request={request} offeredAt={offeredAt.get(best.mentorId)} />
              ) : (
                <NoMentors />
              )}

              {(others.length > 0 || full.length > 0) && (
                <>
                  <h3 className="pt-2 text-sm font-semibold text-muted-foreground">Other options</h3>
                  <ul className="divide-y rounded-lg border bg-card">
                    {[...others, ...full].slice(0, 8).map((s) => (
                      <MentorRow key={s.mentorId} s={s}>
                        <MatchButton
                          requestId={request.id}
                          mentorId={s.mentorId}
                          mentorName={s.name}
                          studentName={request.student.name}
                          disabled={s.remaining === 0}
                        />
                      </MentorRow>
                    ))}
                  </ul>
                </>
              )}
            </>
          )}

          {activeMatch && (
            <>
              <div className="space-y-1 pt-2">
                <h2 className="font-heading text-lg font-semibold">Move to another mentor</h2>
                <p className="text-sm text-muted-foreground">If this pair isn’t working, move the student to someone else.</p>
              </div>
              {suggestions.length === 0 ? (
                <NoMentors />
              ) : (
                <ul className="divide-y rounded-lg border bg-card">
                  {suggestions.slice(0, 8).map((s) => (
                    <MentorRow key={s.mentorId} s={s}>
                      <ReassignButton
                        matchId={activeMatch.id}
                        mentorId={s.mentorId}
                        mentorName={s.name}
                        currentMentorName={activeMatch.mentor.name}
                        disabled={s.remaining === 0}
                      />
                    </MentorRow>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>

        <aside className="space-y-4">
          <RequestCard request={request} />
          <section className="space-y-4 rounded-lg border bg-card p-6">
            <h2 className="font-heading text-lg font-semibold">Student</h2>
            <div className="flex items-center gap-3">
              <PersonAvatar name={request.student.name} email={request.student.email} />
              <div className="min-w-0 text-sm">
                <p className="font-semibold">{request.student.name}</p>
                <a
                  href={`mailto:${request.student.email}`}
                  className="inline-flex max-w-full items-center gap-1.5 truncate text-secondary-foreground underline-offset-4 hover:underline"
                >
                  <Mail className="size-4 shrink-0" />
                  {request.student.email}
                </a>
              </div>
            </div>
            {request.student.studentProfile?.bio && <p className="text-sm">{request.student.studentProfile.bio}</p>}
          </section>
          {match && match.events.length > 0 && (
            <section className="space-y-4 rounded-lg border bg-card p-6">
              <h2 className="font-heading text-lg font-semibold">History</h2>
              <MatchTimeline events={match.events} />
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

/** Why this mentor fits, written as checks the organizer can scan. */
function reasons(s: Suggestion, topic: string) {
  const list: string[] = [];
  if (s.topicMatch) list.push(`Knows ${topic}`);
  list.push(
    s.activeMatches === 0
      ? "No active matches right now"
      : `${s.activeMatches} active match${s.activeMatches === 1 ? "" : "es"}, ${s.remaining} free spot${s.remaining === 1 ? "" : "s"}`,
  );
  if (s.university) list.push(`Studies at ${s.university}`);
  return list;
}

function BestMatch({ s, request, offeredAt }: { s: Suggestion; request: Request; offeredAt?: Date }) {
  return (
    <section
      aria-labelledby="best-match"
      className="space-y-5 rounded-lg border-2 border-primary bg-card p-4 sm:px-6 sm:pt-5 sm:pb-6"
    >
      <p id="best-match" className="flex items-center gap-1.5 text-sm font-semibold text-secondary-foreground">
        <Star className="size-4" />
        Best match
      </p>
      <div className="flex items-center gap-3.5">
        <PersonAvatar name={s.name} />
        <div className="min-w-0">
          <p className="font-heading text-lg font-semibold">{s.name}</p>
          {s.interested ? (
            <p className="flex items-center gap-1.5 text-sm text-success">
              <Check className="size-4 shrink-0" />
              <span>
                Offered to help{offeredAt && <> · <TimeAgo date={offeredAt} /></>}
              </span>
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">Hasn’t seen this request yet</p>
          )}
        </div>
      </div>
      <ul className="space-y-2 text-sm">
        {reasons(s, request.topic.label).map((r) => (
          <li key={r} className="flex items-start gap-2">
            <Check className="mt-0.5 size-4 shrink-0 text-success" />
            {r}
          </li>
        ))}
      </ul>
      {s.note && <p className="rounded-lg bg-muted p-3 text-sm">“{s.note}”</p>}
      <MatchButton
        best
        requestId={request.id}
        mentorId={s.mentorId}
        mentorName={s.name}
        studentName={request.student.name}
      />
    </section>
  );
}

function MentorRow({ s, children }: { s: Suggestion; children: React.ReactNode }) {
  const meta = [
    s.interested && "Offered",
    s.topicMatch && "Knows this topic",
    s.remaining === 0 ? "No free spots" : `${s.activeMatches} active match${s.activeMatches === 1 ? "" : "es"}`,
  ].filter(Boolean);
  return (
    <li className="flex items-center gap-3.5 px-4 py-3 sm:px-6 sm:py-4">
      <PersonAvatar name={s.name} />
      <div className="min-w-0 flex-1 text-sm">
        <p className="truncate font-semibold">{s.name}</p>
        <p className="text-muted-foreground">{meta.join(" · ")}</p>
      </div>
      {children}
    </li>
  );
}

function NoMentors() {
  return (
    <p className="rounded-lg border bg-card p-5 text-sm text-muted-foreground">
      No approved mentors have a free spot.{" "}
      <Link href="/organizer/mentors" className="font-semibold text-secondary-foreground underline-offset-4 hover:underline">
        Review pending mentors
      </Link>
    </p>
  );
}

function RequestCard({ request }: { request: Request }) {
  const rows: { label: string; value: React.ReactNode }[] = [
    { label: "Details", value: <span className="whitespace-pre-line">{request.description}</span> },
    {
      label: "Universities",
      value: request.targetUniversities.length ? request.targetUniversities.join(", ") : "Not given",
    },
    { label: "Deadline", value: request.deadline ? <DeadlineText deadline={request.deadline} withDate /> : "No fixed deadline" },
    { label: "How to meet", value: FORMAT_LABELS[request.format] },
  ];
  if (request.availability) rows.push({ label: "Free", value: request.availability });

  return (
    <section className="space-y-4 rounded-lg border bg-card p-6">
      <h2 className="font-heading text-lg font-semibold">Request</h2>
      <dl className="space-y-4">
        {rows.map((r) => (
          <div key={r.label} className="space-y-1">
            <dt className="text-xs font-semibold text-muted-foreground">{r.label}</dt>
            <dd>{r.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
