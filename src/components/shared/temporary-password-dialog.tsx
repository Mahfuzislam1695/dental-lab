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

/** An account created for somebody else, with the password it starts with. */
export interface TemporaryAccount {
  emailAddress: string;
  temporaryPassword: string;
}

interface TemporaryPasswordDialogProps {
  account: TemporaryAccount;
  /** Called once the dialog is closed, however that happened. */
  onDone: () => void;
}

/**
 * Shows the temporary password of a newly created account, once. Mount it when
 * the account exists; give it a `key` if several accounts can follow each other.
 */
export function TemporaryPasswordDialog({ account, onDone }: TemporaryPasswordDialogProps) {
  const [open, setOpen] = useState(true);
  const { emailAddress, temporaryPassword } = account;

  const close = () => {
    setOpen(false);
    onDone();
  };

  const copyPassword = async () => {
    try {
      await navigator.clipboard.writeText(temporaryPassword);
      toast.success("Temporary password copied");
    } catch {
      // The clipboard is unavailable on insecure origins and when permission is denied.
      toast.error("Couldn't copy the password. Select it and copy it by hand.");
    }
  };

  return (
    <Dialog
      open={open}
      // A stray click outside must not lose a password that is shown only once.
      disablePointerDismissal
      onOpenChange={(nextOpen) => {
        if (!nextOpen) close();
      }}
    >
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Account created</DialogTitle>
          <DialogDescription>
            Pass this temporary password on to{" "}
            <span className="font-medium break-all text-foreground">{emailAddress}</span>.
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-2">
          <output
            aria-label="Temporary password"
            className="min-w-0 flex-1 rounded-lg border border-service-border bg-file-row px-3 py-2 font-mono text-base tracking-wider break-all text-ink select-all"
          >
            {temporaryPassword}
          </output>
          <Button type="button" variant="outline" size="lg" onClick={copyPassword}>
            <Copy aria-hidden />
            Copy
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">
          This password is shown only once and must be changed at the first sign-in.
        </p>
        <DialogFooter>
          <Button type="button" size="lg" onClick={close}>
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
