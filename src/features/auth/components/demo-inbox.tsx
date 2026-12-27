import type { PasswordResetMail } from "../api";
import { AuthLink } from "./auth-link";

/**
 * Stands in for the mailbox: this build has no mail server, so the reset link
 * that would be emailed is shown on screen instead.
 */
export function DemoInbox({ mail }: { mail: PasswordResetMail }) {
  return (
    <section aria-labelledby="demo-inbox-title" className="mt-6 rounded-lg bg-file-row p-4">
      <h2 id="demo-inbox-title" className="text-sm font-semibold text-ink">
        Demo inbox
      </h2>
      <p className="mt-1 text-xs text-ink-soft">
        This demo build sends no email. The message to{" "}
        <span className="font-medium break-all text-ink">{mail.to}</span> would contain this link:
      </p>
      <p className="mt-3 text-sm">
        <AuthLink href={mail.resetPath}>Choose a new password</AuthLink>
      </p>
    </section>
  );
}
