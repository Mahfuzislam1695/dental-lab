import { assertSeatAvailable } from "@/features/billing/limits";
import { ApiError } from "@/lib/api-error";
import { newAccountDefaults, type CreatedAccount } from "@/lib/mock/accounts";
import { recordAudit } from "@/lib/mock/audit";
import { readDb, updateDb } from "@/lib/mock/db";
import { findUserOrThrow, isEmailTaken, requireCurrentUser, toPublicUser } from "@/lib/mock/guards";
import { createId } from "@/lib/mock/id";
import { createInvitation, removeAccountTraces } from "@/lib/mock/invitations";
import { latency } from "@/lib/mock/latency";
import { closeSessions } from "@/lib/mock/sessions";
import { getCreatableEmployeeRole, isPlatformRole, ROLE_LABELS } from "@/lib/roles";
import { getSessionToken } from "@/lib/session";
import type { PublicUser, User } from "@/types/user";

import {
  changePasswordSchema,
  createEmployeeSchema,
  notificationPreferencesSchema,
  updateEmployeeSchema,
  updateProfileSchema,
  type ChangePasswordInput,
  type CreateEmployeeInput,
  type NotificationPreferencesInput,
  type UpdateEmployeeInput,
  type UpdateProfileInput,
} from "./schemas";

/** Employees created by the signed-in admin. */
export async function listEmployees(): Promise<PublicUser[]> {
  await latency();
  const db = readDb();
  const me = requireCurrentUser(db);
  return db.users.filter((user) => user.createId === me._id).map(toPublicUser);
}

/** One employee of the signed-in admin. */
export async function getEmployee(id: string): Promise<PublicUser> {
  await latency();
  const db = readDb();
  const me = requireCurrentUser(db);
  const user = findUserOrThrow(db, id);
  if (user.createId !== me._id) throw new ApiError("NOT_FOUND", "User not found");
  return toPublicUser(user);
}

/**
 * Creates an employee under the signed-in admin. The account has no password:
 * its owner chooses one through the invitation that is sent to the address.
 */
export async function createEmployee(
  input: CreateEmployeeInput
): Promise<CreatedAccount<PublicUser>> {
  await latency();
  const data = createEmployeeSchema.parse(input);
  return updateDb((db) => {
    const me = requireCurrentUser(db);
    if (getCreatableEmployeeRole(me.userRole) !== data.userRole) {
      throw new ApiError("VALIDATION", "This role cannot be created by the current user");
    }
    if (isEmailTaken(db, data.emailAddress)) {
      throw new ApiError("DUPLICATE_EMAIL", "Email address already exist");
    }
    assertSeatAvailable(db, me);

    const user: User = {
      ...data,
      ...newAccountDefaults(true),
      _id: createId(),
      userId: db.counters.userId++,
      password: "",
      createId: me._id,
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    recordAudit(
      db,
      me,
      "user.invited",
      { type: "user", id: user._id },
      `Invited ${user.emailAddress} as ${ROLE_LABELS[user.userRole]}`
    );
    return { account: toPublicUser(user), invitation: createInvitation(db, user) };
  });
}

export async function updateEmployee(id: string, input: UpdateEmployeeInput): Promise<PublicUser> {
  await latency();
  const data = updateEmployeeSchema.parse(input);
  return updateDb((db) => {
    const me = requireCurrentUser(db);
    const user = findUserOrThrow(db, id);
    if (user.createId !== me._id) throw new ApiError("NOT_FOUND", "User not found");
    if (isEmailTaken(db, data.emailAddress, id)) {
      throw new ApiError("DUPLICATE_EMAIL", "Email address already exist");
    }
    // Only the platform admin may move an account, and only between employee and admin.
    const mayChangeRole = me.userRole === "admin" && isPlatformRole(data.userRole);
    const userRole = mayChangeRole ? data.userRole : user.userRole;
    Object.assign(user, { ...data, userRole });
    recordAudit(
      db,
      me,
      "user.updated",
      { type: "user", id: user._id },
      `Updated ${user.emailAddress} (${user.status === "ACTIVE" ? "active" : "inactive"})`
    );
    return toPublicUser(user);
  });
}

/**
 * Removes an employee of the signed-in admin for good. Orders and messages the
 * employee wrote stay; they keep the role the employee had.
 */
export async function deleteEmployee(id: string): Promise<void> {
  await latency();
  updateDb((db) => {
    const me = requireCurrentUser(db);
    const user = findUserOrThrow(db, id);
    if (user.createId !== me._id) throw new ApiError("NOT_FOUND", "User not found");
    db.users = db.users.filter((candidate) => candidate._id !== id);
    removeAccountTraces(db, id);
    recordAudit(
      db,
      me,
      "user.deleted",
      { type: "user", id },
      `Deleted ${user.emailAddress} (${ROLE_LABELS[user.userRole]})`
    );
  });
}

/** Updates the signed-in user's own profile and preferences. */
export async function updateProfile(input: UpdateProfileInput): Promise<PublicUser> {
  await latency();
  const data = updateProfileSchema.parse(input);
  return updateDb((db) => {
    const me = requireCurrentUser(db);
    if (isEmailTaken(db, data.emailAddress, me._id)) {
      throw new ApiError("DUPLICATE_EMAIL", "Email address already exist");
    }
    const { country, stateName, city, zipCode, toothNumbering, ...profile } = data;
    // A new address has to be confirmed again before it is trusted for payments.
    if (profile.emailAddress.toLowerCase() !== me.emailAddress.toLowerCase()) {
      me.emailVerified = false;
    }
    Object.assign(me, profile);
    me.preferences = { ...me.preferences, toothNumbering };
    // Employees have no address of their own; they belong to their lab.
    if (!me.createId) Object.assign(me, { country, stateName, city, zipCode });
    return toPublicUser(me);
  });
}

export async function changePassword(input: ChangePasswordInput): Promise<PublicUser> {
  await latency();
  const data = changePasswordSchema.parse(input);
  return updateDb((db) => {
    const me = requireCurrentUser(db);
    if (me.password !== data.currentPassword) {
      throw new ApiError("INVALID_CURRENT_PASSWORD", "Invalid current password");
    }
    me.password = data.newPassword;
    me.mustChangePassword = false;
    // Whoever else was signed in with the old password is signed out.
    closeSessions(db, me._id, getSessionToken());
    recordAudit(
      db,
      me,
      "auth.password_changed",
      { type: "user", id: me._id },
      "Changed the password"
    );
    return toPublicUser(me);
  });
}

/** Chooses which kinds of order notification the signed-in user receives. */
export async function updateNotificationPreferences(
  input: NotificationPreferencesInput
): Promise<PublicUser> {
  await latency();
  const notifications = notificationPreferencesSchema.parse(input);
  return updateDb((db) => {
    const me = requireCurrentUser(db);
    me.preferences = { ...me.preferences, notifications };
    return toPublicUser(me);
  });
}
