import { cn } from "@/lib/utils";

/**
 * The text controls of every data-entry form in the app: a bordered box that
 * shows focus with a ring. The names are historical. They are plain elements, so `register()` from react-hook-form
 * can be spread straight onto them.
 */
const underline =
  "w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground hover:border-strong/45 focus:border-primary focus:ring-3 focus:ring-primary/15 disabled:cursor-not-allowed disabled:border-dashed disabled:bg-muted disabled:text-foreground/50 aria-invalid:border-destructive aria-invalid:focus:ring-destructive/15";

export function UnderlineInput({
  className,
  type = "text",
  ...props
}: React.ComponentProps<"input">) {
  return <input type={type} className={cn(underline, className)} {...props} />;
}

export function UnderlineTextarea({
  className,
  rows = 2,
  ...props
}: React.ComponentProps<"textarea">) {
  return <textarea rows={rows} className={cn(underline, "resize-y", className)} {...props} />;
}

export function UnderlineSelect({ className, children, ...props }: React.ComponentProps<"select">) {
  return (
    <select className={cn(underline, "h-9.5 cursor-pointer pr-8", className)} {...props}>
      {children}
    </select>
  );
}
