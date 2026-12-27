import { cn } from "@/lib/utils";

/**
 * Text controls with a single bottom rule, the look of every data-entry form
 * in the app. They are plain elements, so `register()` from react-hook-form
 * can be spread straight onto them.
 */
const underline =
  "w-full border-0 border-b border-strong/40 bg-transparent px-0 pt-1 pb-1.25 text-base text-foreground outline-none transition-colors placeholder:text-muted-foreground hover:border-strong/85 focus:border-b-2 focus:border-primary focus:pb-1 disabled:cursor-not-allowed disabled:border-dotted disabled:text-foreground/40 aria-invalid:border-destructive";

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
    <select className={cn(underline, "cursor-pointer pr-6", className)} {...props}>
      {children}
    </select>
  );
}
