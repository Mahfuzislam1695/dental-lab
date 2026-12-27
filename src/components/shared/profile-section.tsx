interface ProfileSectionProps {
  title: string;
  /** One or two sentences that say what the section is for. */
  description: string;
  children: React.ReactNode;
}

/** A titled block below the main form of a settings-like page. */
export function ProfileSection({ title, description, children }: ProfileSectionProps) {
  return (
    <section className="mt-10 border-t border-rule pt-6 pl-4 text-left md:w-3/4">
      <h2 className="font-semibold text-strong">{title}</h2>
      <p className="mt-1 text-sm text-label">{description}</p>
      <div className="mt-4">{children}</div>
    </section>
  );
}
