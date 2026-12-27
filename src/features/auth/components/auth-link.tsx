import Link from "next/link";

import { cn } from "@/lib/utils";

/** A text link between the public account pages. */
export function AuthLink({ className, ...props }: React.ComponentProps<typeof Link>) {
  return (
    <Link
      className={cn(
        "font-medium text-brand-solid-fg underline-offset-2 hover:underline",
        className
      )}
      {...props}
    />
  );
}
