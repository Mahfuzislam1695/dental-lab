/** Shared looks of the links that act as buttons on the public pages. */
const base =
  "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2";

/** Main action on a light surface. */
export const primaryLinkClass = `${base} bg-brand-solid text-white shadow-paper hover:bg-brand focus-visible:outline-brand-solid-fg`;

/** Second action on a light surface. */
export const quietLinkClass = `${base} border border-input bg-surface text-ink hover:border-brand-solid-fg hover:bg-pale-button focus-visible:outline-brand-solid-fg`;

/** Main action on the dark bands: the amber accent. */
export const accentLinkClass = `${base} bg-wax text-[#2a1a00] hover:bg-[#f7bd62] focus-visible:outline-white`;

/** Second action on the dark bands. */
export const ghostLinkClass = `${base} border border-white/30 text-white hover:bg-white/10 focus-visible:outline-white`;
