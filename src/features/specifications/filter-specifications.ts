import type { Specification } from "@/types/specification";

/** Specifications whose title contains the search text, ignoring case. */
export function filterSpecifications(
  specifications: Specification[],
  search: string
): Specification[] {
  const term = search.trim().toLowerCase();
  return specifications.filter((specification) => specification.title.toLowerCase().includes(term));
}
