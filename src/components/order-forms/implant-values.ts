import type { DentalImplantFields } from "@/types/order";

/** Implant details as a form holds them: every value present, empty text for "not filled in". */
export type ImplantFormValues = Required<DentalImplantFields>;

const EMPTY_VALUES: ImplantFormValues = {
  implant: "",
  specifyImplant: "",
  restoration: "",
  products: "",
  denture: "",
  fixedImplant: "",
  attachment: "",
  fixedRemovable: "",
  customAbutment: "",
  facial: "",
  mesial: "",
  lingual: "",
  distal: "",
  abutmentMarginDesign: "",
  abutmentEmergency: "",
  typeOf: "",
  detailsOf: "",
  additional: "",
  procedure: "",
  teeth: "",
  tissue: "",
  implantsAndPontics: "",
};

/** Form values for saved details, or a blank form when there are none. */
export function toImplantFormValues(fields?: DentalImplantFields): ImplantFormValues {
  return { ...EMPTY_VALUES, ...fields };
}
