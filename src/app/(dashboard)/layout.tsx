import { Suspense } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { ToothLoader } from "@/components/shared/tooth-loader";
import { AuthGate } from "@/features/auth/auth-gate";
import { PasswordGate } from "@/features/auth/components/password-gate";
import { LabDetailsGate } from "@/features/labs/components/lab-details-gate";
import { ChangePasswordForm } from "@/features/users/components/change-password-form";

/**
 * The signed-in area renders in the browser only, because the session lives in
 * localStorage. Entering it therefore always waits behind the loader, which is
 * why every page below exports `instant = false`.
 */
export default function DashboardLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={<ToothLoader fullScreen />}>
      <AuthGate>
        <PasswordGate form={<ChangePasswordForm temporary />}>
          <LabDetailsGate>
            <AppShell>{children}</AppShell>
          </LabDetailsGate>
        </PasswordGate>
      </AuthGate>
    </Suspense>
  );
}
