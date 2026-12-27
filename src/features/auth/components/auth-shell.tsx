import Image from "next/image";

import { ThemeMenu } from "@/components/shared/theme-menu";
import { siteConfig } from "@/config/site";
import { TicketMock } from "@/features/landing/components/ticket-mock";

interface AuthShellProps {
  /** One line below the product name that says what the page is for. */
  subtitle: string;
  children: React.ReactNode;
}

/** The split layout of the public account pages: the brand panel on the left, the form on the right. */
export function AuthShell({ subtitle, children }: AuthShellProps) {
  return (
    <div className="relative flex min-h-screen bg-surface">
      <ThemeMenu className="absolute top-4 right-4 z-20" />
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-sidebar p-12 text-white lg:flex xl:w-[55%]">
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.05)_1px,transparent_1px)] bg-size-[48px_48px]"
        />
        <p className="relative flex items-center gap-3 font-heading text-xl font-semibold">
          <span className="flex size-10 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15">
            <Image src="/assets/tooth.png" alt="" width={40} height={40} className="h-7 w-auto" />
          </span>
          {siteConfig.name}
        </p>
        <div className="relative">
          <TicketMock className="-rotate-2" />
          <p className="mt-12 max-w-lg font-heading text-5xl leading-[1.05] font-semibold tracking-tight text-balance">
            {siteConfig.tagline}
          </p>
          <p className="mt-4 max-w-md text-nav-muted">
            Prescriptions, files, payment and chat stay with the order, from the first tooth picked
            to the accepted delivery.
          </p>
        </div>
        <p className="relative flex items-center gap-2 font-mono text-xs tracking-widest text-nav-muted uppercase">
          <span aria-hidden className="size-1.5 rounded-full bg-wax" />
          Client labs · Service labs · One order
        </p>
      </div>

      <main className="flex min-h-screen w-full items-center justify-center px-6 py-16 lg:w-1/2 xl:w-[45%]">
        <div className="w-full max-w-md">
          <div className="flex items-center gap-3 lg:hidden">
            <Image
              src="/assets/tooth.png"
              alt=""
              width={48}
              height={48}
              priority
              className="h-10 w-auto"
            />
          </div>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight text-ink">Dental Lab</h1>
          <p className="mt-2 text-label">{subtitle}</p>

          {children}
        </div>
      </main>
    </div>
  );
}
