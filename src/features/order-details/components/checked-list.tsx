import { SquareCheck } from "lucide-react";

/** The options ticked on the order form, each with a pale check mark. */
export function CheckedList({ items = [], label }: { items?: string[]; label: string }) {
  if (items.length === 0) return null;

  return (
    <ul aria-label={label} className="font-medium">
      {items.map((item) => (
        <li key={item} className="flex items-center gap-2 pb-2">
          <SquareCheck aria-hidden className="size-5 shrink-0 text-toggle" />
          {item}
        </li>
      ))}
    </ul>
  );
}
