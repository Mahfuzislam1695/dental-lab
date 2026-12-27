import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

import { Breadcrumbs, type Crumb } from "./breadcrumbs";
import { PersonAvatar } from "./person-cell";

/** One labelled value in the header of a record page. */
export interface RecordFact {
  label: string;
  /** Left out of the header when empty. */
  value: React.ReactNode;
}

interface RecordPageProps {
  crumbs: Crumb[];
  children: React.ReactNode;
}

/** The page of one record, or of the form that adds one: a trail, then a stack of cards. */
export function RecordPage({ crumbs, children }: RecordPageProps) {
  return (
    <div className="mt-4 flex flex-col gap-4">
      <Breadcrumbs items={crumbs} />
      {children}
    </div>
  );
}

interface RecordHeaderProps {
  /** What kind of record this is, e.g. `Patient #12`. */
  eyebrow: string;
  /** The record's name; the page's main heading. */
  title: string;
  /** One line under the title. */
  description?: string;
  /** Shown in place of the avatar of initials, for pages that add a record. */
  icon?: LucideIcon;
  /** A status pill beside the title. */
  badge?: React.ReactNode;
  /** The record's key values, so they can be read without scanning the form. */
  facts?: RecordFact[];
}

/** The band at the top of a record page: who or what it is, and its key facts. */
export function RecordHeader({
  eyebrow,
  title,
  description,
  icon: Icon,
  badge,
  facts = [],
}: RecordHeaderProps) {
  const shown = facts.filter(({ value }) => value !== "" && value != null);

  return (
    <header className="rounded-2xl border border-rule bg-linear-to-r from-pale-button to-surface p-6 text-left shadow-paper max-sm:p-4">
      <div className="flex items-center gap-4">
        {Icon ? (
          <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-brand-solid text-white">
            <Icon aria-hidden className="size-6" />
          </span>
        ) : (
          <PersonAvatar name={title} size="lg" />
        )}
        <div className="min-w-0">
          <p className="font-mono text-xs tracking-widest text-label uppercase">{eyebrow}</p>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="text-2xl font-semibold tracking-tight break-words text-ink">{title}</h1>
            {badge}
          </div>
          {description && <p className="mt-1 text-sm text-ink-soft">{description}</p>}
        </div>
      </div>
      {shown.length > 0 && (
        <dl className="mt-5 grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-x-6 gap-y-3 border-t border-rule pt-4">
          {shown.map(({ label, value }) => (
            <div key={label} className="min-w-0">
              <dt className="text-xs text-label">{label}</dt>
              <dd className="mt-0.5 text-sm font-semibold break-words text-ink">{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </header>
  );
}

interface RecordCardProps extends React.ComponentProps<"section"> {
  /** Lets a form inside use the card's whole width. */
  wide?: boolean;
}

/** A card of a record page. */
export function RecordCard({ className, wide = true, ...props }: RecordCardProps) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-rule bg-surface p-6 text-left shadow-paper max-sm:p-4",
        wide && "md:[&_form>div]:w-full",
        className
      )}
      {...props}
    />
  );
}
