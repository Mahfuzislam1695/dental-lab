import { env } from "./env";

/** Facts about the product that appear in metadata, the landing page and print views. */
export const siteConfig = {
  name: "DentalLab",
  tagline: "Order management for dental labs",
  description:
    "DentalLab connects dental labs: digital prescriptions, lab work tracking, messaging, payments and payouts in one place.",
  url: env.NEXT_PUBLIC_APP_URL,
  /** Shown on invoices and in the footer. Leave empty to hide. */
  supportEmail: "",
  /** Profile URLs. An empty entry hides its icon. */
  social: {
    facebook: "",
    twitter: "",
    instagram: "",
    youtube: "",
  },
} as const;

export type SocialNetwork = keyof typeof siteConfig.social;
