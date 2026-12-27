import { Check } from "lucide-react";

import type { Audience } from "../content";

export function AudienceCard({ audience }: { audience: Audience }) {
  const Icon = audience.icon;

  return (
    <li className="rounded-2xl bg-white/5 p-7 text-left text-white ring-1 ring-white/10">
      <Icon aria-hidden size={28} strokeWidth={1.5} className="text-wax" />
      <h3 className="mt-5 text-2xl font-semibold tracking-tight">{audience.title}</h3>
      <p className="mt-1 text-nav-muted">{audience.description}</p>
      <ul className="mt-5 space-y-2.5 border-t border-white/10 pt-5 text-sm">
        {audience.tasks.map((task) => (
          <li key={task} className="flex items-start gap-2.5">
            <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-wax" />
            <span>{task}</span>
          </li>
        ))}
      </ul>
    </li>
  );
}
