import { cn } from "@/lib/utils";

/** Active / Inactive pill for a service of the catalogue. */
export function ProductStatusBadge({ active }: { active: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 max-w-20 items-center justify-center rounded-2xl px-2 py-1 text-sm whitespace-nowrap",
        active ? "bg-active-bg text-active" : "bg-inactive-bg text-inactive"
      )}
    >
      {active ? "Active" : "Inactive"}
    </span>
  );
}
