import { Check } from "lucide-react";

import type { Audience } from "../content";

export function AudienceCard({ audience }: { audience: Audience }) {
  const Icon = audience.icon;

  return (
    <li className="rounded-lg bg-surface p-6">
      <Icon aria-hidden size={32} strokeWidth={1.5} className="text-[#6e44ff] dark:text-plum-fg" />
      <h3 className="mt-4 font-semibold">{audience.title}</h3>
      <p className="mt-1 text-gray-500">{audience.description}</p>
      <ul className="mt-4 space-y-2 text-sm text-gray-700">
        {audience.tasks.map((task) => (
          <li key={task} className="flex items-start">
            <Check aria-hidden className="mt-0.5 mr-2 size-4 shrink-0 text-purple-600" />
            <span>{task}</span>
          </li>
        ))}
      </ul>
    </li>
  );
}
