"use client";

import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Spinner } from "@/components/ui/spinner";

import { useDeleteSpecificationMutation } from "../queries";

interface DeleteSpecificationDialogProps {
  /** `_id` of the specification to delete; `null` keeps the dialog closed. */
  specificationId: string | null;
  onClose: () => void;
}

/** Asks for confirmation, then deletes the specification. */
export function DeleteSpecificationDialog({
  specificationId,
  onClose,
}: DeleteSpecificationDialogProps) {
  const deleteSpecification = useDeleteSpecificationMutation();
  const { isPending } = deleteSpecification;

  const confirmDelete = () => {
    if (specificationId === null) return;
    deleteSpecification.mutate(specificationId, {
      onSuccess: () => toast.success("Successfully deleted the Specification"),
      onError: () => toast.error("Couldn't delete the Specification"),
      onSettled: onClose,
    });
  };

  return (
    <AlertDialog
      open={specificationId !== null}
      onOpenChange={(open) => {
        if (!open && !isPending) onClose();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you sure you want to delete this specification?</AlertDialogTitle>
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
  );
}
