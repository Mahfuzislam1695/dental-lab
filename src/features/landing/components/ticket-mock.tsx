import { cn } from "@/lib/utils";

const UPPER_ARCH = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
/** Teeth marked on the sample ticket: one crown and a three-unit bridge. */
const CROWN_TOOTH = 13;
const BRIDGE_TEETH = [24, 25, 26];

const STAGES = ["Assigned", "In process", "Delivered", "Completed"];
/** The sample order stands at "In process". */
const CURRENT_STAGE = 1;

/**
 * A made-up work ticket drawn in markup: the picture of the product on the
 * landing page and the sign-in screens. It is decoration, so assistive
 * technology skips it.
 */
export function TicketMock({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "w-full max-w-md rounded-2xl border border-rule bg-surface p-5 text-left text-ink shadow-paper-raised select-none",
        className
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] tracking-widest text-label uppercase">Work ticket</p>
          <p className="mt-1 font-mono text-2xl font-medium">#1042</p>
        </div>
        <span className="inline-flex h-6 items-center rounded-full bg-status-in-process px-2.5 font-mono text-[11px] font-medium tracking-wider text-white uppercase">
          In process
        </span>
      </div>

      <div className="mt-4 grid grid-cols-16 gap-0.5 rounded-lg bg-tile p-2">
        {UPPER_ARCH.map((tooth) => (
          <span
            key={tooth}
            className={cn(
              "flex h-8 items-center justify-center rounded font-mono text-[10px] font-medium text-label",
              tooth === CROWN_TOOTH && "bg-wax text-[#2a1a00]",
              BRIDGE_TEETH.includes(tooth) && "bg-brand-solid text-white"
            )}
          >
            {tooth}
          </span>
        ))}
      </div>

      <dl className="mt-4 divide-y divide-rule text-sm">
        <div className="flex items-center justify-between gap-3 py-2">
          <dt className="flex items-center gap-2 font-medium">
            <span className="size-2 rounded-full bg-wax" />
            Crown
          </dt>
          <dd className="font-mono text-xs text-label">13 · all ceramic · A2</dd>
        </div>
        <div className="flex items-center justify-between gap-3 py-2">
          <dt className="flex items-center gap-2 font-medium">
            <span className="size-2 rounded-full bg-brand-solid" />
            Bridge
          </dt>
          <dd className="font-mono text-xs text-label">24–26 · zirconia · A3</dd>
        </div>
      </dl>

      <ol className="mt-3 grid grid-cols-4">
        {STAGES.map((stage, index) => (
          <li key={stage} className="relative pt-4">
            <span
              className={cn(
                "absolute top-1 right-0 left-0 h-0.5",
                index <= CURRENT_STAGE ? "bg-brand-solid" : "bg-rule"
              )}
            />
            <span
              className={cn(
                "absolute top-0 left-0 size-2.5 rounded-full border-2",
                index <= CURRENT_STAGE
                  ? "border-brand-solid bg-brand-solid"
                  : "border-rule bg-surface"
              )}
            />
            <span
              className={cn(
                "font-mono text-[10px] tracking-wider uppercase",
                index === CURRENT_STAGE ? "font-semibold text-ink" : "text-label"
              )}
            >
              {stage}
            </span>
          </li>
        ))}
      </ol>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-dashed border-rule pt-3 text-xs">
        <span className="font-mono text-label">DUE 02 JAN · COURIER</span>
        <span className="rounded-full bg-rush-bg px-2 py-0.5 font-medium text-rush">Rush</span>
      </div>
    </div>
  );
}
