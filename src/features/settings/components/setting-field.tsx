import { errorId, FormField } from "@/components/shared/form-field";

/** Id of the explanation under a setting, for `aria-describedby`. */
const hintId = (controlId: string): string => `${controlId}-hint`;

/** Accessibility attributes that tie a control to its `SettingField` hint and error. */
export function settingA11y(id: string, error: string | undefined) {
  return {
    id,
    "aria-invalid": error ? (true as const) : undefined,
    "aria-describedby": error ? `${hintId(id)} ${errorId(id)}` : hintId(id),
  };
}

interface SettingFieldProps {
  label: string;
  /** `id` of the control the label belongs to. */
  htmlFor: string;
  /** What the setting does, shown under the control. */
  hint: string;
  error?: string;
  children: React.ReactNode;
}

/** A form field with a line that explains the setting. Spread `settingA11y` on the control. */
export function SettingField({ label, htmlFor, hint, error, children }: SettingFieldProps) {
  return (
    <FormField label={label} htmlFor={htmlFor} error={error}>
      {children}
      <p id={hintId(htmlFor)} className="mt-1 text-sm text-label">
        {hint}
      </p>
    </FormField>
  );
}
