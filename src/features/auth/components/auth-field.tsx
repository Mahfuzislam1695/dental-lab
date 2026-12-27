import { errorId } from "@/components/shared/form-field";
import { cn } from "@/lib/utils";

interface AuthFieldProps {
  label: string;
  /** `id` of the control the label belongs to. */
  htmlFor: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * Label, control and validation message on the public account pages. Spread
 * `fieldA11y(id, error)` onto the control.
 */
export function AuthField({ label, htmlFor, error, className, children }: AuthFieldProps) {
  return (
    <div className={cn("mt-6", className)}>
      <label htmlFor={htmlFor} className="ml-3 text-sm font-bold tracking-wide text-gray-700">
        {label}
      </label>
      {children}
      {error && (
        <p id={errorId(htmlFor)} role="alert" className="mt-1 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
