"use client";

import { useState } from "react";
import { Copy } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { DemoMail } from "@/lib/mock/accounts";

interface InvitationDialogProps {
  /** The invitation that was sent: who it went to and the link it carries. */
  invitation: DemoMail;
  /** Called once the dialog is closed, however that happened. */
  onDone: () => void;
}

/**
 * Confirms that an invitation was sent. This build has no mail server, so the
 * link of the email is shown for the admin to pass on. Mount it when the
 * invitation exists; give it a `key` if several can follow each other.
 */
export function InvitationDialog({ invitation, onDone }: InvitationDialogProps) {
  const [open, setOpen] = useState(true);
  const link = `${window.location.origin}${invitation.path}`;

  const close = () => {
    setOpen(false);
    onDone();
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Invitation link copied");
    } catch {
      // The clipboard is unavailable on insecure origins and when permission is denied.
      toast.error("Couldn't copy the link. Select it and copy it by hand.");
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) close();
      }}
    >
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Invitation sent</DialogTitle>
          <DialogDescription>
            <span className="font-medium break-all text-foreground">{invitation.to}</span> chooses a
            password with the link of the invitation. The link works once and for 7 days.
          </DialogDescription>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          This demo build sends no email. Pass this link on yourself:
        </p>
        <div className="flex items-center gap-2">
          <output
            aria-label="Invitation link"
            className="min-w-0 flex-1 rounded-lg border border-service-border bg-file-row px-3 py-2 font-mono text-xs break-all text-ink select-all"
          >
            {link}
          </output>
          <Button type="button" variant="outline" size="lg" onClick={copyLink}>
            <Copy aria-hidden />
            Copy
          </Button>
        </div>
        <DialogFooter>
          <Button type="button" size="lg" onClick={close}>
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
