import { endOfMonth, startOfMonth } from "date-fns";

import { getPlan } from "@/config/plans";
import { chargeCard } from "@/features/payments/api";
import type { CardInput } from "@/lib/payment";
import { ApiError } from "@/lib/api-error";
import { readDb, updateDb, type Database } from "@/lib/mock/db";
import { requireCurrentUser } from "@/lib/mock/guards";
import { createId } from "@/lib/mock/id";
import { latency } from "@/lib/mock/latency";
import type { BillingOverview, PlanId, Subscription } from "@/types/billing";
import type { User } from "@/types/user";

import { countOrdersThisMonth, countSeats, findSubscription } from "./limits";
import { planIdSchema } from "./schemas";

/** Billing belongs to the lab account itself, not to its employees. */
function requireLabAdmin(db: Database): User {
  const me = requireCurrentUser(db);
  if (me.userRole !== "clientAdmin" && me.userRole !== "serviceAdmin") {
    throw new ApiError("UNAUTHORIZED", "You are not authorized");
  }
  return me;
}

function requireSubscription(db: Database, labId: string): Subscription {
  const subscription = findSubscription(db, labId);
  if (!subscription) throw new ApiError("NOT_FOUND", "This lab has no subscription");
  return subscription;
}

function toOverview(db: Database, lab: User): BillingOverview {
  const subscription = requireSubscription(db, lab._id);
  return {
    subscription,
    plan: getPlan(subscription.planId),
    seatsUsed: countSeats(db, lab._id),
    ordersThisMonth: countOrdersThisMonth(db, lab._id, new Date()),
    invoices: db.invoices
      .filter((invoice) => invoice.labId === lab._id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  };
}

/** The signed-in lab's plan, usage and invoices. */
export async function getBillingOverview(): Promise<BillingOverview> {
  await latency();
  const db = readDb();
  return toOverview(db, requireLabAdmin(db));
}

/**
 * Moves the lab to another plan. Paid plans charge the card for the current
 * month; a plan too small for the lab's current team is refused.
 */
export async function changePlan(input: {
  planId: PlanId;
  card?: CardInput;
}): Promise<BillingOverview> {
  const plan = getPlan(planIdSchema.parse(input.planId));
  const before = readDb();
  const lab = requireLabAdmin(before);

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
    if (!input.card) throw new ApiError("VALIDATION", "A card is required for a paid plan");
    last4 = (await chargeCard(input.card)).last4;
  } else {
    await latency();
  }

  return updateDb((db) => {
    const me = requireLabAdmin(db);
    const subscription = requireSubscription(db, me._id);
    const now = new Date();
    subscription.planId = plan.id;
    subscription.currentPeriodStart = startOfMonth(now).toISOString();
    subscription.currentPeriodEnd = endOfMonth(now).toISOString();

    if (plan.monthlyPrice > 0) {
      db.invoices.push({
        _id: createId(),
        invoiceNo: db.counters.invoiceNo++,
        labId: me._id,
        planId: plan.id,
        amount: plan.monthlyPrice,
        currency: db.settings.currency,
        last4,
        periodStart: subscription.currentPeriodStart,
        periodEnd: subscription.currentPeriodEnd,
        createdAt: now.toISOString(),
      });
    }
    return toOverview(db, me);
  });
}
