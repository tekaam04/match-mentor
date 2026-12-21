import { Inbox, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState, PageHeader, PageSkeleton } from "@/components/page";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/dal";
import { listMyRequests } from "@/server/requests";
import { RequestGroups } from "./request-groups";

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

/**
 * S1: the student's requests, grouped by what needs them. Every card opens the
 * request page (audit #8). "Ask for help" is the tab bar on a phone and this
 * page's button on desktop, never both (audit #6).
 */
async function StudentHomeContent() {
  const user = await requireRole("student");
  const requests = await listMyRequests(user);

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
        <RequestGroups requests={requests} />
      )}
    </>
  );
}
