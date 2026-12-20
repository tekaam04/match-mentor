"use client";

import { Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { Field, SelectField, SubmitButton } from "@/components/forms/fields";
import { useFormAction } from "@/components/forms/use-form-action";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ROLE_LABELS, type Role } from "@/lib/roles";
import { changeRoleAction, createInviteAction, revokeInviteAction } from "../actions";

/** "Invite someone" opens a dialog with the invite form; it closes once the invite is sent. */
export function InviteDialog({ roles, note }: { roles: Role[]; note?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="max-sm:h-12 max-sm:w-full">Invite someone</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invite someone</DialogTitle>
          <DialogDescription>
            They’ll get an email with a sign-in link. Invited mentors skip the approval queue.{note && ` ${note}`}
          </DialogDescription>
        </DialogHeader>
        <InviteForm roles={roles} onSent={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function InviteForm({ roles, onSent }: { roles: Role[]; onSent: () => void }) {
  const { onSubmit, pending, fieldError } = useFormAction(createInviteAction, { onSuccess: onSent });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <Field id="invite-email" label="Email" error={fieldError("email")}>
        <Input
          id="invite-email"
          name="email"
          type="email"
          required
          autoComplete="off"
          placeholder="name@example.com"
          aria-invalid={fieldError("email") ? true : undefined}
        />
      </Field>
      <SelectField
        name="role"
        label="Role"
        defaultValue="mentor"
        error={fieldError("role")}
        options={roles.map((r) => ({ value: r, label: ROLE_LABELS[r] }))}
      />
      <SubmitButton pending={pending} pendingLabel="Sending…" className="w-full">
        Send invite
      </SubmitButton>
    </form>
  );
}

/** Filters as you type: updates ?q= after a short pause, keeping the other filters. */
export function PeopleSearch({ defaultValue }: { defaultValue: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [value, setValue] = useState(defaultValue);
  const [, startTransition] = useTransition();
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(() => {
      const next = new URLSearchParams(params);
      if (value.trim()) next.set("q", value.trim());
      else next.delete("q");
      const qs = next.toString();
      startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
    }, 250);
    return () => clearTimeout(t);
    // Only the typed value should trigger a search.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <div role="search" className="relative w-full sm:w-90">
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Search by name or email"
        aria-label="Search people"
        className="h-11 pl-10"
      />
    </div>
  );
}

export function RevokeInviteButton({ id, email }: { id: string; email: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="ghost"
      disabled={pending}
      aria-label={`Cancel the invite for ${email}`}
      onClick={() =>
        startTransition(async () => {
          const result = await revokeInviteAction(id);
          if (result.ok) toast.success(result.message);
          else toast.error(result.error);
        })
      }
    >
      Cancel invite
    </Button>
  );
}

export function RoleSelect({ userId, role, name }: { userId: string; role: Role; name: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <select
      aria-label={`Role for ${name}`}
      defaultValue={role}
      disabled={pending}
      className="h-11 w-fit rounded-lg border border-input bg-card px-3 text-sm outline-none focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary dark:bg-input/30"
      onChange={(e) => {
        const select = e.currentTarget;
        const next = select.value;
        if (!confirm(`Change ${name}'s role to ${ROLE_LABELS[next as Role]}?`)) {
          select.value = role;
          return;
        }
        startTransition(async () => {
          const result = await changeRoleAction(userId, next);
          if (result.ok) toast.success(result.message);
          else {
            toast.error(result.error);
            select.value = role;
          }
        });
      }}
    >
      {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
        <option key={r} value={r}>
          {ROLE_LABELS[r]}
        </option>
      ))}
    </select>
  );
}
