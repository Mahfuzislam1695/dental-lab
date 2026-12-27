"use client";

import { useCurrentUser } from "@/features/auth/session-context";
import type { ToothNumbering } from "@/types/user";

/** The numbering system the signed-in user reads tooth numbers in. Orders always store FDI. */
export function useToothNumbering(): ToothNumbering {
  return useCurrentUser().preferences.toothNumbering;
}
