import {
  Box,
  ClipboardList,
  ClipboardPen,
  CreditCard,
  FlaskConical,
  ListChecks,
  MessagesSquare,
  Settings2,
  Truck,
  type LucideIcon,
} from "lucide-react";
import type { ComponentType } from "react";

import { siteConfig, type SocialNetwork } from "@/config/site";

import { FacebookIcon } from "./components/icons/facebook-icon";
import { InstagramIcon } from "./components/icons/instagram-icon";
import { TwitterIcon } from "./components/icons/twitter-icon";
import { YoutubeIcon } from "./components/icons/youtube-icon";

/** Ids of the sections that navigation links scroll to. */
export const SECTION_IDS = {
  howItWorks: "how-it-works",
  features: "features",
  audiences: "who-it-is-for",
  pricing: "pricing",
} as const;

export const SIGN_IN_HREF = "/login";
export const SIGN_UP_HREF = "/signup";

export interface NavLink {
  label: string;
  /** `#id` for a section of this page, otherwise an app route. */
  href: string;
}

export const SECTION_LINKS: readonly NavLink[] = [
  { label: "How it works", href: `#${SECTION_IDS.howItWorks}` },
  { label: "Features", href: `#${SECTION_IDS.features}` },
  { label: "Who it is for", href: `#${SECTION_IDS.audiences}` },
  { label: "Pricing", href: `#${SECTION_IDS.pricing}` },
];

export const ACCOUNT_LINKS: readonly NavLink[] = [
  { label: "Sign in", href: SIGN_IN_HREF },
  { label: "Get started", href: SIGN_UP_HREF },
];

export interface NavLinkGroup {
  title: string;
  links: readonly NavLink[];
}

export const LEGAL_LINKS: readonly NavLink[] = [
  { label: "Contact", href: "/contact" },
  { label: "Terms of Service", href: "/terms" },
  { label: "Privacy Policy", href: "/privacy" },
];

export const FOOTER_LINK_GROUPS: readonly NavLinkGroup[] = [
  { title: "Product", links: SECTION_LINKS },
  { title: "Account", links: ACCOUNT_LINKS },
  { title: "Company", links: LEGAL_LINKS },
];

export interface ProcessStep {
  number: string;
  title: string;
  description: string;
  /** Background of the numbered badge. */
  badgeClassName: string;
}

export const PROCESS_STEPS: readonly ProcessStep[] = [
  {
    number: "01",
    title: "Place the order",
    description:
      "The client lab fills in a digital prescription, attaches files and 3D scans, and pays by card.",
    badgeClassName: "bg-[#B45309]",
  },
  {
    number: "02",
    title: "The lab does the work",
    description:
      "A service lab with free capacity receives the order. Both labs chat on it and follow every status change.",
    badgeClassName: "bg-[#0E7490]",
  },
  {
    number: "03",
    title: "Receive and accept",
    description:
      "The service lab delivers with tracking. The client lab accepts the work and the order is completed.",
    badgeClassName: "bg-[#8000FF]",
  },
];

export const PRESCRIPTION_HIGHLIGHTS: readonly string[] = [
  "Tooth chart for choosing the teeth to treat",
  "Crown, bridge and implant work, removables and appliances",
  "Shade and implant details for each tooth",
  "Due date, with a rush option when it is urgent",
  "Photos, documents and STL, PLY or OBJ scans",
];

export interface WorkType {
  label: string;
  image: string;
  alt: string;
  /** Drawn in black lines, so the picture is turned white on the dark theme. */
  lineDrawing?: boolean;
}

export const WORK_TYPES: readonly WorkType[] = [
  {
    label: "Crowns",
    image: "/assets/dental-crown.png",
    alt: "Illustration of a dental crown",
    lineDrawing: true,
  },
  {
    label: "Bridges",
    image: "/assets/bridge.png",
    alt: "Illustration of a dental bridge",
    lineDrawing: true,
  },
  { label: "Implants", image: "/assets/implant.png", alt: "Illustration of a dental implant" },
];

export interface Feature {
  title: string;
  description: string;
  icon: LucideIcon;
  iconClassName: string;
}

export const FEATURES: readonly Feature[] = [
  {
    title: "Digital prescriptions",
    description:
      "Pick the teeth on a chart, choose the service and add shade and implant details, a due date and a rush option.",
    icon: ClipboardList,
    iconClassName: "text-yellow-500",
  },
  {
    title: "Files and 3D scans",
    description:
      "Attach files to an order. STL, PLY and OBJ scans open in a 3D viewer in the browser.",
    icon: Box,
    iconClassName: "text-blue-500",
  },
  {
    title: "Card payments and payouts",
    description:
      "Client labs pay for their orders by card. Service labs are paid out for the work they do.",
    icon: CreditCard,
    iconClassName: "text-green-500",
  },
  {
    title: "Chat on every order",
    description:
      "Each order has its own conversation between the client lab and the service lab, so questions stay with the case.",
    icon: MessagesSquare,
    iconClassName: "text-pink-500",
  },
  {
    title: "Status and activity log",
    description:
      "Follow an order from Assigned to Completed. The activity log keeps every change and notifications tell you about it.",
    icon: ListChecks,
    iconClassName: "text-red-500",
  },
  {
    title: "Delivery with tracking",
    description:
      "Service labs hand over finished work with tracking details, so the client lab knows it is on the way.",
    icon: Truck,
    iconClassName: "text-purple-500",
  },
];

export interface Audience {
  title: string;
  description: string;
  icon: LucideIcon;
  /** What this kind of user does on the platform. */
  tasks: readonly string[];
}

export const AUDIENCES: readonly Audience[] = [
  {
    title: "Client labs",
    description: "Labs that send work out.",
    icon: ClipboardPen,
    tasks: [
      "Place digital prescriptions with files and 3D scans",
      "Pay by card",
      "Chat with the service lab and follow the status",
      "Accept the finished work",
    ],
  },
  {
    title: "Service labs",
    description: "Labs that do the work.",
    icon: FlaskConical,
    tasks: [
      "Receive orders that fit your capacity",
      "Chat with the client lab on each order",
      "Deliver with tracking",
      "Get paid out",
    ],
  },
  {
    title: "Platform admins",
    description: "The team that runs the platform.",
    icon: Settings2,
    tasks: [
      "Manage labs and their employees",
      "Maintain the service catalogue and prices",
      "Review analytics",
      "Handle payouts",
    ],
  },
];

/** Empty when no support address is configured. */
export const SUPPORT_EMAIL: string = siteConfig.supportEmail;

export interface SocialLink {
  /** Accessible name: the link shows only the icon. */
  label: string;
  href: string;
  icon: ComponentType<{ className?: string }>;
}

const SOCIAL_NETWORKS: readonly (Omit<SocialLink, "href"> & { network: SocialNetwork })[] = [
  { network: "facebook", label: "Facebook", icon: FacebookIcon },
  { network: "twitter", label: "Twitter", icon: TwitterIcon },
  { network: "instagram", label: "Instagram", icon: InstagramIcon },
  { network: "youtube", label: "YouTube", icon: YoutubeIcon },
];

/** Only the networks that have a profile URL in `siteConfig.social`. */
export const SOCIAL_LINKS: readonly SocialLink[] = SOCIAL_NETWORKS.flatMap(
  ({ network, label, icon }) => {
    const href: string = siteConfig.social[network];
    return href ? [{ label, href, icon }] : [];
  }
);
