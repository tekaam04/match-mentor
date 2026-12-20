import Link from "next/link";
import { cn } from "@/lib/utils";

/** Segmented link tabs driven by a search param, e.g. ?tab=active. */
export function TabsNav({
  label,
  items,
  active,
}: {
  label: string;
  items: { href: string; label: string; short?: string; count?: number; key: string }[];
  active: string;
}) {
  return (
    <nav className="mb-6 flex w-full gap-1 overflow-x-auto rounded-lg bg-muted p-1 sm:w-fit" aria-label={label}>
      {items.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          aria-current={t.key === active ? "page" : undefined}
          className={cn(
            "flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-md px-2.5 text-sm sm:px-4 font-semibold whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground sm:flex-none",
            t.key === active && "bg-card text-foreground shadow-xs",
          )}
        >
          {t.short ? (
            <>
              <span className="sm:hidden">{t.short}</span>
              <span className="max-sm:hidden">{t.label}</span>
            </>
          ) : (
            t.label
          )}
          {t.count !== undefined && (
            <span
              className={cn(
                "min-w-6 rounded-full px-1.5 text-center text-xs tabular-nums",
                t.key === active ? "bg-secondary text-secondary-foreground" : "text-muted-foreground",
              )}
            >
              {t.count}
            </span>
          )}
        </Link>
      ))}
    </nav>
  );
}
