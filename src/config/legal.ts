import { siteConfig } from "./site";

/** A titled part of a legal document; each entry of `body` is one paragraph. */
export interface LegalSection {
  title: string;
  body: readonly string[];
}

/**
 * The legal texts shown on `/terms` and `/privacy`.
 *
 * They are a starting template, not legal advice. Have a lawyer adapt them to
 * the company, its country and its contracts, fill in `company`, then set
 * `reviewed` to `true`, which removes the "draft" notice from both pages.
 */
export const legal = {
  reviewed: false,
  /** Date of the current version, `yyyy-MM-dd`. Accounts record when they accepted. */
  lastUpdated: "2026-01-01",
  company: {
    /** Registered name of the company that runs the service. */
    name: siteConfig.name,
    /** Postal address, shown in both documents. Leave empty until known. */
    address: "",
    /** Address for privacy requests. Leave empty to point at the contact page. */
    privacyEmail: "",
  },
} as const;

const { name } = legal.company;

export const TERMS_SECTIONS: readonly LegalSection[] = [
  {
    title: "1. The service",
    body: [
      `${name} is an online service for dental laboratories. Client labs place orders for dental work, service labs carry them out, and the platform passes orders, files, messages and payments between them.`,
      "These terms apply to every lab that registers and to every person who uses an account of a lab.",
    ],
  },
  {
    title: "2. Accounts",
    body: [
      "A lab registers with correct details and keeps them up to date. The admin of a lab decides who gets an employee account and answers for what is done with those accounts.",
      "Keep passwords secret and tell us without delay when an account may have been used by somebody else. We may suspend accounts that put the service or other labs at risk.",
    ],
  },
  {
    title: "3. Plans, prices and payment",
    body: [
      "The service is offered in plans with different limits and features. The current plans and prices are shown on the pricing page. A paid plan is charged in advance for each month to the card on file and renews until it is changed.",
      "When a renewal payment fails we tell the lab and keep the plan for a short grace period. After that the lab moves to the free plan and its limits.",
      "Orders are paid by the client lab when they are placed. A cancelled order is refunded in full. Service labs are paid for completed orders according to their agreement with the platform.",
    ],
  },
  {
    title: "4. Orders, delivery and remakes",
    body: [
      "A client lab is responsible for what it orders: the prescription, the files and the instructions. A service lab is responsible for making the work as ordered and by the due date.",
      "A delivered order is accepted or declined by the client lab. An order that is neither accepted nor declined within the review period is completed automatically. Work that turns out faulty can be sent back as a free remake within the remake period shown in the app.",
    ],
  },
  {
    title: "5. Patient data",
    body: [
      "Orders contain health data of patients. The client lab decides which patient data it enters and confirms that it is allowed to do so. We process that data only to provide the service, as described in the privacy policy and, where the law requires one, in a data processing agreement.",
      "Service labs receive the technical details of an order but not the identity of the patient.",
    ],
  },
  {
    title: "6. Acceptable use",
    body: [
      "Do not use the service for anything unlawful, do not upload malware, do not try to reach data of other labs, and do not disturb the operation of the service.",
    ],
  },
  {
    title: "7. Availability and liability",
    body: [
      "We work to keep the service available and secure, but cannot promise that it runs without interruption. The service does not replace the professional judgement of the dentist or the lab.",
      "To the extent the law allows, our liability is limited to the fees the lab paid for the service in the twelve months before the damage occurred.",
    ],
  },
  {
    title: "8. Ending the contract",
    body: [
      "A lab can stop using the service at any time by moving to the free plan or asking us to close its account. We may end the contract with reasonable notice, or at once after a serious breach of these terms. Records we must keep by law stay stored for the required time.",
    ],
  },
  {
    title: "9. Changes",
    body: [
      "We may change these terms. Labs are told about a new version before it applies and are asked to accept it.",
    ],
  },
];

export const PRIVACY_SECTIONS: readonly LegalSection[] = [
  {
    title: "1. Who is responsible",
    body: [
      `${name} runs this service and is responsible for the data described here. For the patient data that labs enter, the lab is responsible and we act on its behalf.`,
    ],
  },
  {
    title: "2. What we store",
    body: [
      "Account data: lab name, names of users, email address, phone number, address, role, password (stored as a hash, never readable) and the settings of the account.",
      "Order data: prescriptions, teeth and services, files, messages, status changes, delivery and shipping details.",
      "Patient data entered by client labs: name, date of birth, gender and notes, and the dentist who prescribed the work.",
      "Payment data: what was paid, when, and the brand, last four digits and expiry of the card. Full card numbers are handled by our payment provider and never stored by us.",
      "Security data: sign-ins, active sessions with browser type, and a log of administrative changes.",
    ],
  },
  {
    title: "3. Why we use it",
    body: [
      "To provide the service: placing, making, delivering and paying orders, and letting the labs involved communicate.",
      "To bill subscriptions, to keep the service secure, to answer support requests, and to meet legal duties such as keeping accounting records.",
      "We send the newsletter only to addresses that subscribed to it. Every newsletter can be stopped on the unsubscribe page.",
    ],
  },
  {
    title: "4. Who sees it",
    body: [
      "A client lab sees its own orders, patients and dentists. A service lab sees the orders assigned to it, without the identity of the patient and without prices. Platform staff see what they need to run the service.",
      "We use service providers for hosting, payment, email and file storage. They process data on our instructions only.",
    ],
  },
  {
    title: "5. How long we keep it",
    body: [
      "Account and order data are kept while the lab uses the service and afterwards for as long as the law requires records to be kept. Sessions end after twelve hours without a new sign-in. Security logs are kept for a limited time.",
    ],
  },
  {
    title: "6. Cookies and browser storage",
    body: [
      "The service stores only what it needs to work in your browser: that you are signed in, and your settings. It sets no advertising or tracking cookies.",
    ],
  },
  {
    title: "7. Your rights",
    body: [
      "You can ask what data we hold about you, have it corrected or deleted, and object to its use, within the limits of the law. Patients turn to the lab that treated their case, which passes the request to us.",
      "You can also complain to the data protection authority of your country.",
    ],
  },
];
