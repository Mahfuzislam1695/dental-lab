"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Spinner } from "@/components/ui/spinner";
import { isApiError } from "@/lib/api-error";
import { cn } from "@/lib/utils";

interface DeleteRecordButtonProps {
  /** Text of the button, e.g. "Delete patient". */
  label: string;
  /** The question of the confirmation, e.g. "Delete this patient?". */
  question: string;
  /** What deleting means, shown under the question. */
  description: string;
  /** Deletes the record; rejects with an `ApiError` when it cannot. */
  onDelete: () => Promise<unknown>;
  /** Toast after the record is gone. */
  successMessage: string;
  /** Toast when the record is still referenced and has to stay. */
  inUseMessage: string;
  /** The list to open once the record is gone. */
  redirectTo: string;
  className?: string;
}

/**
 * The "Delete" button of a details page: asks for confirmation, deletes, and
 * goes back to the list. Records that other data still points to stay, with an
 * explanation.
 */
export function DeleteRecordButton({
  label,
  question,
  description,
  onDelete,
  successMessage,
  inUseMessage,
  redirectTo,
  className,
}: DeleteRecordButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);

  const confirmDelete = async () => {
    setIsPending(true);
    try {
      await onDelete();
      toast.success(successMessage);
      router.push(redirectTo);
    } catch (error) {
      toast.error(
        isApiError(error, "IN_USE") ? inUseMessage : "Couldn't delete. Please try again."
      );
      setIsPending(false);
      setOpen(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "inline-flex min-w-28 items-center justify-center gap-2 rounded-lg border border-destructive/50 bg-surface px-4 py-3 font-semibold text-destructive transition-colors hover:border-destructive hover:bg-destructive/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-destructive max-md:mt-4",
          className
        )}
      >
        <Trash2 aria-hidden className="size-4.5" />
        {label}
      </button>
      <AlertDialog
        open={open}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !isPending) setOpen(false);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{question}</AlertDialogTitle>
            <AlertDialogDescription>{description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" disabled={isPending} onClick={confirmDelete}>
              {isPending && <Spinner />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
