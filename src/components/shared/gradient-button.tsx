import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

interface GradientButtonProps extends React.ComponentProps<"button"> {
  loading?: boolean;
}

/** The large call-to-action of the sign-in and settings forms. The name is historical. */
export function GradientButton({
  loading = false,
  disabled,
  className,
  children,
  type = "button",
  ...props
}: GradientButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading}
      className={cn(
        "inline-flex min-w-32 items-center justify-center gap-2 rounded-lg bg-brand-solid px-6 py-3 font-semibold text-white shadow-paper-raised transition-colors hover:bg-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-solid-fg disabled:cursor-not-allowed disabled:opacity-70",
        className
      )}
      {...props}
    >
      {loading ? <Spinner className="size-5" /> : children}
    </button>
  );
}
