import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, Clock } from "lucide-react";
import Link from "next/link";
import { DeadlineBadge } from "@/components/deadline-badge";
import { LocalDate } from "@/components/local-time";
import { PageSkeleton } from "@/components/page";
import { PersonAvatar } from "@/components/person-avatar";
import { RequestDetails } from "@/components/request-details";
import { StatusBadge } from "@/components/status";
import { Badge } from "@/components/ui/badge";
import { requireRole } from "@/lib/dal";
import { ActionError } from "@/server/errors";
import { activeMatchCount, getRequestForMentor } from "@/server/mentoring";
import { getMentorProfile } from "@/server/profiles";
import { ResponsePanel } from "./response-panel";

export const metadata: Metadata = { title: "Request" };

export default function MentorRequestPage({ params }: PageProps<"/mentor/requests/[id]">) {
  return (
    <div className="mx-auto max-w-5xl">
      <Suspense fallback={<PageSkeleton rows={2} />}>
        <MentorRequest params={params} />
      </Suspense>
    </div>
  );
}

async function MentorRequest({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireRole("mentor");
  const profile = await getMentorProfile(user.id);
  if (profile?.status !== "approved") redirect("/mentor");

  const [request, active] = await Promise.all([
    getRequestForMentor(user, id).catch((e) => {
      if (e instanceof ActionError && e.code === "not_found") notFound();
      throw e;
    }),
    activeMatchCount(user.id),
  ]);
  const student = request.student;

  const offers = request._count.responses;

  return (
    <div className="space-y-5">
      <Link
        href="/mentor"
        className="-my-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Open requests
      </Link>
      <header className="space-y-2.5">
        <div className="flex flex-wrap gap-1.5">
          {request.status !== "open" && <StatusBadge status={request.status} />}
          <Badge>{request.topic.label}</Badge>
          <DeadlineBadge deadline={request.deadline} urgency={request.urgency} />
        </div>
        <h1 className="font-heading text-2xl font-semibold text-balance">{request.title}</h1>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Clock aria-hidden className="size-4 shrink-0" />
          <span>
            Posted <LocalDate date={request.createdAt} /> ·{" "}
            {offers === 0 ? "no offers yet" : `${offers} mentor${offers === 1 ? "" : "s"} offered`}
          </span>
        </p>
      </header>
      {/* M2: details and the student first; on a phone the answer is a sticky bar at the bottom. */}
      <div className="grid items-start gap-5 lg:grid-cols-[1fr_22rem] lg:gap-6">
        <div className="space-y-5">
          <RequestDetails request={request} />
          <section className="flex items-center gap-3 rounded-lg border bg-card p-4">
            <PersonAvatar name={student.name} />
            <div className="min-w-0 text-sm">
              <p className="font-semibold">{student.name}</p>
              <p className="text-muted-foreground">
                {student.studentProfile?.targetUniversities.length
                  ? `Applying to ${student.studentProfile.targetUniversities.join(", ")}`
                  : "Universities not given yet"}
              </p>
              {student.studentProfile?.bio && <p className="mt-2">{student.studentProfile.bio}</p>}
            </div>
          </section>
        </div>
        <div className="lg:sticky lg:top-24">
          <ResponsePanel
            requestId={request.id}
            isOpen={request.status === "open"}
            atCapacity={active >= profile.capacity}
            current={request.responses[0] ?? null}
          />
        </div>
      </div>
    </div>
  );
}
