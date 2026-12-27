/**
 * How many records a list holds, and how many of them the search shows:
 * "9 patients", or "2 of 9 patients" while a search narrows the list.
 */
export function countLabel(total: number, noun: string, shown: number = total): string {
  const name = total === 1 ? noun : `${noun}s`;
  return shown === total ? `${total} ${name}` : `${shown} of ${total} ${name}`;
}
