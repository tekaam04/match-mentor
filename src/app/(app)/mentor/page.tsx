import { Check, Clock, Inbox, MessageCircle, XCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DeadlineText, UrgencyBadge } from "@/components/local-time";
import { EmptyState, PageHeader, PageSkeleton } from "@/components/page";
import { StatusBadge } from "@/components/status";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { ChipLink } from "@/components/ui/chip";
import type { MeetingFormat } from "@/generated/prisma/enums";
import { requireRole } from "@/lib/dal";
import { cn } from "@/lib/utils";
import { activeMatchCount, listFeed, type FeedRequest } from "@/server/mentoring";
import { getMentorProfile } from "@/server/profiles";

export const metadata: Metadata = { title: "Open requests" };

type SearchParams = Record<string, string | string[] | undefined>;
type Filter = { kind: "all" } | { kind: "topic"; topicId: string } | { kind: "urgent" } | { kind: "responded" };

function parseFilter(params: SearchParams, topicIds: string[]): Filter {
  if (params.scope === "responded") return { kind: "responded" };
  if (params.filter === "urgent") return { kind: "urgent" };
  const topic = typeof params.topic === "string" ? params.topic : undefined;
  if (topic && topicIds.includes(topic)) return { kind: "topic", topicId: topic };
  return { kind: "all" };
}

const SHORT_FORMAT: Record<MeetingFormat, string> = { chat: "Chat", call: "Call", in_person: "In person" };

export default function MentorHome({ searchParams }: PageProps<"/mentor">) {
  return (
    <div className="mx-auto max-w-3xl">
      <Suspense fallback={<PageSkeleton />}>
        <MentorHomeContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

/**
 * M1: open requests. Filter chips show selection with a check (audit #9); each
 * card says whether you offered (audit #3) and past deadlines drop "Urgent" (#4).
 */
async function MentorHomeContent({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const user = await requireRole("mentor");
  const profile = await getMentorProfile(user.id);

  if (profile?.status !== "approved") {
    return <ApprovalStatus status={profile?.status ?? "pending"} />;
  }

  const filter = parseFilter(await searchParams, profile.topics.map((t) => t.id));
  const [all, active] = await Promise.all([
    listFeed(user, filter.kind === "responded" ? "responded" : "all"),
    activeMatchCount(user.id),
  ]);
  const myTopics = new Set(profile.topics.map((t) => t.id));
  const requests = all
    .filter((r) => {
      if (filter.kind === "topic") return r.topicId === filter.topicId;
      if (filter.kind === "urgent") return r.urgency === "high";
      return true;
    })
    // Your topics first; the query already orders by urgency and deadline.
    .sort((a, b) => Number(myTopics.has(b.topicId)) - Number(myTopics.has(a.topicId)));
  const full = active >= profile.capacity;

  return (
    <>
      <PageHeader
        title="Open requests"
        description="Students who need help. Your topics come first; an organizer confirms each match."
      />
      <p className={cn("-mt-3 mb-5 text-sm text-muted-foreground", full && "text-warning")}>
        <span className="font-semibold tabular-nums">
          {active} of {profile.capacity}
        </span>{" "}
        active matches
      </p>
      {full && (
        <p className="mb-5 rounded-lg bg-warning-tint p-4 text-sm text-warning">
          You’re at your limit, so you can’t offer to help right now.{" "}
          <Link href="/mentor/profile" className="font-semibold underline underline-offset-4">
            Raise your limit
          </Link>{" "}
          or finish a match first.
        </p>
      )}
      <nav aria-label="Filter requests" className="-mx-5 mb-5 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        <ChipLink href="/mentor" selected={filter.kind === "all"}>
          All
        </ChipLink>
        {profile.topics.map((t) => (
          <ChipLink
            key={t.id}
            href={`/mentor?topic=${t.id}`}
            selected={filter.kind === "topic" && filter.topicId === t.id}
          >
            {t.label}
          </ChipLink>
        ))}
        <ChipLink href="/mentor?filter=urgent" selected={filter.kind === "urgent"}>
          Urgent
        </ChipLink>
        <ChipLink href="/mentor?scope=responded" selected={filter.kind === "responded"}>
          My responses
        </ChipLink>
      </nav>
      {requests.length === 0 ? (
        <EmptyState icon={<Inbox />} title={filter.kind === "responded" ? "No responses yet" : "You're all caught up"}>
          {filter.kind === "responded"
            ? "Requests you offer to help with or pass on will show up here."
            : "There are no open requests here right now. Check back soon."}
        </EmptyState>
      ) : (
        <ul className="space-y-4">
          {requests.map((r) => (
            <FeedItem key={r.id} request={r} canOffer={!full} />
          ))}
        </ul>
      )}
    </>
  );
}

function FeedItem({ request: r, canOffer }: { request: FeedRequest; canOffer: boolean }) {
  const mine = r.responses[0];
  const meta = [r.student.name.split(" ")[0], SHORT_FORMAT[r.format], r.availability].filter(Boolean).join(" · ");
  return (
    <li>
      <Link
        href={`/mentor/requests/${r.id}`}
        className="block space-y-3 rounded-lg border bg-card p-4 transition-colors outline-none hover:border-input focus-visible:ring-3 focus-visible:ring-ring/50 sm:p-5"
      >
        <div className="flex flex-wrap gap-1.5">
          <UrgencyBadge urgency={r.urgency} deadline={r.deadline} withCountdown />
          <Badge>{r.topic.label}</Badge>
          {r.status !== "open" && <StatusBadge status={r.status} />}
          {r.deadline && r.urgency !== "high" && (
            <Badge variant="primary">
              <DeadlineText deadline={r.deadline} prefix="" />
            </Badge>
          )}
        </div>
        <h3 className="font-heading text-lg font-semibold">{r.title}</h3>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <MessageCircle aria-hidden className="size-4 shrink-0" />
          {meta}
        </p>
        {mine ? (
          mine.kind === "interested" ? (
            <p className="flex items-center gap-1.5 text-sm text-success">
              <Check aria-hidden className="size-4 shrink-0" />
              You offered · the organizer will confirm
            </p>
          ) : (
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <XCircle aria-hidden className="size-4 shrink-0" />
              You passed
            </p>
          )
        ) : (
          r.status === "open" &&
          canOffer && (
            <span className={cn(buttonVariants({ variant: "secondary", size: "lg" }), "w-full sm:h-11 sm:w-auto")}>I can help</span>
          )
        )}
      </Link>
    </li>
  );
}

function ApprovalStatus({ status }: { status: "pending" | "rejected" }) {
  return (
    <div className="mx-auto max-w-xl pt-6">
      <EmptyState
        icon={status === "pending" ? <Clock /> : <XCircle />}
        title={status === "pending" ? "Your mentor profile is under review" : "Your mentor application wasn't approved"}
        action={
          <Button asChild variant="secondary">
            <Link href="/mentor/profile">{status === "pending" ? "Review your profile" : "Update your profile"}</Link>
          </Button>
        }
      >
        {status === "pending"
          ? "An organizer will review your profile soon. Once you're approved, open requests will appear here."
          : "If you think this is a mistake, contact an organizer in the community group."}
      </EmptyState>
    </div>
  );
}
