"use client";

import { useEffect } from "react";

import { useOrderWizardStore } from "../store";
import { OrderFormStep } from "./order-form-step";
import { OrderSuccess } from "./order-success";
import { PaymentStep } from "./payment-step";

/** "Add new order": the order form, then payment, then the confirmation. */
export function OrderWizard() {
  const step = useOrderWizardStore((state) => state.step);
  const placedOrder = useOrderWizardStore((state) => state.placedOrder);
  const reset = useOrderWizardStore((state) => state.reset);

  // The draft belongs to one visit: leaving the page discards it.
  useEffect(() => reset, [reset]);

  if (step === "success" && placedOrder) return <OrderSuccess order={placedOrder} />;
  if (step === "payment") return <PaymentStep />;
  return <OrderFormStep />;
}
