import type { Metadata } from "next";

import { ChangePasswordForm } from "@/features/users/components/change-password-form";

export const metadata: Metadata = { title: "Change password" };

export const instant = false;

export default function Page() {
  return <ChangePasswordForm />;
}
