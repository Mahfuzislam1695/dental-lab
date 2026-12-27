import Link from "next/link";
import { BarChart3, Plus, type LucideIcon } from "lucide-react";

import { formatLongDate } from "@/lib/format";

interface DashboardWelcomeProps {
  firstName: string;
  today: Date;
  /** How many orders are listed under "Needs your attention". */
  attentionCount: number;
  openCount: number;
  canAddOrder: boolean;
  canSeeAnalytics: boolean;
}

function getGreeting(hour: number): string {
  if (hour < 12) return "Good morning";
  return hour < 18 ? "Good afternoon" : "Good evening";
}

function QuickLink({
  href,
  icon: Icon,
  label,
  accent = false,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
  accent?: boolean;
}) {
  return (
    <Link
      href={href}
      className={
        accent
          ? "inline-flex h-11 items-center gap-2 rounded-xl bg-wax pr-5 pl-4 font-semibold text-[#2a1a00] shadow-paper-raised transition-colors hover:bg-[#f7bd62] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          : "inline-flex h-11 items-center gap-2 rounded-xl border border-white/25 bg-white/10 pr-5 pl-4 font-medium text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      }
    >
      <Icon aria-hidden className="size-5" />
      {label}
    </Link>
  );
}

/** The band at the top of the dashboard: who is signed in, how the day looks, and the shortcuts. */
export function DashboardWelcome({
  firstName,
  today,
  attentionCount,
  openCount,
  canAddOrder,
  canSeeAnalytics,
}: DashboardWelcomeProps) {
  const summary =
    attentionCount === 0
      ? "Nothing needs your attention right now."
      : attentionCount === 1
        ? "1 order needs your attention."
        : `${attentionCount} orders need your attention.`;

  return (
    <section
      aria-label="Overview"
      className="relative mt-4 overflow-hidden rounded-2xl bg-linear-to-br from-[#0b3b3c] via-[#0e6b68] to-[#12807b] p-7 text-white shadow-paper-raised max-sm:p-5"
    >
      {/* Two soft lights give the band depth. */}
      <div
        aria-hidden
        className="absolute -top-24 -right-16 size-72 rounded-full bg-wax/30 blur-3xl"
      />
      <div
        aria-hidden
        className="absolute -bottom-32 left-1/3 size-72 rounded-full bg-[#5fd0c6]/25 blur-3xl"
      />
      <div className="relative flex flex-wrap items-end justify-between gap-6">
        <div className="min-w-0 text-left">
          <p className="font-mono text-xs tracking-widest text-white/70 uppercase">
            {formatLongDate(today)}
          </p>
          <p className="mt-2 font-heading text-4xl font-semibold tracking-tight max-sm:text-3xl">
            {getGreeting(today.getHours())}, {firstName}
          </p>
          <p className="mt-2 text-lg text-white/85">
            {summary}{" "}
            <span className="text-white/70">
              {openCount} {openCount === 1 ? "order is" : "orders are"} being worked on.
            </span>
          </p>
        </div>
        {(canAddOrder || canSeeAnalytics) && (
          <div className="flex flex-wrap gap-3">
            {canAddOrder && <QuickLink href="/orders/add" icon={Plus} label="New order" accent />}
            {canSeeAnalytics && <QuickLink href="/analytics" icon={BarChart3} label="Analytics" />}
          </div>
        )}
      </div>
    </section>
  );
}
