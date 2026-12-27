import { chargeCard } from "@/features/payments/api";
import { toCents } from "@/lib/format";
import { cardSchema, DECLINED_CARD_NUMBER, type CardInput } from "@/lib/payment";
import { ApiError } from "@/lib/api-error";
import { recordAudit } from "@/lib/mock/audit";
import { readDb, updateDb, type Database } from "@/lib/mock/db";
import { requireCurrentUser } from "@/lib/mock/guards";
import { latency } from "@/lib/mock/latency";
import type {
  BillingOverview,
  PaymentMethod,
  Plan,
  PlanCapability,
  PlanId,
  Subscription,
  SubscriptionReport,
} from "@/types/billing";
import type { User } from "@/types/user";

import {
  addInvoice,
  countOrdersThisMonth,
  countSeats,
  findPlan,
  findSubscription,
  getBillingPeriod,
  getCapabilities,
  getStoredPlan,
  hasDueSubscriptions,
  renewDueSubscriptions,
} from "./limits";
import { planIdSchema, planSchema, type PlanInput } from "./schemas";

const UNAUTHORIZED = () => new ApiError("UNAUTHORIZED", "You are not authorized");

/** Billing belongs to the lab account itself, not to its employees. */
function requireLabAdmin(db: Database): User {
  const me = requireCurrentUser(db);
  if (me.userRole !== "clientAdmin" && me.userRole !== "serviceAdmin") throw UNAUTHORIZED();
  return me;
}

function requireSubscription(db: Database, labId: string): Subscription {
  const subscription = findSubscription(db, labId);
  if (!subscription) throw new ApiError("NOT_FOUND", "This lab has no subscription");
  return subscription;
}

/** The database with every subscription renewed whose period has ended. */
function readBillingDb(): Database {
  const db = readDb();
  const now = new Date();
  if (!hasDueSubscriptions(db, now)) return db;
  return updateDb((draft) => {
    renewDueSubscriptions(draft, now);
    return draft;
  });
}

function findPaymentMethod(db: Database, labId: string): PaymentMethod | null {
  const stored = db.paymentMethods.find((method) => method.labId === labId);
  if (!stored) return null;
  // Whether the card will be declined is the gateway's knowledge, not the lab's.
  const { declines, ...paymentMethod } = stored;
  return paymentMethod;
}

