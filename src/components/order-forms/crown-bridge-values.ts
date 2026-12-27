import type { CrownBridgeFields, YesNo } from "@/types/order";

/**
 * Crown and bridge details as a form holds them: every value present, with
 * empty text or an empty list standing in for "not filled in".
 */
export type CrownBridgeFormValues = {
  [Key in keyof CrownBridgeFields]-?: NonNullable<CrownBridgeFields[Key]> extends string[]
    ? string[]
    : NonNullable<CrownBridgeFields[Key]> extends YesNo
      ? YesNo | ""
      : string;
};

const EMPTY_VALUES: CrownBridgeFormValues = {
  restorationType: "",
  brand_type: "",
  note: "",
  occlusion: "",
  contact: "",
  ofFoils: "",
  comments: "",
  marginAdaptation: "",
  labialMargin: "",
  ponticDesign: "",
  contacts: "",
  stampShade: "",
  bodyShade: "",
  chroma: "",
  cValue: "",
  translucency: "",
  characterization: "",
  surfaceAnatomy: "",
  halo: "",
  imagingmm: "",
  lvi: "",
  rl: "",
  mm: "",
  mm1: "",
  shiftMidline: "",
  prepMatrix: "",
  tempMatrix: "",
  incisalMatrix: "",
  biteMatrix: "",
  openingVertical: "",
  openingVerticalMm: "",
  LengthOfCentralsMm: "",
  preMm: "",
  post: "",
  articulatorDesired: "",
  imagingBeforeOption: [],
  diagnosticOption: [],
  articulatorOption: [],
  incisalEmbrasureOption: [],
};

/** Form values for saved details, or a blank form when there are none. */
export function toCrownBridgeFormValues(fields?: CrownBridgeFields): CrownBridgeFormValues {
  return { ...EMPTY_VALUES, ...fields };
}
