interface ProfileSectionProps {
  title: string;
  /** One or two sentences that say what the section is for. */
  description: string;
  children: React.ReactNode;
}

/** A titled card below the main form of a settings-like page. */
export function ProfileSection({ title, description, children }: ProfileSectionProps) {
  return (
    <section className="rounded-2xl border border-rule bg-surface p-6 text-left shadow-paper max-sm:p-4">
      <h2 className="text-lg font-semibold text-ink">{title}</h2>
      <p className="mt-1 text-sm text-label">{description}</p>
      <div className="mt-4">{children}</div>
    </section>
  );
}
