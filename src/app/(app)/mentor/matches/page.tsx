import { ChevronRight, HeartHandshake, Mail } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ConfirmAction } from "@/components/confirm-action";
import { EmptyState, PageHeader, PageSkeleton } from "@/components/page";
import { LocalDate } from "@/components/local-time";
import { PersonAvatar } from "@/components/person-avatar";
import { FORMAT_LABELS } from "@/components/status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/dal";
import { listMyMatches } from "@/server/matching";
import { completeMatchAction } from "../../matches/actions";

export const metadata: Metadata = { title: "My matches" };

export default function MentorMatchesPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="My matches" description="Students you're helping now." />
      <Suspense fallback={<PageSkeleton />}>
        <Matches />
      </Suspense>
    </div>
  );
}

type MyMatch = Awaited<ReturnType<typeof listMyMatches>>[number];

const first = (name: string) => name.trim().split(/\s+/)[0] || name;
/** The mentor is asked to get in touch within two days of the match. */
const contactBy = (matchedAt: Date) => new Date(matchedAt.getTime() + 2 * 86_400_000);

/** M3: each active match says who, what to do next and by when; past matches fold into one row. */
async function Matches() {
  const user = await requireRole("mentor");
  const matches = await listMyMatches(user);
  const active = matches.filter((m) => m.status === "active");
  const past = matches.filter((m) => m.status !== "active");

  if (matches.length === 0) {
    return (
      <EmptyState
        icon={<HeartHandshake />}
        title="No matches yet"
        action={
          <Button asChild>
            <Link href="/mentor">Browse open requests</Link>
          </Button>
        }
      >
        Offer to help with a request, and an organizer will match you with the student.
      </EmptyState>
    );
  }

  return (
    <div className="space-y-5">
      {active.length === 0 && (
        <p className="rounded-lg border bg-card p-4 text-sm text-muted-foreground">
          No one right now.{" "}
          <Link href="/mentor" className="font-semibold text-secondary-foreground underline-offset-4 hover:underline">
            Browse open requests
          </Link>
        </p>
      )}
      {active.length > 0 && (
        <ul className="space-y-4">
          {active.map((m) => (
            <li key={m.id}>
              <ActiveMatch match={m} />
            </li>
          ))}
        </ul>
      )}
      {past.length > 0 && <PastMatches matches={past} />}
    </div>
  );
}

function ActiveMatch({ match }: { match: MyMatch }) {
  const { request } = match;
  const student = request.student;
  const s = first(student.name);
  const prefers = [FORMAT_LABELS[request.format].toLowerCase(), request.availability].filter(Boolean).join(", ");

  return (
    <article className="space-y-3.5 rounded-lg border bg-card p-4 sm:p-6">
      <div className="flex flex-wrap gap-1.5">
        <Badge variant="success">Active</Badge>
        <Badge>{request.topic.label}</Badge>
      </div>
      <h2 className="font-heading text-lg font-semibold">
        <Link href={`/matches/${match.id}`} className="hover:underline underline-offset-4">
          {request.title}
        </Link>
      </h2>
      <div className="flex items-center gap-3">
        <PersonAvatar name={student.name} email={student.email} />
        <div className="min-w-0 text-sm">
          <p className="font-semibold">{student.name}</p>
          <p className="text-muted-foreground">
            Matched <LocalDate date={match.matchedAt} withTime />
          </p>
        </div>
      </div>
      <div className="space-y-1.5 rounded-md bg-secondary px-3 py-2.5 text-sm text-secondary-foreground">
        <p className="font-semibold">
          Next: contact {s} by <LocalDate date={contactBy(match.matchedAt)} />
        </p>
        <p>
          {s} prefers {prefers}.
        </p>
      </div>
      <a
        href={`mailto:${student.email}`}
        className="-my-2 inline-flex min-h-11 max-w-full items-center gap-1.5 truncate text-sm underline-offset-4 hover:underline"
      >
        <Mail className="size-4 shrink-0" />
        {student.email}
      </a>
      <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
        <Button asChild variant="ghost" className="max-sm:order-last">
          <Link href={`/matches/${match.id}`}>Open match</Link>
        </Button>
        <ConfirmAction
          action={completeMatchAction.bind(null, match.id)}
          trigger="Mark complete"
          triggerVariant="secondary"
          triggerSize="lg"
          triggerClassName="w-full sm:w-auto"
          title="Mark this match complete?"
          description={`Do this once you've helped ${s} with this request. They'll be asked for quick feedback.`}
          confirmLabel="Mark complete"
        />
      </div>
    </article>
  );
}

function PastMatches({ matches }: { matches: MyMatch[] }) {
  const earliest = matches.reduce((a, m) => (m.matchedAt < a ? m.matchedAt : a), matches[0].matchedAt);
  const students = new Set(matches.map((m) => m.request.student.email)).size;

  return (
    <details className="group rounded-lg border bg-card">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 py-4 pr-3 pl-4 [&::-webkit-details-marker]:hidden">
        <div className="min-w-0 flex-1 text-sm">
          <p className="font-semibold">Past matches</p>
          <p className="text-muted-foreground">
            {students} {students === 1 ? "student" : "students"} helped since{" "}
            <LocalDate date={earliest} />
          </p>
        </div>
        <ChevronRight className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-90" />
      </summary>
      <ul className="border-t">
        {matches.map((m) => (
          <li key={m.id} className="border-b last:border-b-0">
            <Link
              href={`/matches/${m.id}`}
              className="flex min-h-11 items-center gap-3 px-4 py-3 text-sm hover:bg-muted"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{m.request.title}</p>
                <p className="text-muted-foreground">
                  {m.request.student.name} · {m.status === "completed" ? "Completed" : "Ended"}
                </p>
              </div>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}
