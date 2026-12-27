const SIGNATURE_FIELDS = ["Technician", "Date", "Signature"] as const;

/** Blank lines the technician fills in by hand when the work is done. */
export function SignatureBlock() {
  return (
    <div className="mt-6 grid grid-cols-3 gap-6 break-inside-avoid">
      {SIGNATURE_FIELDS.map((label) => (
        <div key={label}>
          <div className="h-10 border-b border-strong" />
          <p className="mt-1 text-xs uppercase">{label}</p>
        </div>
      ))}
    </div>
  );
}
