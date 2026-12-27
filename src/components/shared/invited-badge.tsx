/** Marks an account whose owner has not accepted the invitation yet. */
export function InvitedBadge() {
  return (
    <span className="ml-2 inline-flex h-6 items-center rounded-2xl bg-pale-button px-2 py-1 text-sm whitespace-nowrap text-brand-solid-fg">
      Invited
    </span>
  );
}
