import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { initials } from "@/lib/initials";
import { cn } from "@/lib/utils";

/** 40px initials avatar on the primary tint (Figma "Avatar"). */
export function PersonAvatar({ name, email = "", className }: { name: string; email?: string; className?: string }) {
  return (
    <Avatar className={cn("size-10", className)}>
      <AvatarFallback className="bg-secondary text-sm font-semibold text-secondary-foreground">
        {initials(name, email)}
      </AvatarFallback>
    </Avatar>
  );
}
