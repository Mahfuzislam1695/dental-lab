"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { toast } from "sonner";

import { InvitationDialog } from "@/components/shared/invitation-dialog";
import { TableActionButton } from "@/components/shared/table-action";
import type { DemoMail } from "@/lib/mock/accounts";

import { useResendInvitationMutation } from "../queries";

/** Table action that sends a pending invitation again and shows the fresh link. */
export function ResendInvitationButton({ userId }: { userId: string }) {
  const resend = useResendInvitationMutation();
  const [invitation, setInvitation] = useState<DemoMail | null>(null);

  return (
    <>
      <TableActionButton
        label="Resend invitation"
        disabled={resend.isPending}
        onClick={() =>
          resend.mutate(userId, {
            onSuccess: (created) => setInvitation(created.invitation),
            onError: () => toast.error("Couldn't send the invitation"),
          })
        }
      >
        <Send />
      </TableActionButton>
      {invitation && (
        <InvitationDialog
          key={invitation.path}
          invitation={invitation}
          onDone={() => setInvitation(null)}
        />
      )}
    </>
  );
}
