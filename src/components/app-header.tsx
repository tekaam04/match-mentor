import { Logo } from "@/components/brand";
import { NavLinks, TabBar, type NavItem } from "@/components/nav-links";
import { UserMenu } from "@/components/user-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser, type CurrentUser } from "@/lib/dal";
import { needsOnboarding, ROLE_LABELS } from "@/lib/roles";
import { openRequestCount, pendingMentorCount } from "@/server/mentoring";

async function navFor(user: CurrentUser): Promise<NavItem[]> {
  if (needsOnboarding(user)) return [];
  switch (user.role) {
    case "student":
      return [
        { href: "/student", label: "My requests", short: "Requests", icon: "list" },
        // On a phone "Ask for help" lives in the tab bar; on desktop it's the button on My requests (audit #6).
        { href: "/student/requests/new", label: "Ask for help", icon: "plus", phoneOnly: true },
        { href: "/student/profile", label: "Profile", icon: "user" },
      ];
    case "mentor":
      return [
        { href: "/mentor", label: "Open requests", short: "Requests", icon: "list" },
        { href: "/mentor/matches", label: "My matches", short: "Matches", icon: "handshake" },
        { href: "/mentor/profile", label: "Profile", icon: "user" },
      ];
    case "organizer":
    case "admin":
      return [
        { href: "/organizer", label: "Overview", icon: "grid" },
        { href: "/organizer/requests", label: "Requests", icon: "inbox", badge: await openRequestCount() },
        { href: "/organizer/mentors", label: "Mentors", icon: "users", badge: await pendingMentorCount() },
        { href: "/organizer/people", label: "People", icon: "user" },
      ];
  }
}

function HeaderFrame({ children }: { children?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-6 px-4 sm:px-6 md:h-16">
        <Logo href="/dashboard" />
        {children}
      </div>
    </header>
  );
}

export async function AppHeader() {
  const user = await getCurrentUser();
  if (!user) return <HeaderFrame />;
  const nav = await navFor(user);

  return (
    <>
      <HeaderFrame>
        <NavLinks items={nav} />
        <div className="ml-auto">
          <UserMenu name={user.name} email={user.email} image={user.image} roleLabel={ROLE_LABELS[user.role]} />
        </div>
      </HeaderFrame>
      {/* Outside the header: its backdrop blur would otherwise pin the fixed bar to the header. */}
      <TabBar items={nav} />
    </>
  );
}

export function AppHeaderSkeleton() {
  return (
    <HeaderFrame>
      <div className="ml-auto">
        <Skeleton className="size-10 rounded-full" />
      </div>
    </HeaderFrame>
  );
}
