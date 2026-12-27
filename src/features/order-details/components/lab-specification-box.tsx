import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface LabSpecificationBoxProps {
  /** Title of the lab specification chosen for the order; empty when none. */
  title: string;
  description: string;
}

/** The lab specification of an order, with its full text in a dialog. */
export function LabSpecificationBox({ title, description }: LabSpecificationBoxProps) {
  if (!title) {
    return <p className="rounded-lg bg-file-row p-2 text-sm">No Lab Specification</p>;
  }

  return (
    <div className="flex items-center justify-between gap-2 rounded-lg bg-file-row p-2 text-sm">
      <span className="min-w-0 wrap-break-word">{title}</span>
      <Dialog>
        <DialogTrigger className="shrink-0 rounded-lg border border-input bg-surface px-2.5 py-1 text-[13px] font-medium text-ink transition-colors hover:border-brand-solid-fg hover:bg-pale-button focus-visible:outline-2 focus-visible:outline-ring">
          View Details
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription className="whitespace-pre-wrap text-foreground">
              {description}
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </div>
  );
}
