"use client";

import { Handshake, Inbox, LayoutGrid, List, PlusCircle, User, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const ICONS = {
  list: List,
  plus: PlusCircle,
  user: User,
  users: Users,
  handshake: Handshake,
  grid: LayoutGrid,
  inbox: Inbox,
} satisfies Record<string, LucideIcon>;

export type NavItem = {
  href: string;
  label: string;
  /** Shorter label for the phone tab bar, e.g. "Requests" for "My requests". */
  short?: string;
  icon: keyof typeof ICONS;
  /** A count that needs attention, e.g. requests waiting for a match. */
  badge?: number;
  /** Only in the phone tab bar; on desktop the page itself has this action. */
  phoneOnly?: boolean;
};

/** Most specific matching item wins, so "/student" isn't active on "/student/requests/new". */
export function activeHref(items: Pick<NavItem, "href">[], pathname: string): string | undefined {
  return items
    .filter((i) => pathname === i.href || pathname.startsWith(`${i.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
}

/** Desktop navigation in the header. Hidden on phones, where `TabBar` takes over. */
export function NavLinks({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const active = activeHref(items, pathname);

  return (
    <nav aria-label="Main" className="hidden self-stretch md:flex md:gap-1">
      {items
        .filter((item) => !item.phoneOnly)
        .map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={item.href === active ? "page" : undefined}
            className={cn(
              "-mb-px inline-flex items-center gap-2 border-b-3 border-transparent px-3.5 text-sm font-semibold text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50",
              item.href === active && "border-primary text-foreground",
            )}
          >
            {item.label}
            {item.badge ? <CountBadge count={item.badge} /> : null}
          </Link>
        ))}
    </nav>
  );
}

function CountBadge({ count, className }: { count: number; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex min-w-5 items-center justify-center rounded-full bg-warning-tint px-1.5 text-xs font-semibold text-warning tabular-nums",
        className,
      )}
    >
      {count}
      <span className="sr-only"> need attention</span>
    </span>
  );
}

/**
 * Phone navigation: a bottom tab bar with every hub for the role, always in thumb
 * reach and always showing where you are (audit #7). Hidden from md up.
 */
export function TabBar({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const active = activeHref(items, pathname);
  if (items.length === 0) return null;

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 flex h-(--tab-bar-height) border-t bg-card pt-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] md:hidden"
    >
      {items.map((item) => {
        const Icon = ICONS[item.icon];
        const current = item.href === active;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={current ? "page" : undefined}
            className={cn(
              "relative flex min-h-12 flex-1 flex-col items-center gap-1 py-1 text-xs font-semibold text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              current && "text-primary",
            )}
          >
            <Icon aria-hidden className="size-6" strokeWidth={current ? 2.25 : 1.75} />
            {item.short ?? item.label}
            {item.badge ? <CountBadge count={item.badge} className="absolute top-0 left-1/2 ml-2" /> : null}
          </Link>
        );
      })}
    </nav>
  );
}
