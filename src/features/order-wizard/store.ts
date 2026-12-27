import { create } from "zustand";

import type {
  CrownBridgeFields,
  DentalImplantFields,
  OrderFile,
  ServiceDetail,
} from "@/types/order";

import type { OrderFormValues } from "./schemas";

export type WizardStep = "form" | "payment" | "success";

export interface PlacedOrder {
  orderId: number;
  transactionId: string;
}

interface OrderWizardState {
  step: WizardStep;
  form: OrderFormValues;
  files: OrderFile[];
  /** One entry per tooth or arch. */
  services: ServiceDetail[];
  /** Optional crown and bridge details, by tooth number. */
  crownBridge: Record<number, CrownBridgeFields>;
  /** Optional implant details, by tooth number. */
  implants: Record<number, DentalImplantFields>;
  placedOrder: PlacedOrder | null;
}

interface OrderWizardActions {
  addServices: (services: ServiceDetail[]) => void;
  removeService: (target: number) => void;
  saveCrownBridge: (tooth: number, fields: CrownBridgeFields) => void;
  saveImplant: (tooth: number, fields: DentalImplantFields) => void;
  addFiles: (files: OrderFile[]) => void;
  removeFile: (id: string) => void;
  /** Stores the form values and moves on to the payment step. */
  submitForm: (form: OrderFormValues) => void;
  /** Returns from the payment step to the order form, keeping everything entered. */
  backToForm: () => void;
  /** Records the paid order and moves on to the success step. */
  completeOrder: (order: PlacedOrder) => void;
  reset: () => void;
}

const initialState: OrderWizardState = {
  step: "form",
  form: {
    patientId: "",
    dentistId: "",
    prescriptionComments: "",
    labSpecificationId: "",
    dueDate: "",
    priority: "standard",
    shippingMethod: "courier",
  },
  files: [],
  services: [],
  crownBridge: {},
  implants: {},
  placedOrder: null,
};

function withoutKey<TValue>(record: Record<number, TValue>, key: number): Record<number, TValue> {
  const { [key]: removed, ...rest } = record;
  return rest;
}

/** The order being put together on "Add new order", across its three steps. */
export const useOrderWizardStore = create<OrderWizardState & OrderWizardActions>()((set) => ({
  ...initialState,

  addServices: (services) =>
    set((state) => {
      const taken = new Set(state.services.map((service) => service.teethName));
      return {
        services: [
          ...state.services,
          ...services.filter((service) => !taken.has(service.teethName)),
        ],
      };
    }),

  // A tooth's details go with its service, so they never reach the order on their own.
  removeService: (target) =>
    set((state) => ({
      services: state.services.filter((service) => service.teethName !== target),
      crownBridge: withoutKey(state.crownBridge, target),
      implants: withoutKey(state.implants, target),
    })),

  saveCrownBridge: (tooth, fields) =>
    set((state) => ({ crownBridge: { ...state.crownBridge, [tooth]: fields } })),

  saveImplant: (tooth, fields) =>
    set((state) => ({ implants: { ...state.implants, [tooth]: fields } })),

  addFiles: (files) => set((state) => ({ files: [...state.files, ...files] })),

  removeFile: (id) => set((state) => ({ files: state.files.filter((file) => file.id !== id) })),

  submitForm: (form) => set({ form, step: "payment" }),

  backToForm: () => set({ step: "form" }),

  completeOrder: (placedOrder) => set({ placedOrder, step: "success" }),

  reset: () => set(initialState),
}));
