/** A selectable choice whose stored value can differ from its label. */
export interface Option {
  /** Text shown to the user. */
  name: string;
  /** Value stored on the order. */
  value: string;
}

/** Choices whose label and stored value are the same text. */
export function toOptions(values: readonly string[]): Option[] {
  return values.map((value) => ({ name: value, value }));
}
