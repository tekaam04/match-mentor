import { ArrowLeft, Check, Mail, MessageSquareHeart, Star } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ConfirmAction } from "@/components/confirm-action";
import { MatchTimeline } from "@/components/match-timeline";
import { PageSkeleton } from "@/components/page";
import { PersonAvatar } from "@/components/person-avatar";
import { RequestDetails } from "@/components/request-details";
import { LocalDate } from "@/components/local-time";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/dal";
import { cn } from "@/lib/utils";
import { ActionError } from "@/server/errors";
import { getMatch, type MatchDetail } from "@/server/matching";
import { completeMatchAction } from "../actions";
import { FeedbackForm } from "./feedback-form";

export const metadata: Metadata = { title: "Match" };

export default function MatchPage({ params }: PageProps<"/matches/[id]">) {
  return (
    <div className="mx-auto max-w-5xl">
      <Suspense fallback={<PageSkeleton rows={2} />}>
        <Match params={params} />
      </Suspense>
    </div>
  );
}

const STATUS = {
  active: { label: "Active match", tone: "success" },
  completed: { label: "Completed", tone: "neutral" },
  cancelled: { label: "Ended", tone: "neutral" },
} as const;

const BACK = {
  student: { href: "/student", label: "My requests" },
  mentor: { href: "/mentor/matches", label: "My matches" },
  organizer: { href: "/organizer/requests?tab=active", label: "Matched requests" },
} as const;

type Role = "student" | "mentor" | "organizer";

