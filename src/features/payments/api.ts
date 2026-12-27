import { ApiError } from "@/lib/api-error";
import { readDb } from "@/lib/mock/db";
import { requireCurrentUser } from "@/lib/mock/guards";
import { createId } from "@/lib/mock/id";
import { latency } from "@/lib/mock/latency";
import { cardSchema, DECLINED_CARD_NUMBER, TEST_CARD, type CardInput } from "@/lib/payment";

export interface SavedCard {
  last4: string;
  card: CardInput;
}

/** Result of a successful charge, as the payment gateway reports it. */
export interface Charge {
  last4: string;
  transactionId: string;
}

/** Card on file offered for one-click autofill. The mock gateway always offers its test card. */
export async function getSavedCard(): Promise<SavedCard> {
  await latency(150);
  requireCurrentUser(readDb());
  return { last4: TEST_CARD.number.slice(-4), card: TEST_CARD };
}

/** Simulates the round trip to the payment gateway. */
export async function chargeCard(input: CardInput): Promise<Charge> {
  const card = cardSchema.parse(input);
  await latency(1200);
  if (card.number === DECLINED_CARD_NUMBER) {
    throw new ApiError("CARD_DECLINED", "Your card was declined.");
  }
  return { last4: card.number.slice(-4), transactionId: `pi_mock_${createId()}` };
}
