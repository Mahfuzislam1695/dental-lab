import { CircleCheck } from "lucide-react";

import { cn } from "@/lib/utils";

/** Section heading with the grey check mark used throughout order forms. */
export function IconHeading({
  children,
  className,
  as: Tag = "h3",
}: {
  children: React.ReactNode;
  className?: string;
  as?: "h2" | "h3" | "h4" | "div";
}) {
  return (
    <Tag className={cn("my-2 flex items-center gap-2 text-lg font-semibold text-ink", className)}>
      <CircleCheck aria-hidden className="size-5 shrink-0 text-azure-icon" />
      <span>{children}</span>
    </Tag>
  );
}
