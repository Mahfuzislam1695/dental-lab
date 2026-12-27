import { toOptions, type Option } from "./option";

export const DIAGNOSTIC_OPTIONS: string[] = [
  "Perform wax-up",
  "Use golden proportion",
  "Follow imaging",
  "Prep model",
  "Crown lengthening",
];

export const IMAGING_OPTIONS: string[] = [
  "Symmetry bite",
  "Use golden proportion",
  "Match existing",
  "Make ideal",
  "LVI fixed orthotic",
  "LVI removable orthotic",
  "Crown lengthening",
];

export const ARTICULATOR_OPTIONS: string[] = ["Acculiner", "Stratos"];

export const INCISAL_EMBRASURE_OPTIONS: string[] = ["Rounded", "Square", "Open", "Close"];

export const MARGIN_ADAPTATIONS: Option[] = toOptions([
  "Exactly to finish line",
  "Slight overextension",
]);

export const LABIAL_MARGINS: Option[] = toOptions([
  "Fine gold collar",
  "Porcelain butt margin",
  "Porcelain to margin",
  "Combination",
  "360@ butt margin",
]);

export const PONTIC_DESIGNS: Option[] = toOptions([
  "Harmony",
  "Cone/bullet",
  "Hygenic",
  "Ridgelap",
  "Modified ridgelap",
]);

/** Embrasure contacts. "normal" is stored in lower case by existing orders. */
export const EMBRASURE_CONTACTS: Option[] = [
  { name: "Broad", value: "Broad" },
  { name: "Normal", value: "normal" },
  { name: "Point", value: "Point" },
];

export const YES_NO_OPTIONS: Option[] = [
  { name: "Yes", value: "yes" },
  { name: "No", value: "no" },
];
