import { z } from "zod";

import { PLAN_IDS } from "@/types/billing";

export const planIdSchema = z.enum(PLAN_IDS);
