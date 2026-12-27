import { DEFAULT_PLAN_ID, isLimitReached } from "@/config/plans";
import { ApiError } from "@/lib/api-error";
import type { Database } from "@/lib/mock/db";
import { createId } from "@/lib/mock/id";
import { getLabId, isPlatformRole } from "@/lib/roles";
import {
  PLAN_CAPABILITIES,
  type Plan,
  type PlanCapability,
  type PlanId,
  type Subscription,
} from "@/types/billing";
import type { User } from "@/types/user";

/** A plan as the platform admin last saved it. */
export function getStoredPlan(db: Database, id: PlanId): Plan {
  const plan = db.plans.find((candidate) => candidate.id === id);
  if (!plan) throw new ApiError("NOT_FOUND", `Unknown plan: ${id}`);
  return plan;
}

/** Plans apply to labs. Platform staff work without limits. */
export function findSubscription(db: Database, labId: string): Subscription | undefined {
  return db.subscriptions.find((subscription) => subscription.labId === labId);
}

/** The plan of the lab a user acts for, or `undefined` for platform staff. */
export function findPlan(db: Database, user: User): Plan | undefined {
  if (isPlatformRole(user.userRole)) return undefined;
  const subscription = findSubscription(db, getLabId(user));
  return subscription && getStoredPlan(db, subscription.planId);
}

/** Employee accounts of a lab. The lab account itself does not take a seat. */
export function countSeats(db: Database, labId: string): number {
  return db.users.filter((user) => user.createId === labId).length;
}

/**
 * Orders a lab placed in the calendar month of `now`. Cancelled orders and
 * free remakes do not count.
 */
export function countOrdersThisMonth(db: Database, labId: string, now: Date): number {
  return db.orders.filter((order) => {
    if (order.labId !== labId || order.status === "CANCELLED" || order.remakeOf !== null) {
      return false;
    }
    const createdAt = new Date(order.createdAt);
    return createdAt.getFullYear() === now.getFullYear() && createdAt.getMonth() === now.getMonth();
  }).length;
}

/** Throws `PLAN_LIMIT` when the admin's lab has no free employee seat. */
export function assertSeatAvailable(db: Database, admin: User): void {
  const plan = findPlan(db, admin);
  if (plan && isLimitReached(plan.seats, countSeats(db, getLabId(admin)))) {
    throw new ApiError("PLAN_LIMIT", `The ${plan.name} plan allows ${plan.seats} employees`);
  }
}

/** Throws `PLAN_LIMIT` when the user's lab has used up its orders for this month. */
export function assertOrderAllowed(db: Database, user: User): void {
  const plan = findPlan(db, user);
  if (
    plan &&
    isLimitReached(plan.ordersPerMonth, countOrdersThisMonth(db, getLabId(user), new Date()))
  ) {
    throw new ApiError(
      "PLAN_LIMIT",
      `The ${plan.name} plan allows ${plan.ordersPerMonth} orders per month`
    );
  }
}

/** What a user may use beyond ordering: everything for platform staff, the plan's list for a lab. */
export function getCapabilities(db: Database, user: User): PlanCapability[] {
  if (isPlatformRole(user.userRole)) return [...PLAN_CAPABILITIES];
  return findPlan(db, user)?.capabilities ?? [];
}

/** Throws `FEATURE_LOCKED` when the user's plan does not include a capability. */
export function assertCapability(db: Database, user: User, capability: PlanCapability): void {
  if (!getCapabilities(db, user).includes(capability)) {
    throw new ApiError("FEATURE_LOCKED", "This feature is not part of the lab's plan");
  }
}

/** Days a lab keeps its paid plan after a renewal payment failed. */
export const PAST_DUE_GRACE_DAYS = 7;

/** The calendar month `now` falls in, as a billing period. */
export function getBillingPeriod(now: Date): { start: string; end: string } {
  return {
    start: new Date(now.getFullYear(), now.getMonth(), 1).toISOString(),
    end: new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999).toISOString(),
  };
}

/** Stores the invoice of a subscription charge. */
export function addInvoice(db: Database, subscription: Subscription, last4: string): void {
  db.invoices.push({
    _id: createId(),
    invoiceNo: db.counters.invoiceNo++,
    labId: subscription.labId,
    planId: subscription.planId,
    amount: getStoredPlan(db, subscription.planId).monthlyPrice,
    currency: db.settings.currency,
    last4,
    periodStart: subscription.currentPeriodStart,
    periodEnd: subscription.currentPeriodEnd,
    createdAt: new Date().toISOString(),
  });
}

const GRACE_MS = PAST_DUE_GRACE_DAYS * 24 * 60 * 60 * 1000;

function hasWorkingCard(db: Database, labId: string): boolean {
  return db.paymentMethods.some((method) => method.labId === labId && !method.declines);
}

/** True when a subscription's period has ended and renewing it would change something. */
function isDue(db: Database, subscription: Subscription, now: Date): boolean {
  if (new Date(subscription.currentPeriodEnd) >= now) return false;
  if (subscription.status !== "past_due" || !subscription.pastDueSince) return true;
  // A past-due subscription moves on when a working card arrives or the grace period ends.
  return (
    hasWorkingCard(db, subscription.labId) ||
    now.getTime() > new Date(subscription.pastDueSince).getTime() + GRACE_MS
  );
}

/** True when at least one subscription has to be renewed, i.e. reading is not enough. */
export function hasDueSubscriptions(db: Database, now: Date): boolean {
  return db.subscriptions.some((subscription) => isDue(db, subscription, now));
}

/**
 * Renews every subscription whose period has ended. A server runs this from
 * its payment provider's events; here it runs whenever billing is read.
 *
 * A free plan simply moves to the current month. A paid plan charges the card
 * on file for the current month. Without a working card the subscription is
 * past due, and once the grace period is over the lab falls back to the free plan.
 */
export function renewDueSubscriptions(db: Database, now: Date): void {
  const period = getBillingPeriod(now);
  for (const subscription of db.subscriptions) {
    if (!isDue(db, subscription, now)) continue;

    const startPeriod = (): void => {
      subscription.status = "active";
      subscription.pastDueSince = null;
      subscription.currentPeriodStart = period.start;
      subscription.currentPeriodEnd = period.end;
    };
    const card = db.paymentMethods.find((method) => method.labId === subscription.labId);

    if (getStoredPlan(db, subscription.planId).monthlyPrice === 0) {
      startPeriod();
    } else if (card && !card.declines) {
      startPeriod();
      addInvoice(db, subscription, card.last4);
    } else if (subscription.status === "past_due") {
      // The grace period is over: the lab keeps working, on the free plan.
      subscription.planId = DEFAULT_PLAN_ID;
      startPeriod();
    } else {
      subscription.status = "past_due";
      subscription.pastDueSince = subscription.currentPeriodEnd;
    }
  }
}
