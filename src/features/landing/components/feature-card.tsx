import type { Feature } from "../content";

export function FeatureCard({ feature }: { feature: Feature }) {
  const Icon = feature.icon;

  return (
    <li className="border-t border-rule pt-6 text-left">
      <span className="flex size-11 items-center justify-center rounded-xl bg-pale-button text-brand-fg">
        <Icon aria-hidden strokeWidth={1.75} className="size-5.5" />
      </span>
      <h3 className="mt-5 text-xl font-semibold tracking-tight text-ink">{feature.title}</h3>
      <p className="mt-2 text-label">{feature.description}</p>
    </li>
  );
}
