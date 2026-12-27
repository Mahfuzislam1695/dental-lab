import { cn } from "@/lib/utils";

/** The bordered surface every signed-in page sits on. */
export function PageCard({ className, ...props }: React.ComponentProps<"section">) {
  return (
    <section
      className={cn(
        "mt-4 min-h-[calc(100vh-7.5rem)] rounded-2xl border border-rule bg-surface px-6 py-6 shadow-paper max-sm:px-4",
        className
      )}
      {...props}
    />
  );
}
