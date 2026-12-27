interface PageHeadingProps {
  title: string;
  /** Optional control shown on the right, e.g. an "Add" link. */
  action?: React.ReactNode;
}

export function PageHeading({ title, action }: PageHeadingProps) {
  return (
    <div className="mb-2 flex items-center justify-between gap-3 text-left max-md:flex-col max-md:items-start">
      <h1 className="text-2xl font-semibold tracking-tight text-ink">{title}</h1>
      {action}
    </div>
  );
}
