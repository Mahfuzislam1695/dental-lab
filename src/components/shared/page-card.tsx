import { cn } from "@/lib/utils";

/** The white rounded surface every signed-in page sits on. */
export function PageCard({ className, ...props }: React.ComponentProps<"section">) {
  return (
    <section
      className={cn("mt-4 min-h-[calc(100vh-5rem)] rounded-2xl bg-surface px-6 py-4", className)}
      {...props}
    />
  );
}
