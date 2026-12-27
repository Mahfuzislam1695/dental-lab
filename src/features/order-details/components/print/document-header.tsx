import { siteConfig } from "@/config/site";

interface DocumentHeaderProps {
  /** Kind of document, e.g. "Invoice". */
  title: string;
  orderId: number;
  /** Extra marks under the order number, e.g. the rush stamp. */
  children?: React.ReactNode;
}

/** Letterhead of a printed document: who issued it, what it is and for which order. */
export function DocumentHeader({ title, orderId, children }: DocumentHeaderProps) {
  return (
    <header className="flex items-start justify-between gap-4 border-b-2 border-strong pb-3">
      <div>
        <p className="text-lg font-bold">{siteConfig.name}</p>
        {siteConfig.supportEmail && <p>{siteConfig.supportEmail}</p>}
      </div>
      <div className="flex flex-col items-end gap-1 text-right">
        <h1 className="text-xl font-bold uppercase">{title}</h1>
        <p className="font-semibold">Order #{orderId}</p>
        {children}
      </div>
    </header>
  );
}
