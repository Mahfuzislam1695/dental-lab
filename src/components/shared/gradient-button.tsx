import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

interface GradientButtonProps extends React.ComponentProps<"button"> {
  loading?: boolean;
}

/** The pill-shaped indigo call-to-action used on sign-in and settings forms. */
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
        "inline-flex min-w-28 items-center justify-center gap-2 rounded-full bg-linear-to-r from-indigo-500 to-blue-600 px-8 py-3 font-semibold tracking-wide text-[#f3f4f6] shadow-lg transition-all duration-500 ease-in hover:bg-linear-to-l hover:from-blue-500 hover:to-indigo-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:cursor-not-allowed disabled:opacity-80",
        className
      )}
      {...props}
    >
      {loading ? <Spinner className="size-5" /> : children}
    </button>
  );
}
