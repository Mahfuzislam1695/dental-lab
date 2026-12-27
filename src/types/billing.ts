export const PLAN_IDS = ["starter", "pro", "enterprise"] as const;

export type PlanId = (typeof PLAN_IDS)[number];

/** Parts of the product a plan can include on top of ordering itself. */
export const PLAN_CAPABILITIES = ["analytics", "csvExport", "scanViewer"] as const;
export type PlanCapability = (typeof PLAN_CAPABILITIES)[number];

/**
 * A subscription plan a lab can be on. The three plans are fixed; the platform
 * admin edits their prices, limits and capabilities. `src/config/plans.ts`
 * holds the values a fresh installation starts with.
 */
export interface Plan {
  id: PlanId;
  name: string;
  description: string;
  /** Price per month in cents. */
  monthlyPrice: number;
  /** Employee accounts a lab may have; `null` means unlimited. */
  seats: number | null;
  /** Orders a client lab may place per calendar month; `null` means unlimited. */
  ordersPerMonth: number | null;
  /** What the plan unlocks; anything not listed is locked for its labs. */
  capabilities: PlanCapability[];
  /** Selling points shown on the pricing page. */
  features: string[];
}

export const SUBSCRIPTION_STATUSES = ["active", "past_due"] as const;
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

/** The plan a lab is on. Every lab has exactly one. */
export interface Subscription {
  _id: string;
  /** `_id` of the lab account. */
  labId: string;
  planId: PlanId;
  /** `past_due` while a renewal payment has failed and the grace period runs. */
  status: SubscriptionStatus;
  /** When the first failed renewal happened; `null` while payments are in order. */
  pastDueSince: string | null;
  startedAt: string;
  /** Start of the month being billed. */
  currentPeriodStart: string;
  currentPeriodEnd: string;
}

/** A charge for a subscription period. */
export interface Invoice {
  _id: string;
  /** Human readable sequential number. */
  invoiceNo: number;
  labId: string;
  planId: PlanId;
  /** Amount charged in cents. */
  amount: number;
  currency: string;
  last4: string;
  periodStart: string;
  periodEnd: string;
  createdAt: string;
}

/** The card a lab pays its subscription with. Only what a receipt shows is kept. */
export interface PaymentMethod {
  /** `_id` of the lab account. */
  labId: string;
  brand: string;
  last4: string;
  expMonth: number;
  /** Four-digit year. */
  expYear: number;
  updatedAt: string;
}

/** A lab's plan with how much of it is used right now. */
export interface BillingOverview {
  subscription: Subscription;
  plan: Plan;
  /** The card on file, or `null` when the lab has none. */
  paymentMethod: PaymentMethod | null;
  /** When the plan renews and what it will cost; `null` on a free plan. */
  nextCharge: { date: string; amount: number } | null;
  seatsUsed: number;
  ordersThisMonth: number;
  invoices: Invoice[];
}

/** One lab's subscription as the platform admin sees it. */
export interface LabSubscription {
  labId: string;
  labName: string;
  labType: "clientAdmin" | "serviceAdmin";
  labStatus: "ACTIVE" | "INACTIVE";
  plan: Plan;
  status: SubscriptionStatus;
  currentPeriodEnd: string;
  seatsUsed: number;
  ordersThisMonth: number;
  /** Everything the lab has paid for its subscription, in cents. */
  totalPaid: number;
}

/** Subscriptions of every lab, with the revenue they bring. Platform admin only. */
export interface SubscriptionReport {
  labs: LabSubscription[];
  /** Sum of the monthly prices of all active paid subscriptions, in cents. */
  monthlyRecurringRevenue: number;
  invoices: (Invoice & { labName: string })[];
}
