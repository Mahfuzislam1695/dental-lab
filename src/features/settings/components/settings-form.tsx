"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormActions } from "@/components/shared/form-layout";
import { SolidButton } from "@/components/shared/solid-button";
import { UnderlineInput, UnderlineSelect } from "@/components/shared/underline-controls";
import { CURRENCIES, type Currency, type Settings } from "@/types/settings";

import { useSaveSettingsMutation } from "../queries";
import { settingsSchema, type SettingsInput } from "../schemas";
import { SettingField, settingA11y } from "./setting-field";

const CURRENCY_LABELS: Record<Currency, string> = {
  USD: "US dollar (USD)",
  CAD: "Canadian dollar (CAD)",
  EUR: "Euro (EUR)",
  GBP: "Pound sterling (GBP)",
};

/** The platform admin's form for the rules that decide prices and deadlines. */
export function SettingsForm({ settings }: { settings: Settings }) {
  const saveSettings = useSaveSettingsMutation();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SettingsInput>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      autoCompleteHours: String(settings.autoCompleteHours),
      rushFeePercent: String(settings.rushFeePercent),
      remakeWindowDays: String(settings.remakeWindowDays),
      currency: settings.currency,
    },
  });

  const onSubmit = (values: SettingsInput) => {
    saveSettings.mutate(values, {
      onSuccess: () => toast.success("Settings saved"),
      onError: () => toast.error("Couldn't save the settings"),
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className="md:w-1/2">
        <SettingField
          label="Auto-complete period (hours)*"
          htmlFor="autoCompleteHours"
          hint="A delivered order completes on its own after this many hours if the client lab does not respond."
          error={errors.autoCompleteHours?.message}
        >
          <UnderlineInput
            inputMode="numeric"
            autoComplete="off"
            {...settingA11y("autoCompleteHours", errors.autoCompleteHours?.message)}
            {...register("autoCompleteHours")}
          />
        </SettingField>
        <SettingField
          label="Rush fee (%)*"
          htmlFor="rushFeePercent"
          hint="Added to the order subtotal when an order is placed with rush priority."
          error={errors.rushFeePercent?.message}
        >
          <UnderlineInput
            inputMode="numeric"
            autoComplete="off"
            {...settingA11y("rushFeePercent", errors.rushFeePercent?.message)}
            {...register("rushFeePercent")}
          />
        </SettingField>
        <SettingField
          label="Remake period (days)*"
          htmlFor="remakeWindowDays"
          hint="A client lab can request a free remake of faulty work for this many days after an order is completed. 0 switches remakes off."
          error={errors.remakeWindowDays?.message}
        >
          <UnderlineInput
            inputMode="numeric"
            autoComplete="off"
            {...settingA11y("remakeWindowDays", errors.remakeWindowDays?.message)}
            {...register("remakeWindowDays")}
          />
        </SettingField>
        <SettingField
          label="Currency*"
          htmlFor="currency"
          hint="Prices of services and plans are shown and charged in this currency."
          error={errors.currency?.message}
        >
          <UnderlineSelect
            {...settingA11y("currency", errors.currency?.message)}
            {...register("currency")}
          >
            {CURRENCIES.map((currency) => (
              <option key={currency} value={currency}>
                {CURRENCY_LABELS[currency]}
              </option>
            ))}
          </UnderlineSelect>
        </SettingField>
      </div>
      <FormActions className="md:w-1/2">
        <SolidButton type="submit" loading={saveSettings.isPending}>
          Save Settings
        </SolidButton>
      </FormActions>
    </form>
  );
}
