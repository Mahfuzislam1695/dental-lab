import Link from "next/link";
import { Check } from "lucide-react";

import { formatMoney } from "@/lib/format";
import type { Plan } from "@/types/billing";

import { SIGN_UP_HREF } from "../content";

export function PlanCard({ plan }: { plan: Plan }) {
  return (
    <li className="flex flex-col rounded-lg bg-[#f3f4f6] p-6">
      <h3 className="text-lg font-semibold">{plan.name}</h3>
      <p className="mt-2 text-sm text-gray-600">{plan.description}</p>
      <p className="mt-4 text-gray-800">
        {plan.monthlyPrice === 0 ? (
          <span className="text-4xl font-bold">Free</span>
        ) : (
          <>
            <span className="text-4xl font-bold">{formatMoney(plan.monthlyPrice)}</span>{" "}
            <span className="text-sm text-gray-600">per month</span>
          </>
        )}
      </p>
      <ul className="mt-6 flex-1 space-y-3 text-sm text-gray-700">
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-start">
            <Check aria-hidden className="mt-0.5 mr-2 size-4 shrink-0 text-purple-600" />
            <span>{feature}</span>
          </li>
        ))}
      </ul>
      <Link
        href={`${SIGN_UP_HREF}?plan=${plan.id}`}
        className="mt-6 rounded-lg bg-[#6f42c1] px-4 py-2 text-center font-medium text-white hover:bg-[#5a32a3]"
      >
        Get started<span className="sr-only"> with the {plan.name} plan</span>
      </Link>
    </li>
  );
}
