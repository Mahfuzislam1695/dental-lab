import type { CrownBridgeFormValues } from "@/components/order-forms/crown-bridge-values";
import type { ImplantFormValues } from "@/components/order-forms/implant-values";
import type { CrownBridgeFields, DentalImplantFields, ServiceDetail } from "@/types/order";

import { crownBridgeDetailSchema, dentalImplantDetailSchema } from "./schemas";

const toothKey = { index: true, teethName: true } as const;
const crownBridgeFieldsSchema = crownBridgeDetailSchema.omit(toothKey);
const implantFieldsSchema = dentalImplantDetailSchema.omit(toothKey);

/** Forms hold "" and [] for values nobody filled in; orders store only real answers. */
function dropBlanks(values: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(values).filter(([, value]) =>
      Array.isArray(value) ? value.length > 0 : value !== "" && value != null
    )
  );
}

export function toCrownBridgeFields(values: CrownBridgeFormValues): CrownBridgeFields {
  return crownBridgeFieldsSchema.parse(dropBlanks(values));
}

export function toImplantFields(values: ImplantFormValues): DentalImplantFields {
  return implantFieldsSchema.parse(dropBlanks(values));
}

/** True when at least one detail was filled in. */
export function hasDetails(fields: CrownBridgeFields | DentalImplantFields): boolean {
  return Object.keys(fields).length > 0;
}

interface ToothKey {
  index: number;
  teethName: number;
}

/** Attaches each saved detail to its tooth, with the tooth's position among the services. */
export function toDetailList<TFields>(
  services: ServiceDetail[],
  details: Record<number, TFields>
): (TFields & ToothKey)[] {
  return services.flatMap((service, index) => {
    const fields = details[service.teethName];
    return fields ? [{ ...fields, index, teethName: service.teethName }] : [];
  });
}

/** The reverse of `toDetailList`: stored details as editable fields, by tooth number. */
export function toDetailRecord<TDetail extends ToothKey>(
  details: TDetail[]
): Record<number, Omit<TDetail, keyof ToothKey>> {
  return Object.fromEntries(details.map(({ index, teethName, ...fields }) => [teethName, fields]));
}
