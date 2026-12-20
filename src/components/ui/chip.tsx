import * as React from "react"
import { Check } from "lucide-react"
import Link from "next/link"
import { cn } from "cn"

/**
 * v1 style guide (Figma "Chip"): a toggle for a filter or topic, 44px tall.
 * Selected adds a check icon and a 1.5px primary border, not only a tint, so
 * it reads in grayscale and for colorblind users.
 *
 * Renders a <label> around a visually hidden checkbox or radio, so it works in
 * plain forms with no client JavaScript. Selection is driven by `:checked`.
 */
const chipClassName =
  "group/chip inline-flex min-h-11 cursor-pointer items-center py-2.5 gap-1.5 rounded-full border border-input bg-card px-4 text-sm font-semibold text-foreground transition-colors select-none hover:bg-muted has-checked:border-[1.5px] has-checked:border-primary has-checked:bg-secondary has-checked:pl-3 has-checked:text-secondary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50 has-disabled:cursor-not-allowed has-disabled:opacity-50"

function Chip({
  className,
  children,
  type = "checkbox",
  ...input
}: Omit<React.ComponentProps<"input">, "type" | "children"> & {
  type?: "checkbox" | "radio"
  children: React.ReactNode
}) {
  return (
    <label data-slot="chip" className={cn(chipClassName, className)}>
      <input type={type} className="peer sr-only" {...input} />
      <Check aria-hidden className="hidden size-4 shrink-0 peer-checked:block" />
      {children}
    </label>
  )
}

/** A filter chip that is a link, e.g. ?topic=…; `selected` marks the current filter. */
function ChipLink({
  selected = false,
  className,
  children,
  ...props
}: React.ComponentProps<typeof Link> & { selected?: boolean }) {
  return (
    <Link
      data-slot="chip"
      aria-current={selected ? "true" : undefined}
      className={cn(
        "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-input bg-card px-4 py-2.5 text-sm font-semibold whitespace-nowrap text-foreground transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
        selected && "border-[1.5px] border-primary bg-secondary pl-3 text-secondary-foreground hover:bg-secondary",
        className
      )}
      {...props}
    >
      {selected && <Check aria-hidden className="size-4 shrink-0" />}
      {children}
    </Link>
  )
}

export { Chip, ChipLink, chipClassName }
