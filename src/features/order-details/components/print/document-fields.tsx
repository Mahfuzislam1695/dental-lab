import { BLANK } from "./labels";

export interface DocumentField {
  label: string;
  /** An empty value prints as a dash. */
  value: React.ReactNode;
}

/** Label and value pairs of a printed document, three to a row. */
export function DocumentFields({ fields }: { fields: DocumentField[] }) {
  return (
    <dl className="grid grid-cols-3 gap-x-6 gap-y-3 max-sm:grid-cols-2 print:grid-cols-3">
      {fields.map(({ label, value }) => (
        <div key={label} className="min-w-0">
          <dt className="text-xs text-strong/60 uppercase">{label}</dt>
          <dd className="font-medium wrap-anywhere">{value || BLANK}</dd>
        </div>
      ))}
    </dl>
  );
}
