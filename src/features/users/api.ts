import { assertSeatAvailable } from "@/features/billing/limits";
import { ApiError } from "@/lib/api-error";
import {
  generateTemporaryPassword,
  newAccountDefaults,
  type CreatedAccount,
} from "@/lib/mock/accounts";
import { readDb, updateDb } from "@/lib/mock/db";
import { findUserOrThrow, isEmailTaken, requireCurrentUser, toPublicUser } from "@/lib/mock/guards";
import { createId } from "@/lib/mock/id";
import { latency } from "@/lib/mock/latency";
import { getCreatableEmployeeRole, isPlatformRole } from "@/lib/roles";
import type { PublicUser, User } from "@/types/user";

import {
  changePasswordSchema,
  createEmployeeSchema,
  updateEmployeeSchema,
  updateProfileSchema,
  type ChangePasswordInput,
  type CreateEmployeeInput,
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
 * Creates an employee under the signed-in admin. The account gets a temporary
 * password, returned once, that has to be replaced at the first sign-in.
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

    const temporaryPassword = generateTemporaryPassword();
    const user: User = {
      ...data,
      ...newAccountDefaults(false),
      _id: createId(),
      userId: db.counters.userId++,
      password: temporaryPassword,
      createId: me._id,
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    return { account: toPublicUser(user), temporaryPassword };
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
    return toPublicUser(user);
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
    return toPublicUser(me);
  });
}