/** O5: the match page for all three roles. What happens next comes first; the people sit to the side. */
async function Match({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireRole("student", "mentor", "organizer");
  const { match, role } = await getMatch(user, id).catch((e) => {
    if (e instanceof ActionError && e.code === "not_found") notFound();
    throw e;
  });
  const { request, mentor } = match;
  const student = request.student;
  const active = match.status === "active";
  const status = STATUS[match.status];

  return (
    <div className="space-y-6">
      <Link
        href={BACK[role].href}
        className="-my-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        {BACK[role].label}
      </Link>
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="space-y-2.5">
          <div className="flex flex-wrap gap-1.5">
            <Badge variant={status.tone}>{status.label}</Badge>
            <Badge>{request.topic.label}</Badge>
          </div>
          <h1 className="font-heading text-2xl font-semibold text-balance">{request.title}</h1>
          <p className="text-sm text-muted-foreground">
            {student.name} with {mentor.name} · matched <LocalDate date={match.matchedAt} withTime />
          </p>
        </div>
        {active && (
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
            {role === "organizer" && (
              <Button asChild variant="ghost">
                <Link href={`/organizer/requests/${request.id}`}>Move to another mentor</Link>
              </Button>
            )}
            <ConfirmAction
              action={completeMatchAction.bind(null, match.id)}
              trigger="Mark complete"
              triggerVariant="secondary"
              triggerClassName="w-full sm:w-auto"
              title="Mark this match complete?"
              description={
                role === "mentor"
                  ? "Do this once you've helped with this request. The student will be asked for quick feedback."
                  : "Do this once you've got the help you needed. You'll be asked for quick feedback."
              }
              confirmLabel="Mark complete"
            />
          </div>
        )}
      </header>

      <div className="grid items-start gap-5 lg:grid-cols-[1fr_20rem] lg:gap-6">
        <div className="min-w-0 space-y-5">
          {role === "student" && match.status === "completed" && !match.feedback && (
            <section className="space-y-4 rounded-lg border border-primary bg-card p-4 sm:p-6">
              <h2 className="flex items-center gap-2 font-heading text-lg font-semibold">
                <MessageSquareHeart className="size-5 text-secondary-foreground" />
                How did it go?
              </h2>
              <FeedbackForm matchId={match.id} mentorName={mentor.name.split(" ")[0]} />
            </section>
          )}
          {match.feedback && role !== "mentor" && <FeedbackSummary feedback={match.feedback} />}
          {active && <NextSteps role={role} match={match} />}
          <section className="space-y-4 rounded-lg border bg-card p-4 sm:p-6">
            <h2 className="font-heading text-lg font-semibold">The request</h2>
            <RequestDetails request={request} />
          </section>
          {role === "organizer" && (
            <section className="space-y-4 rounded-lg border bg-card p-4 sm:p-6">
              <h2 className="font-heading text-lg font-semibold">History</h2>
              <MatchTimeline events={match.events} />
            </section>
          )}
        </div>

        <div className="space-y-4 lg:sticky lg:top-24">
          {role !== "mentor" && (
            <PersonCard
              heading={role === "student" ? "Your mentor" : "Mentor"}
              name={mentor.name}
              email={mentor.email}
              sub={mentor.mentorProfile?.university}
              about={mentor.mentorProfile?.bio}
            />
          )}
          {role !== "student" && (
            <PersonCard
              heading={role === "mentor" ? "Your student" : "Student"}
              name={student.name}
              email={student.email}
              sub={
                student.studentProfile?.targetUniversities.length
                  ? `Applying to ${student.studentProfile.targetUniversities.join(", ")}`
                  : null
              }
            />
          )}
        </div>
      </div>
    </div>
  );
}

function PersonCard({
  heading,
  name,
  email,
  sub,
  about,
}: {
  heading: string;
  name: string;
  email: string;
  sub?: string | null;
  about?: string | null;
}) {
  return (
    <section className="space-y-4 rounded-lg border bg-card p-4 sm:p-6">
      <h2 className="font-heading text-lg font-semibold">{heading}</h2>
      <div className="flex items-center gap-3">
        <PersonAvatar name={name} email={email} />
        <div className="min-w-0 text-sm">
          <p className="font-semibold">{name}</p>
          {sub && <p className="text-muted-foreground">{sub}</p>}
        </div>
      </div>
      {about && <p className="text-sm text-muted-foreground">{about}</p>}
      <a
        href={`mailto:${email}`}
        className="inline-flex max-w-full items-center gap-1.5 truncate text-sm text-secondary-foreground underline-offset-4 hover:underline"
      >
        <Mail className="size-4 shrink-0" />
        {email}
      </a>
    </section>
  );
}

const first = (name: string) => name.trim().split(/\s+/)[0] || name;

/** Progress, not instructions: what has happened and what is due next, for whoever is looking. */
function NextSteps({ role, match }: { role: Role; match: MatchDetail }) {
  const s = first(match.request.student.name);
  const m = first(match.mentor.name);
  const organizer = match.events.find((e) => e.type === "created")?.actor?.name;
  const due = new Date(match.matchedAt.getTime() + 2 * 86_400_000);
  const contact =
    role === "mentor"
      ? { title: `Contact ${s}`, detail: `Email ${s} to introduce yourself and agree how to meet.` }
      : role === "student"
        ? { title: `${m} contacts you`, detail: `You can also write first. Share any drafts before you meet.` }
        : { title: `${m} contacts ${s}`, detail: "Not confirmed yet" };

  const steps = [
    {
      title: "Matched",
      detail: (
        <>
          <LocalDate date={match.matchedAt} withTime />
          {organizer && ` · by ${first(organizer)}`}
        </>
      ),
      state: "done" as const,
    },
    {
      title: contact.title,
      detail: (
        <>
          Due by <LocalDate date={due} /> · {contact.detail}
        </>
      ),
      state: "current" as const,
    },
    {
      title: role === "organizer" ? "Either of them marks it complete" : "Mark it complete",
      detail: role === "mentor" ? `When ${s} has what they need` : role === "student" ? "When you have what you need" : `When ${s} has what they need`,
      state: "todo" as const,
    },
  ];

  return (
    <section className="rounded-lg border bg-card p-4 sm:p-6">
      <h2 className="font-heading text-lg font-semibold">Next steps</h2>
      <ol>
        {steps.map((st) => (
          <li key={st.title} className="flex items-start gap-3 pt-3" aria-current={st.state === "current" ? "step" : undefined}>
            <span
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded-full",
                st.state === "done" && "bg-success text-white",
                st.state === "current" && "border-2 border-primary bg-secondary",
                st.state === "todo" && "border border-input bg-card",
              )}
            >
              {st.state === "done" && <Check className="size-3.5" strokeWidth={3} />}
              <span className="sr-only">{st.state === "done" ? "Done:" : st.state === "current" ? "Now:" : "Later:"}</span>
            </span>
            <div className={cn("text-sm", st.state === "todo" && "text-muted-foreground")}>
              <p className="font-semibold">{st.title}</p>
              <p className="text-muted-foreground">{st.detail}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function FeedbackSummary({ feedback }: { feedback: NonNullable<MatchDetail["feedback"]> }) {
  return (
    <section className="space-y-2 rounded-lg border bg-card p-4 sm:p-6">
      <h2 className="font-heading text-lg font-semibold">Feedback</h2>
      <div className="flex gap-0.5" aria-label={`${feedback.rating} out of 5 stars`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Star
            key={n}
            className={cn("size-5", n <= feedback.rating ? "fill-highlight text-highlight" : "text-muted-foreground/30")}
          />
        ))}
      </div>
      {feedback.comment && <p className="text-sm">{feedback.comment}</p>}
    </section>
  );
}
