import { cn } from "@/lib/utils";

interface FormFieldProps {
  label: string;
  /** `id` of the control the label belongs to. */
  htmlFor: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}

/** Id of the error text for a control, for `aria-describedby`. */
export const errorId = (controlId: string): string => `${controlId}-error`;

/**
 * Label, control and validation message for one form value. Pass
 * `aria-invalid` and `aria-describedby={errorId(id)}` to the control,
 * or spread `fieldA11y(id, error)`.
 */
export function FormField({ label, htmlFor, error, className, children }: FormFieldProps) {
  return (
    <div className={cn("pt-5 text-left text-sm text-ink", className)}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-ink-soft">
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

/** Accessibility attributes that tie a control to its `FormField` error. */
export function fieldA11y(id: string, error: string | undefined) {
  return {
    id,
    "aria-invalid": error ? (true as const) : undefined,
    "aria-describedby": error ? errorId(id) : undefined,
  };
}

/** Bold title above a group of fields, e.g. "User profile details". */
export function FormSectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-left text-lg font-semibold text-ink">{children}</h2>;
}
