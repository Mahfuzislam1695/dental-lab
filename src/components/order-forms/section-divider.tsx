import { cn } from "@/lib/utils";

/** Pale blue rule between the sections of an order form. */
export function SectionDivider({ className }: { className?: string }) {
  return <hr className={cn("mt-8 mb-4 border-rule", className)} />;
}
