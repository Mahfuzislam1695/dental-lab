interface DocumentSectionProps {
  title: string;
  children: React.ReactNode;
}

/** A titled block of a printed document. */
export function DocumentSection({ title, children }: DocumentSectionProps) {
  return (
    <section>
      <h2 className="mb-1.5 border-b border-strong/40 pb-1 text-xs font-bold tracking-wide uppercase break-after-avoid">
        {title}
      </h2>
      {children}
    </section>
  );
}
