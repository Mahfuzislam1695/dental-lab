import Link from "next/link";
import { Check } from "lucide-react";

import { formatMoney } from "@/lib/format";
import type { Plan } from "@/types/billing";

import { SIGN_UP_HREF } from "../content";
import { primaryLinkClass } from "./landing-buttons";

export function PlanCard({ plan }: { plan: Plan }) {
  return (
    <li className="flex flex-col rounded-2xl border border-rule bg-surface p-7 text-left shadow-paper">
      <h3 className="font-mono text-xs font-medium tracking-widest text-brand-fg uppercase">
        {plan.name}
      </h3>
      <p className="mt-4 text-ink">
        {plan.monthlyPrice === 0 ? (
          <span className="font-heading text-5xl font-semibold tracking-tight">Free</span>
        ) : (
          <>
            <span className="font-heading text-5xl font-semibold tracking-tight tabular-nums">
              {formatMoney(plan.monthlyPrice)}
            </span>{" "}
            <span className="text-sm text-label">per month</span>
          </>
        )}
      </p>
      <p className="mt-3 text-sm text-label">{plan.description}</p>
      <ul className="mt-6 flex-1 space-y-3 border-t border-rule pt-6 text-sm text-ink-soft">
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-start gap-2.5">
            <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-fg" />
            <span>{feature}</span>
          </li>
        ))}
      </ul>
      <Link href={`${SIGN_UP_HREF}?plan=${plan.id}`} className={`${primaryLinkClass} mt-7`}>
        Get started<span className="sr-only"> with the {plan.name} plan</span>
      </Link>
    </li>
  );
}
