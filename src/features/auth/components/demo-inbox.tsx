import type { DemoMail } from "@/lib/mock/accounts";

import { AuthLink } from "./auth-link";

interface DemoInboxProps {
  mail: DemoMail;
  /** Text of the link in the email, e.g. "Choose a new password". */
  linkLabel: string;
  className?: string;
}

/**
 * Stands in for the mailbox: this build has no mail server, so the link that
 * would be emailed is shown on screen instead.
 */
export function DemoInbox({ mail, linkLabel, className = "mt-6" }: DemoInboxProps) {
  return (
    <section aria-label="Demo inbox" className={`rounded-lg bg-file-row p-4 ${className}`}>
      <p className="text-sm font-semibold text-ink">Demo inbox</p>
      <p className="mt-1 text-xs text-ink-soft">
        This demo build sends no email. The message to{" "}
        <span className="font-medium break-all text-ink">{mail.to}</span> would contain this link:
      </p>
      <p className="mt-3 text-sm">
        <AuthLink href={mail.path}>{linkLabel}</AuthLink>
      </p>
    </section>
  );
}
