import type { ProcessStep } from "../content";

export function ProcessStepItem({ step }: { step: ProcessStep }) {
  return (
    <li className="bg-surface p-8 text-left">
      <p className="font-mono text-sm font-medium tracking-widest text-brand-fg">
        {step.number}
        <span
          aria-hidden
          className="ml-2 inline-block h-0.5 w-8 rounded-full bg-wax align-middle"
        />
      </p>
      <h3 className="mt-6 text-2xl font-semibold tracking-tight text-ink">{step.title}</h3>
      <p className="mt-3 text-label">{step.description}</p>
    </li>
  );
}