function toOverview(db: Database, lab: User): BillingOverview {
  const subscription = requireSubscription(db, lab._id);
  const plan = getStoredPlan(db, subscription.planId);
  return {
    subscription,
    plan,
    paymentMethod: findPaymentMethod(db, lab._id),
    nextCharge:
      plan.monthlyPrice > 0
        ? { date: subscription.currentPeriodEnd, amount: plan.monthlyPrice }
        : null,
    seatsUsed: countSeats(db, lab._id),
    ordersThisMonth: countOrdersThisMonth(db, lab._id, new Date()),
    invoices: db.invoices
      .filter((invoice) => invoice.labId === lab._id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  };
}

/** The plans labs can choose from, as the platform admin last saved them. Public. */
export async function listPlans(): Promise<Plan[]> {
  await latency(150);
  return readDb().plans;
}

/** Changes the terms of a plan. Labs on the plan follow the new terms from then on. */
export async function updatePlan(id: PlanId, input: PlanInput): Promise<Plan> {
  await latency();
  const planId = planIdSchema.parse(id);
  const data = planSchema.parse(input);
  return updateDb((db) => {
    const me = requireCurrentUser(db);
    if (me.userRole !== "admin") throw UNAUTHORIZED();
    const plan = getStoredPlan(db, planId);
    Object.assign(plan, {
      name: data.name,
      description: data.description,
      monthlyPrice: toCents(data.monthlyPrice),
      seats: data.seats === "" ? null : Number(data.seats),
      ordersPerMonth: data.ordersPerMonth === "" ? null : Number(data.ordersPerMonth),
      capabilities: data.capabilities,
      features: data.features
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
    } satisfies Omit<Plan, "id">);
    recordAudit(
      db,
      me,
      "plan.updated",
      { type: "plan", id: plan.id },
      `Updated the ${plan.name} plan`
    );
    return plan;
  });
}

/** What the signed-in user's plan includes. Platform staff have everything. */
export interface Entitlements {
  /** `null` for platform staff, who are on no plan. */
  plan: Plan | null;
  capabilities: PlanCapability[];
}

export async function getEntitlements(): Promise<Entitlements> {
  await latency(150);
  const db = readBillingDb();
  const me = requireCurrentUser(db);
  return { plan: findPlan(db, me) ?? null, capabilities: getCapabilities(db, me) };
}

/** The signed-in lab's plan, usage, card and invoices. */
export async function getBillingOverview(): Promise<BillingOverview> {
  await latency();
  const db = readBillingDb();
  return toOverview(db, requireLabAdmin(db));
}

const CARD_BRANDS: [prefix: RegExp, brand: string][] = [
  [/^4/, "Visa"],
  [/^(5[1-5]|2[2-7])/, "Mastercard"],
  [/^3[47]/, "American Express"],
  [/^6/, "Discover"],
];

/** Keeps what a receipt shows of a card; the number and the security code are not stored. */
function rememberCard(db: Database, labId: string, input: CardInput): void {
  const card = cardSchema.parse(input);
  const [month, year] = card.expiry.split("/").map(Number);
  db.paymentMethods = db.paymentMethods.filter((method) => method.labId !== labId);
  db.paymentMethods.push({
    labId,
    brand: CARD_BRANDS.find(([prefix]) => prefix.test(card.number))?.[1] ?? "Card",
    last4: card.number.slice(-4),
    expMonth: month,
    expYear: 2000 + year,
    updatedAt: new Date().toISOString(),
    declines: card.number === DECLINED_CARD_NUMBER,
  });
}

/**
 * Moves the lab to another plan. A paid plan charges a card for the current
 * month: the one given, which is then kept on file, or the one already on
 * file. A plan too small for the lab's current team is refused.
 */
export async function changePlan(input: {
  planId: PlanId;
  card?: CardInput;
}): Promise<BillingOverview> {
  const planId = planIdSchema.parse(input.planId);

  const before = readBillingDb();
  const lab = requireLabAdmin(before);
  const plan = getStoredPlan(before, planId);
  if (requireSubscription(before, lab._id).planId === plan.id) {
    throw new ApiError("VALIDATION", "The lab is already on this plan");
  }
  const seatsUsed = countSeats(before, lab._id);
  if (plan.seats !== null && seatsUsed > plan.seats) {
    throw new ApiError(
      "PLAN_LIMIT",
      `The ${plan.name} plan allows ${plan.seats} employees; this lab has ${seatsUsed}`
    );
  }

  let last4 = "";
  if (plan.monthlyPrice > 0) {
    if (!lab.emailVerified) {
      throw new ApiError("EMAIL_NOT_VERIFIED", "Confirm your email address first");
    }
    const onFile = before.paymentMethods.find((method) => method.labId === lab._id);
    if (input.card) {
      last4 = (await chargeCard(input.card)).last4;
    } else if (!onFile) {
      throw new ApiError("VALIDATION", "A card is required for a paid plan");
    } else {
      await latency(1200);
      if (onFile.declines) throw new ApiError("CARD_DECLINED", "Your card was declined.");
      last4 = onFile.last4;
    }
  } else {
    await latency();
  }

  return updateDb((db) => {
    const me = requireLabAdmin(db);
    const subscription = requireSubscription(db, me._id);
    const previous = getStoredPlan(db, subscription.planId);
    const period = getBillingPeriod(new Date());

    subscription.planId = plan.id;
    subscription.status = "active";
    subscription.pastDueSince = null;
    subscription.currentPeriodStart = period.start;
    subscription.currentPeriodEnd = period.end;
    if (input.card && plan.monthlyPrice > 0) rememberCard(db, me._id, input.card);
    if (plan.monthlyPrice > 0) addInvoice(db, subscription, last4);
    recordAudit(
      db,
      me,
      "billing.plan_changed",
      { type: "lab", id: me._id },
      `Changed the plan from ${previous.name} to ${plan.name}`
    );
    return toOverview(db, me);
  });
}

/**
 * Puts a card on file for the lab's subscription, replacing the one before.
 * A subscription that was past due is paid with it straight away.
 */
export async function savePaymentMethod(input: CardInput): Promise<BillingOverview> {
  cardSchema.parse(input);
  await latency(600);
  return updateDb((db) => {
    const me = requireLabAdmin(db);
    rememberCard(db, me._id, input);
    renewDueSubscriptions(db, new Date());
    recordAudit(
      db,
      me,
      "billing.card_updated",
      { type: "lab", id: me._id },
      "Saved a card for the subscription"
    );
    return toOverview(db, me);
  });
}

/** Takes the card off file. A paid plan needs one, so it has to be left first. */
export async function removePaymentMethod(): Promise<BillingOverview> {
  await latency();
  return updateDb((db) => {
    const me = requireLabAdmin(db);
    const subscription = requireSubscription(db, me._id);
    if (getStoredPlan(db, subscription.planId).monthlyPrice > 0) {
      throw new ApiError("VALIDATION", "A paid plan needs a card. Switch to the free plan first");
    }
    db.paymentMethods = db.paymentMethods.filter((method) => method.labId !== me._id);
    recordAudit(
      db,
      me,
      "billing.card_updated",
      { type: "lab", id: me._id },
      "Removed the card of the subscription"
    );
    return toOverview(db, me);
  });
}

/** Every lab's subscription and the revenue they bring. Platform admin only. */
export async function getSubscriptionReport(): Promise<SubscriptionReport> {
  await latency();
  const db = readBillingDb();
  if (requireCurrentUser(db).userRole !== "admin") throw UNAUTHORIZED();

  const now = new Date();
  const labs = db.users.filter((user) => user.lab === true);
  const nameOf = (labId: string): string =>
    labs.find((lab) => lab._id === labId)?.firstName ?? "Deleted lab";

  const rows = labs.flatMap((lab) => {
    const subscription = findSubscription(db, lab._id);
    if (!subscription) return [];
    return [
      {
        labId: lab._id,
        labName: lab.firstName,
        labType:
          lab.userRole === "serviceAdmin" ? ("serviceAdmin" as const) : ("clientAdmin" as const),
        labStatus: lab.status,
        plan: getStoredPlan(db, subscription.planId),
        status: subscription.status,
        currentPeriodEnd: subscription.currentPeriodEnd,
        seatsUsed: countSeats(db, lab._id),
        ordersThisMonth: countOrdersThisMonth(db, lab._id, now),
        totalPaid: db.invoices
          .filter((invoice) => invoice.labId === lab._id)
          .reduce((sum, invoice) => sum + invoice.amount, 0),
      },
    ];
  });

  return {
    labs: rows,
    monthlyRecurringRevenue: rows
      .filter((row) => row.status === "active" && row.labStatus === "ACTIVE")
      .reduce((sum, row) => sum + row.plan.monthlyPrice, 0),
    invoices: db.invoices
      .map((invoice) => ({ ...invoice, labName: nameOf(invoice.labId) }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  };
}
