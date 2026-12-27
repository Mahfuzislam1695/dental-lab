export const CURRENCIES = ["USD", "CAD", "EUR", "GBP"] as const;

export type Currency = (typeof CURRENCIES)[number];

/** Platform-wide rules, edited by the platform admin. */
export interface Settings {
  /** Hours a delivered order waits for the client lab before it completes on its own. */
  autoCompleteHours: number;
  /** Surcharge on the order subtotal for rush priority, in percent. */
  rushFeePercent: number;
  /** Days after completion in which a client lab may ask for a free remake; 0 switches remakes off. */
  remakeWindowDays: number;
  currency: Currency;
}
