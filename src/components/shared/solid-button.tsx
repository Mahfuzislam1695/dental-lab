import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

interface SolidButtonProps extends React.ComponentProps<"button"> {
  variant?: "solid" | "outline";
  loading?: boolean;
}

export const solidButtonClass = (variant: "solid" | "outline" = "solid"): string =>
  cn(
    "inline-flex min-w-28 items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-solid-fg disabled:cursor-not-allowed disabled:opacity-60 max-md:mt-4",
    variant === "solid"
      ? "border-transparent bg-brand-solid text-white shadow-paper hover:bg-brand"
      : "border-input bg-surface text-ink hover:border-brand-solid-fg hover:bg-pale-button"
  );

/** Primary action of a form or page. Shows a spinner while `loading`. */
export function SolidButton({
  variant = "solid",
  loading = false,
  disabled,
  className,
  children,
  type = "button",
  ...props
}: SolidButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading}
      className={cn(solidButtonClass(variant), className)}
      {...props}
    >
      {loading ? <Spinner className="size-5" /> : children}
    </button>
  );
}
