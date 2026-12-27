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
    <Tag className={cn("my-2 flex items-center gap-2 font-semibold", className)}>
      <CircleCheck aria-hidden className="size-6 shrink-0 text-hint" />
      <span>{children}</span>
    </Tag>
  );
}
