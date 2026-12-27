"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Printer } from "lucide-react";

import { PageCard } from "@/components/shared/page-card";
import { SolidButton } from "@/components/shared/solid-button";
import { ErrorState, LoadingState } from "@/components/shared/states";
import { siteConfig } from "@/config/site";
import { useCurrentUser } from "@/features/auth/session-context";
import { formatDate, formatMoney } from "@/lib/format";
import type { Invoice } from "@/types/billing";

import { useBillingQuery, usePlansQuery, useSubscriptionReportQuery } from "../queries";

interface InvoiceDocumentProps {
  invoice: Invoice;
  /** Name of the lab the invoice was issued to. */
  billedTo: string;
  /** Where "Back" leads. */
  backHref: string;
}

/** A subscription invoice as a sheet of paper on screen and the bare document in print. */
function InvoiceDocument({ invoice, billedTo, backHref }: InvoiceDocumentProps) {
  const { data: plans = [] } = usePlansQuery();
  const planName = plans.find((plan) => plan.id === invoice.planId)?.name ?? invoice.planId;
  const amount = formatMoney(invoice.amount, invoice.currency);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1 font-medium text-brand-solid-fg hover:underline"
        >
          <ArrowLeft aria-hidden className="size-4" />
          Back
        </Link>
        <SolidButton onClick={() => window.print()} className="max-md:mt-0">
          <Printer aria-hidden className="size-5" />
          Print / Save as PDF
        </SolidButton>
      </div>
      <article className="mx-auto mt-4 flex max-w-[210mm] flex-col gap-6 rounded-lg border border-card-line p-8 text-left text-sm text-strong max-md:p-4 print:mt-0 print:max-w-none print:rounded-none print:border-0 print:p-0">
        <header className="flex items-start justify-between gap-4 border-b-2 border-strong pb-3">
          <div>
            <p className="text-lg font-bold">{siteConfig.name}</p>
            {siteConfig.supportEmail && <p>{siteConfig.supportEmail}</p>}
          </div>
          <div className="text-right">
            <h1 className="text-xl font-bold uppercase">Invoice</h1>
            <p className="font-semibold">#{invoice.invoiceNo}</p>
          </div>
        </header>
        <dl className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-1">
          <dt className="font-semibold">Billed to</dt>
          <dd className="wrap-anywhere">{billedTo}</dd>
          <dt className="font-semibold">Paid on</dt>
          <dd>{formatDate(invoice.createdAt)}</dd>
          <dt className="font-semibold">Card</dt>
          <dd>•••• {invoice.last4}</dd>
        </dl>
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-strong text-left">
              <th scope="col" className="py-1.5 font-semibold">
                Description
              </th>
              <th scope="col" className="py-1.5 text-right font-semibold">
                Amount
              </th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-card-line">
              <td className="py-1.5">
                {planName} plan, {formatDate(invoice.periodStart)} – {formatDate(invoice.periodEnd)}
              </td>
              <td className="py-1.5 text-right">{amount}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" className="py-1.5 text-right font-bold">
                Total paid
              </th>
              <td className="py-1.5 text-right font-bold">{amount}</td>
            </tr>
          </tfoot>
        </table>
      </article>
    </>
  );
}

const NOT_FOUND = (
  <ErrorState title="Invoice not found" description="This invoice does not exist for your lab." />
);

/** A lab's own invoice, read from its billing overview. */
function OwnInvoice({ invoiceNo }: { invoiceNo: number }) {
  const user = useCurrentUser();
  const { data, isPending, isError } = useBillingQuery();

  if (isPending) return <LoadingState label="Loading invoice" />;
  if (isError) return <ErrorState />;

  const invoice = data.invoices.find((candidate) => candidate.invoiceNo === invoiceNo);
  if (!invoice) return NOT_FOUND;

  return <InvoiceDocument invoice={invoice} billedTo={user.firstName} backHref="/billing" />;
}

/** Any lab's invoice, read from the platform admin's subscription report. */
function PlatformInvoice({ invoiceNo }: { invoiceNo: number }) {
  const { data, isPending, isError } = useSubscriptionReportQuery();

  if (isPending) return <LoadingState label="Loading invoice" />;
  if (isError) return <ErrorState />;

  const invoice = data.invoices.find((candidate) => candidate.invoiceNo === invoiceNo);
  if (!invoice) return NOT_FOUND;

  return <InvoiceDocument invoice={invoice} billedTo={invoice.labName} backHref="/subscriptions" />;
}

/**
 * The printable receipt of one subscription payment. Reads the invoice number
 * from the URL; rendered below the auth gate, so never prerendered.
 */
export function SubscriptionInvoiceRoute() {
  const { userRole } = useCurrentUser();
  const invoiceNo = Number(useParams<{ invoiceNo: string }>().invoiceNo);

  return (
    <PageCard className="print:mt-0 print:min-h-0 print:rounded-none print:p-0">
      {!Number.isInteger(invoiceNo) ? (
        NOT_FOUND
      ) : userRole === "admin" ? (
        <PlatformInvoice invoiceNo={invoiceNo} />
      ) : (
        <OwnInvoice invoiceNo={invoiceNo} />
      )}
    </PageCard>
  );
}
