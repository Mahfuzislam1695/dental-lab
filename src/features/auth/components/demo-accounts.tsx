"use client";

import { toast } from "sonner";

import { DEFAULT_PASSWORD, DEMO_ACCOUNTS } from "@/lib/mock/seed";

import { useResetDemoDataMutation } from "../queries";
import type { LoginInput } from "../schemas";

interface DemoAccountsProps {
  onPick: (credentials: LoginInput) => void;
}

/**
 * This build has no server: data lives in the browser. The panel lists the
 * seeded accounts so every role can be tried, and can restore the seed.
 */
export function DemoAccounts({ onPick }: DemoAccountsProps) {
  const resetDemoData = useResetDemoDataMutation();

  const handleReset = () => {
    resetDemoData.mutate(undefined, {
      onSuccess: () => toast.success("Demo data restored"),
      onError: () => toast.error("Couldn't restore the demo data. Please try again."),
    });
  };

  return (
    <section aria-labelledby="demo-accounts-title" className="mt-10 rounded-lg bg-file-row p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 id="demo-accounts-title" className="text-sm font-semibold text-ink">
          Demo accounts
        </h2>
        <button
          type="button"
          onClick={handleReset}
          disabled={resetDemoData.isPending}
          aria-busy={resetDemoData.isPending}
          className="text-xs font-medium text-heading-teal underline-offset-2 hover:underline disabled:cursor-not-allowed disabled:opacity-70"
        >
          Reset demo data
        </button>
      </div>
      <p className="mt-1 text-xs text-ink-soft">
        Pick an account to fill the form. Password for all: {DEFAULT_PASSWORD}
      </p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {DEMO_ACCOUNTS.map(({ label, emailAddress }) => (
          <li key={emailAddress}>
            <button
              type="button"
              onClick={() => onPick({ emailAddress, password: DEFAULT_PASSWORD })}
              className="rounded-full border border-service-border bg-surface px-3 py-1 text-xs font-medium text-ink transition-colors hover:border-azure hover:text-brand-solid-fg"
            >
              {label}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
