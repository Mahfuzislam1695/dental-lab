import type { Metadata } from "next";

import { MyProfilePage } from "@/features/users/components/my-profile-page";

export const metadata: Metadata = { title: "My profile" };

export const instant = false;

export default function Page() {
  return <MyProfilePage />;
}
