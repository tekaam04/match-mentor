import { Check, ChevronRight, Clock, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState, PageHeader, PageSkeleton } from "@/components/page";
import { LocalDate } from "@/components/local-time";
import { PersonAvatar } from "@/components/person-avatar";
import { Badge } from "@/components/ui/badge";
import { ChipLink } from "@/components/ui/chip";
import { requireRole } from "@/lib/dal";
import { hasRole, ROLE_LABELS, type Role } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { countPeople, listInvites, listPeople, type Person } from "@/server/people";
import { InviteDialog, PeopleSearch, RevokeInviteButton, RoleSelect } from "./people-controls";

export const metadata: Metadata = { title: "People" };

export default function PeoplePage({ searchParams }: PageProps<"/organizer/people">) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="People" description="Everyone in the community." />
          <PageSkeleton rows={3} />
        </>
      }
    >
      <People searchParams={searchParams} />
    </Suspense>
  );
}

const FILTERS = [
  { key: "all", label: "All" },
  { key: "student", label: "Students", roles: ["student"] },
  { key: "mentor", label: "Mentors", roles: ["mentor"] },
  { key: "organizer", label: "Organizers", roles: ["organizer", "admin"] },
  { key: "attention", label: "Needs attention" },
] as const satisfies readonly { key: string; label: string; roles?: Role[] }[];
type FilterKey = (typeof FILTERS)[number]["key"];

const param = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Request states that mean a mentor was found. */
const MATCHED = new Set<string>(["matched", "in_progress", "completed"]);

type Status = { text: React.ReactNode; tone: "warning" | "success" | "muted" };

function statusFor(p: Person): Status {
  if (!p.onboardedAt && (p.role === "student" || p.role === "mentor"))
    return { text: "Hasn’t finished sign-up", tone: "warning" };
  if (p.role === "mentor") {
    const status = p.mentorProfile?.status;
    if (status === "pending") return { text: "Waiting for approval", tone: "warning" };
    if (status === "rejected") return { text: "Declined", tone: "muted" };
    const n = p._count.mentorMatches;
    if (n > 0) return { text: `${n} active ${n === 1 ? "match" : "matches"}`, tone: "success" };
    return { text: "Free for new matches", tone: "muted" };
  }
  if (p.role === "student") {
    const n = p.requests.length;
    if (!n) return { text: "No requests yet", tone: "muted" };
    const matched = p.requests.filter((r) => MATCHED.has(r.status)).length;
    const text = `${n} ${n === 1 ? "request" : "requests"}`;
    return matched ? { text: `${text} · ${matched} matched`, tone: "success" } : { text, tone: "muted" };
  }
  return {
    text: (
      <>
        Joined <LocalDate date={p.createdAt} />
      </>
    ),
    tone: "muted",
  };
}

/** Where a row leads, when there's a page for it. */
function hrefFor(p: Person) {
  if (p.role !== "mentor" || !p.mentorProfile) return null;
  return p.mentorProfile.status === "pending" ? "/organizer/mentors" : `/organizer/mentors?status=${p.mentorProfile.status}`;
}

