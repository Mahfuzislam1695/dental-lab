import Link from "next/link";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const actionClass =
  "inline-flex size-8 items-center justify-center rounded-full text-action transition-colors hover:bg-action-hover/10 hover:text-action-hover focus-visible:outline-2 focus-visible:outline-action-hover [&_svg]:size-4.5";

interface TableActionProps {
  /** Tooltip text and accessible name. */
  label: string;
  children: React.ReactNode;
  className?: string;
}

/** Round icon link in a table's action column. */
export function TableActionLink({
  label,
  href,
  children,
  className,
}: TableActionProps & { href: string }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={<Link href={href} aria-label={label} className={cn(actionClass, className)} />}
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

/** Round icon button in a table's action column. */
export function TableActionButton({
  label,
  children,
  className,
  ...props
}: TableActionProps & Omit<React.ComponentProps<"button">, "children">) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            aria-label={label}
            className={cn(actionClass, className)}
            {...props}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
