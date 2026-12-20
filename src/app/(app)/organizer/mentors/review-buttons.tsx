"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { reviewMentorAction } from "../actions";

/** Decline (secondary) and Approve (the one primary). Full width on phones. */
export function ReviewButtons({
  mentorId,
  firstName,
  current,
}: {
  mentorId: string;
  firstName: string;
  current: "pending" | "approved" | "rejected";
}) {
  const [pending, startTransition] = useTransition();

  function review(decision: "approved" | "rejected") {
    startTransition(async () => {
      const result = await reviewMentorAction(mentorId, decision);
      if (result.ok) toast.success(result.message);
      else toast.error(result.error);
    });
  }

  return (
    <div className="flex flex-col-reverse gap-2 sm:flex-row *:max-sm:h-12 *:max-sm:w-full">
      {current !== "rejected" && (
        <Button variant="secondary" onClick={() => review("rejected")} disabled={pending}>
          {current === "approved" ? "Revoke approval" : "Decline"}
        </Button>
      )}
      {current !== "approved" && (
        <Button
          variant={current === "rejected" ? "secondary" : "primary"}
          onClick={() => review("approved")}
          disabled={pending}
        >
          Approve {firstName}
        </Button>
      )}
    </div>
  );
}
