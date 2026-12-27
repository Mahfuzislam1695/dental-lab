import { cn } from "@/lib/utils";

/** Avatar colours. A name always gets the same one, so people are easy to find again. */
const TONES = [
  "bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300",
  "bg-sky-100 text-sky-800 dark:bg-sky-400/15 dark:text-sky-300",
  "bg-amber-100 text-amber-900 dark:bg-amber-400/15 dark:text-amber-300",
  "bg-rose-100 text-rose-800 dark:bg-rose-400/15 dark:text-rose-300",
  "bg-violet-100 text-violet-800 dark:bg-violet-400/15 dark:text-violet-300",
  "bg-teal-100 text-teal-800 dark:bg-teal-400/15 dark:text-teal-300",
];

/** Up to two initials, skipping titles such as "Dr.". */
export function getInitials(name: string): string {
  const words = name
    .split(/\s+/)
    .filter((word) => word !== "" && !/^(dr|mr|mrs|ms|prof)\.?$/i.test(word));
  const first = words.at(0)?.charAt(0) ?? "";
  const last = words.length > 1 ? (words.at(-1)?.charAt(0) ?? "") : "";
  return (first + last).toUpperCase();
}

function getTone(name: string): string {
  let sum = 0;
  for (const character of name) sum += character.charCodeAt(0);
  return TONES[sum % TONES.length];
}

/** A round avatar of a name's initials; `lg` is for the top of a record page. */
export function PersonAvatar({ name, size = "md" }: { name: string; size?: "md" | "lg" }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full font-semibold",
        size === "lg" ? "size-14 text-lg" : "size-9 text-xs",
        getTone(name)
      )}
    >
      {getInitials(name)}
    </span>
  );
}

interface PersonCellProps {
  name: string;
  /** A second, quieter line, e.g. a clinic or a role. */
  detail?: string;
}

/** A name in a table with a round avatar of its initials. */
export function PersonCell({ name, detail }: PersonCellProps) {
  return (
    <span className="flex items-center gap-3">
      <PersonAvatar name={name} />
      <span className="min-w-0">
        <span className="block font-medium text-ink">{name}</span>
        {detail && <span className="block text-xs text-label">{detail}</span>}
      </span>
    </span>
  );
}
