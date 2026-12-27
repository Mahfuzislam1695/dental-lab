import type { Metadata } from "next";

import { AcceptInvitationScreen } from "@/features/auth/components/accept-invitation-screen";

export const metadata: Metadata = {
  title: "Accept invitation",
  // Invitation links carry a one-time token and have no place in a search index.
  robots: { index: false },
};

export default function AcceptInvitationPage() {
  return <AcceptInvitationScreen />;
}