/** O7: invite behind one button; search filters as you type, with role chips; one row per person. */
async function People({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireRole("organizer");
  const params = await searchParams;
  const q = param(params.q) ?? "";
  const raw = param(params.filter);
  const filter = FILTERS.find((f) => f.key === raw) ?? FILTERS[0];
  const roles = "roles" in filter ? [...filter.roles] : undefined;
  const isAdmin = hasRole(user.role, ["admin"]);

  const [allInvites, found, total] = await Promise.all([listInvites(user), listPeople(user, { q, roles }), countPeople(user)]);

  const needle = q.trim().toLowerCase();
  const invites = allInvites.filter(
    (i) =>
      (!needle || i.email.includes(needle)) &&
      (filter.key === "all" || filter.key === "attention" || (roles as Role[] | undefined)?.includes(i.role)),
  );
  const people = filter.key === "attention" ? found.filter((p) => statusFor(p).tone === "warning") : found;

  const href = (key: FilterKey) => {
    const next = new URLSearchParams();
    if (q) next.set("q", q);
    if (key !== "all") next.set("filter", key);
    const qs = next.toString();
    return qs ? `/organizer/people?${qs}` : "/organizer/people";
  };

  return (
    <>
      <PageHeader
        title="People"
        description={`Everyone in the community. ${total} ${total === 1 ? "person" : "people"}.`}
        actions={
          <InviteDialog
            roles={isAdmin ? ["student", "mentor", "organizer", "admin"] : ["student", "mentor"]}
            note={isAdmin ? undefined : "Only admins can invite organizers."}
          />
        }
      />
      <div className="space-y-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <PeopleSearch defaultValue={q} />
          <nav aria-label="Filter people" className="-mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:px-0">
            {FILTERS.map((f) => (
              <ChipLink key={f.key} href={href(f.key)} selected={f.key === filter.key} scroll={false}>
                {f.label}
              </ChipLink>
            ))}
          </nav>
        </div>

        {people.length === 0 && invites.length === 0 ? (
          <EmptyState icon={<Users />} title={filter.key === "attention" ? "No one needs attention" : "No one found"}>
            {filter.key === "attention" ? "Everyone has signed in and been reviewed." : "Try a different search."}
          </EmptyState>
        ) : (
          <ul className="divide-y rounded-lg border bg-card">
            {invites.map((i) => (
              <Row
                key={i.id}
                name={null}
                email={i.email}
                role={i.role}
                status={{ text: "Invited · hasn’t signed in yet", tone: "warning" }}
                end={(isAdmin || i.role === "student" || i.role === "mentor") && <RevokeInviteButton id={i.id} email={i.email} />}
              />
            ))}
            {people.map((p) => (
              <Row
                key={p.id}
                name={p.name}
                email={p.email}
                role={p.role}
                status={statusFor(p)}
                roleControl={isAdmin && p.id !== user.id ? <RoleSelect userId={p.id} role={p.role} name={p.name || p.email} /> : null}
                href={hrefFor(p)}
              />
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

const TONE = {
  warning: "text-warning",
  success: "text-success",
  muted: "text-muted-foreground",
} as const;

function Row({
  name,
  email,
  role,
  status,
  roleControl,
  href,
  end,
}: {
  name: string | null;
  email: string;
  role: Role;
  status: Status;
  roleControl?: React.ReactNode;
  href?: string | null;
  end?: React.ReactNode;
}) {
  const StatusIcon = status.tone === "warning" ? Clock : Check;
  return (
    <li className="relative flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5 sm:flex-nowrap sm:px-6">
      <div className="flex min-w-0 flex-1 basis-full items-center gap-3 sm:basis-auto">
        <PersonAvatar name={name || "?"} email={email} />
        <div className="min-w-0 text-sm">
          <p className={cn("truncate font-semibold", !name && "text-muted-foreground")}>
            {href ? (
              <Link href={href} className="after:absolute after:inset-0 hover:underline underline-offset-4">
                {name || "Name not set"}
              </Link>
            ) : (
              name || "Name not set"
            )}
          </p>
          <p className="truncate text-muted-foreground">{email}</p>
        </div>
      </div>
      <div className="relative sm:w-35">
        {roleControl ?? <Badge variant={role === "organizer" || role === "admin" ? "primary" : "neutral"}>{ROLE_LABELS[role]}</Badge>}
      </div>
      <p className={cn("flex items-center gap-1.5 text-sm sm:w-65", TONE[status.tone])}>
        <StatusIcon className="size-4 shrink-0" />
        {status.text}
      </p>
      <div className="relative ml-auto flex min-w-5 shrink-0 justify-end">
        {end ?? (href ? <ChevronRight className="size-5 text-muted-foreground" /> : null)}
      </div>
    </li>
  );
}
