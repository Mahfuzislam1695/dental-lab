import { CircleCheck, CircleX } from "lucide-react";

interface ConfirmationRowProps {
  /** The tooth as the user reads it, e.g. `Tooth 16`. */
  target: string;
  /** Which detail form the row reports on. */
  kind: "crown" | "implant";
  saved: boolean;
}

export function ConfirmationRow({ target, kind, saved }: ConfirmationRowProps) {
  return (
    <li className="mb-2 flex justify-between rounded-lg border border-[green] p-2">
      <span>
        {target} {kind} details
      </span>
      <span className="flex items-center gap-2">
        {saved ? "Saved" : "Not saved"}
        {saved ? (
          <CircleCheck aria-hidden className="size-6 text-azure-icon" />
        ) : (
          <CircleX aria-hidden className="size-6 text-destructive" />
        )}
      </span>
    </li>
  );
}
