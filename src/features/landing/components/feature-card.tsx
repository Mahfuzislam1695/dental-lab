import { cn } from "@/lib/utils";

import type { Feature } from "../content";

export function FeatureCard({ feature }: { feature: Feature }) {
  const Icon = feature.icon;

  return (
    <li className="flex flex-col items-center text-center">
      <Icon aria-hidden className={cn("mb-4 size-12", feature.iconClassName)} />
      <h3 className="mb-2 font-semibold">{feature.title}</h3>
      <p>{feature.description}</p>
    </li>
  );
}
