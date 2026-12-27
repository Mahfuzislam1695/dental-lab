interface PageHeadingProps {
  title: string;
  /** Optional control shown on the right, e.g. an "Add" link. */
  action?: React.ReactNode;
}

export function PageHeading({ title, action }: PageHeadingProps) {
  return (
    <div className="mb-1 flex justify-between gap-2 text-left max-md:flex-col">
      <h1 className="text-base font-bold">{title}</h1>
      {action}
    </div>
  );
}
