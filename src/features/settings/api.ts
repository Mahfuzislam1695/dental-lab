import { ApiError } from "@/lib/api-error";
import { recordAudit } from "@/lib/mock/audit";
import { readDb, updateDb } from "@/lib/mock/db";
import { requireCurrentUser } from "@/lib/mock/guards";
import { latency } from "@/lib/mock/latency";
import type { Settings } from "@/types/settings";

import { settingsSchema, type SettingsInput } from "./schemas";

/** Platform rules. Every signed-in user reads them; they decide prices and deadlines. */
export async function getSettings(): Promise<Settings> {
  await latency(150);
  const db = readDb();
  requireCurrentUser(db);
  return db.settings;
}

export async function saveSettings(input: SettingsInput): Promise<Settings> {
  await latency();
  const data = settingsSchema.parse(input);
  return updateDb((db) => {
    const me = requireCurrentUser(db);
    if (me.userRole !== "admin") throw new ApiError("UNAUTHORIZED", "You are not authorized");
    db.settings = {
      autoCompleteHours: Number(data.autoCompleteHours),
      rushFeePercent: Number(data.rushFeePercent),
      remakeWindowDays: Number(data.remakeWindowDays),
      currency: data.currency,
    };
    recordAudit(
      db,
      me,
      "settings.updated",
      { type: "settings", id: "platform" },
      "Changed the platform settings"
    );
    return db.settings;
  });
}
