interface WizardSectionProps {
  /** Position of the section in the form, shown as "Step 2 of 4". */
  step: number;
  of: number;
  children: React.ReactNode;
}

/** One numbered card of the order form. */
export function WizardSection({ step, of, children }: WizardSectionProps) {
  return (
    <div className="rounded-2xl border border-rule bg-surface p-6 text-left shadow-paper max-sm:p-4 [&>*:nth-child(2)]:mt-2">
      <p className="font-mono text-[11px] tracking-widest text-brand-fg uppercase">
        Step {step} of {of}
      </p>
      {children}
    </div>
  );
}
