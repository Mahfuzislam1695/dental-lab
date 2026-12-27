interface PageHeadingProps {
  title: string;
  /** One quiet line under the title, e.g. how many records the page lists. */
  description?: React.ReactNode;
  /** Optional control shown on the right, e.g. an "Add" link. */
  action?: React.ReactNode;
}

export function PageHeading({ title, description, action }: PageHeadingProps) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3 text-left max-md:flex-col max-md:items-start">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">{title}</h1>
        {description && <p className="mt-1 text-sm text-label">{description}</p>}
      </div>
      {action}
    </div>
  );
}
