import { ArrowLeft, Check, ChevronRight, Clock, ExternalLink, Pencil } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DeadlinePassedBadge, DeadlineText, LocalDate, TimeAgo } from "@/components/local-time";
import { PageSkeleton } from "@/components/page";
import { PersonAvatar } from "@/components/person-avatar";
import { RequestDetails } from "@/components/request-details";
import { FORMAT_LABELS } from "@/components/status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/dal";
import { cn } from "@/lib/utils";
import { ActionError } from "@/server/errors";
import { getMyRequest, type StudentRequest } from "@/server/requests";
import { CancelRequestButton } from "./cancel-request-button";

export const metadata: Metadata = { title: "Request" };

export default function StudentRequestPage({ params }: PageProps<"/student/requests/[id]">) {
  return (
    <div className="mx-auto max-w-3xl">
      <Suspense fallback={<PageSkeleton rows={2} />}>
        <StudentRequest params={params} />
      </Suspense>
    </div>
  );
}

/**
 * S4 (new): the student's own request. Shows who offered, what happens next and
 * lets them edit or cancel it while it's open (audit #8).
 */
async function StudentRequest({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireRole("student");
  const request = await getMyRequest(user, id).catch((e) => {
    if (e instanceof ActionError && e.code === "not_found") notFound();
    throw e;
  });
  const offers = request.responses;
  const isOpen = request.status === "open";
  const match = request.match && request.match.status !== "cancelled" ? request.match : null;

  return (
    <div className="space-y-5">
      <Link
        href="/student"
        className="-my-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        My requests
      </Link>

      <header className="space-y-2.5">
        <div className="flex flex-wrap gap-1.5">
          {match ? (
            <Badge variant="success">{match.status === "completed" ? "Completed" : "Matched"}</Badge>
          ) : request.status === "cancelled" ? (
            <Badge>Cancelled</Badge>
          ) : offers.length > 0 ? (
            <Badge variant="success">
              {offers.length} offer{offers.length === 1 ? "" : "s"}
            </Badge>
          ) : (
            <Badge>No offers yet</Badge>
          )}
          {isOpen && <DeadlinePassedBadge deadline={request.deadline} />}
          <Badge>{request.topic.label}</Badge>
        </div>
        <h1 className="font-heading text-2xl font-semibold text-balance">{request.title}</h1>
        {request.deadline && (
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Clock aria-hidden className="size-4 shrink-0" />
            <DeadlineText deadline={request.deadline} card />
          </p>
        )}
      </header>

      {request.status !== "cancelled" && <NextSteps request={request} />}

      {offers.length > 0 && (
        <section className="space-y-3 rounded-lg border bg-card p-4 sm:p-6">
          <h2 className="font-heading text-lg font-semibold">Who offered</h2>
          <ul className="space-y-4">
            {offers.map((o) => (
              <li key={o.id} className="space-y-3">
                <div className="flex items-center gap-3">
                  <PersonAvatar name={o.mentor.name} />
                  <div className="min-w-0 text-sm">
                    <p className="font-semibold">{o.mentor.name}</p>
                    <p className="text-muted-foreground">
                      {[o.mentor.mentorProfile?.university, request.topic.label].filter(Boolean).join(" · ")} · offered{" "}
                      <TimeAgo date={o.createdAt} />
                    </p>
                  </div>
                </div>
                {o.note && <p className="rounded-md bg-muted py-2 pr-2 pl-3 text-sm">“{o.note}”</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <details className="group rounded-lg border bg-card">
        <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 sm:px-6 [&::-webkit-details-marker]:hidden">
          <span>
            <span className="block text-sm font-semibold">Request details</span>
            <span className="block text-sm text-muted-foreground">What you wrote, universities, how to meet</span>
          </span>
          <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-90" />
        </summary>
        <div className="border-t px-4 py-4 sm:px-6">
          <RequestDetails request={request} />
        </div>
      </details>

      {match && (
        <Button asChild size="lg" className="w-full sm:w-auto">
          <Link href={`/matches/${match.id}`}>
            <ExternalLink />
            Open your match
          </Link>
        </Button>
      )}

      {isOpen && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button asChild variant="secondary" size="lg" className="w-full sm:w-auto">
            <Link href={`/student/requests/${request.id}/edit`}>
              <Pencil />
              Edit request
            </Link>
          </Button>
          <CancelRequestButton id={request.id} />
        </div>
      )}
    </div>
  );
}

type Step = { title: string; detail: React.ReactNode; state: "done" | "current" | "todo" };

function steps(request: StudentRequest): Step[] {
  const offers = request.responses;
  const match = request.match && request.match.status !== "cancelled" ? request.match : null;
  const meet = `By ${FORMAT_LABELS[request.format].toLowerCase()}`;
  return [
    { title: "You posted it", detail: <LocalDate date={request.createdAt} />, state: "done" },
    offers.length > 0
      ? {
          title: offers.length === 1 ? "A mentor offered to help" : `${offers.length} mentors offered to help`,
          detail: (
            <>
              {offers[0].mentor.name}
              {offers.length > 1 && ` and ${offers.length - 1} more`} · <TimeAgo date={offers[0].createdAt} />
            </>
          ),
          state: "done",
        }
      : match
        ? { title: "A mentor was found", detail: `${request.topic.label} mentor`, state: "done" }
        : {
            title: "Mentors offer to help",
            detail: `Mentors who know ${request.topic.label} can see it`,
            state: "current",
          },
    match
      ? { title: `You’re matched with ${match.mentor.name}`, detail: "You both got each other’s contact details", state: "done" }
      : {
          title: "The organizer picks your mentor",
          detail: "Usually within a day of the first offer",
          state: offers.length > 0 ? "current" : "todo",
        },
    {
      title: match?.status === "completed" ? "You met" : "You meet",
      detail: meet,
      state: match?.status === "completed" ? "done" : match ? "current" : "todo",
    },
  ];
}

function NextSteps({ request }: { request: StudentRequest }) {
  return (
    <section className="rounded-lg border bg-card p-4 sm:p-6">
      <h2 className="font-heading text-lg font-semibold">What happens next</h2>
      <ol>
        {steps(request).map((s) => (
          <li key={s.title} className="flex items-start gap-3 pt-3" aria-current={s.state === "current" ? "step" : undefined}>
            <span
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded-full",
                s.state === "done" && "bg-success text-white",
                s.state === "current" && "border-2 border-primary bg-secondary",
                s.state === "todo" && "border border-input bg-card",
              )}
            >
              {s.state === "done" && <Check className="size-3.5" strokeWidth={3} />}
              <span className="sr-only">{s.state === "done" ? "Done:" : s.state === "current" ? "Now:" : "Later:"}</span>
            </span>
            <div className={cn("text-sm", s.state === "todo" && "text-muted-foreground")}>
              <p className="font-semibold">{s.title}</p>
              <p className="text-muted-foreground">{s.detail}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
