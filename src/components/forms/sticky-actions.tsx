import { cn } from "@/lib/utils";

/**
 * A form's main actions. On a phone they stick to the bottom of the screen, just
 * above the tab bar, so the primary action is always in thumb reach; from md up
 * they sit at the end of the form, right-aligned.
 */
export function StickyActions({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "sticky bottom-(--tab-bar-height) z-30 -mx-5 flex gap-3 border-t bg-card px-5 py-3 *:flex-1 sm:-mx-6 sm:px-6 md:static md:mx-0 md:justify-end md:bg-transparent md:px-0 md:pt-6 md:pb-0 md:*:flex-none",
        className,
      )}
    >
      {children}
    </div>
  );
}
