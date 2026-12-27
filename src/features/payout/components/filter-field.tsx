import { errorId } from "@/components/shared/form-field";
import { cn } from "@/lib/utils";

interface FilterFieldProps {
  label: string;
  /** `id` of the control the label belongs to. */
  htmlFor: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * An outlined control whose label sits on its top border. Sized for the white
 * page card, whose background the label uses to interrupt the border.
 */
export function FilterField({ label, htmlFor, error, className, children }: FilterFieldProps) {
  return (
    <div className={cn("relative", className)}>
      <label
        htmlFor={htmlFor}
        className="absolute -top-2 left-2 z-10 bg-surface px-1 text-xs leading-4 text-muted-foreground"
      >
        {label}
      </label>
      {children}
      {error && (
        <p id={errorId(htmlFor)} role="alert" className="mx-3 mt-1 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
