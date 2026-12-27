"use client";

import { useFormContext, useWatch } from "react-hook-form";

import { COUNTRIES } from "@/lib/constants/countries";

import { fieldA11y, FormField, FormSectionTitle } from "./form-field";
import { UnderlineInput, UnderlineSelect } from "./underline-controls";

interface AddressValues {
  country: string;
  stateName: string;
  city: string;
  zipCode: string;
}

/**
 * Country, state, city and zip code inputs. The state list follows the chosen
 * country. Must be rendered inside a react-hook-form `<FormProvider>` whose
 * values include the four address fields.
 */
export function AddressFields({ required = false }: { required?: boolean }) {
  const {
    register,
    control,
    setValue,
    formState: { errors },
  } = useFormContext<AddressValues>();
  const country = useWatch({ control, name: "country" });
  const states = COUNTRIES.find((entry) => entry.country === country)?.states ?? [];
  const mark = required ? "*" : "";

  return (
    <div>
      <FormSectionTitle>Address</FormSectionTitle>
      <FormField label={`Country${mark}`} htmlFor="country" error={errors.country?.message}>
        <UnderlineSelect
          {...fieldA11y("country", errors.country?.message)}
          {...register("country", {
            // A state only makes sense within its country.
            onChange: () => setValue("stateName", ""),
          })}
        >
          <option value="" />
          {COUNTRIES.map((entry) => (
            <option key={entry.country} value={entry.country}>
              {entry.country}
            </option>
          ))}
        </UnderlineSelect>
      </FormField>
      <FormField label={`State${mark}`} htmlFor="stateName" error={errors.stateName?.message}>
        <UnderlineSelect
          {...fieldA11y("stateName", errors.stateName?.message)}
          {...register("stateName")}
        >
          <option value="" />
          {states.map((state) => (
            <option key={state.name} value={state.name}>
              {state.name}
            </option>
          ))}
        </UnderlineSelect>
      </FormField>
      <FormField label={`City${mark}`} htmlFor="city" error={errors.city?.message}>
        <UnderlineInput {...fieldA11y("city", errors.city?.message)} {...register("city")} />
      </FormField>
      <FormField label={`Zip code${mark}`} htmlFor="zipCode" error={errors.zipCode?.message}>
        <UnderlineInput
          {...fieldA11y("zipCode", errors.zipCode?.message)}
          {...register("zipCode")}
        />
      </FormField>
    </div>
  );
}
