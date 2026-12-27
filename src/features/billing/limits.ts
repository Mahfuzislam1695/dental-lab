import { getPlan, isLimitReached } from "@/config/plans";
import { ApiError } from "@/lib/api-error";
import type { Database } from "@/lib/mock/db";
import { getLabId, isPlatformRole } from "@/lib/roles";
import type { Plan, Subscription } from "@/types/billing";
import type { User } from "@/types/user";

/** Plans apply to labs. Platform staff work without limits. */
export function findSubscription(db: Database, labId: string): Subscription | undefined {
  return db.subscriptions.find((subscription) => subscription.labId === labId);
}

/** The plan of the lab a user acts for, or `undefined` for platform staff. */
export function findPlan(db: Database, user: User): Plan | undefined {
  if (isPlatformRole(user.userRole)) return undefined;
  const subscription = findSubscription(db, getLabId(user));
  return subscription && getPlan(subscription.planId);
}

/** Employee accounts of a lab. The lab account itself does not take a seat. */
export function countSeats(db: Database, labId: string): number {
  return db.users.filter((user) => user.createId === labId).length;
}

/** Orders a lab placed in the calendar month of `now`. Cancelled orders do not count. */
export function countOrdersThisMonth(db: Database, labId: string, now: Date): number {
  return db.orders.filter((order) => {
    if (order.labId !== labId || order.status === "CANCELLED") return false;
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
