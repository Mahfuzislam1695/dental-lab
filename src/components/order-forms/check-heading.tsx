import { SquareCheck } from "lucide-react";

import { cn } from "@/lib/utils";

/** Sub-heading marked with a ticked box, for a group of optional measurements. */
export function CheckHeading({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <h4 className={cn("flex items-center gap-2 py-2", className)}>
      <SquareCheck aria-hidden className="size-6 shrink-0 text-azure" />
      {children}
    </h4>
  );
}
