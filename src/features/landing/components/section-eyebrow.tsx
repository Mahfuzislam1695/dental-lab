import { cn } from "@/lib/utils";

interface SectionEyebrowProps {
  children: React.ReactNode;
  centered?: boolean;
}

/** Small uppercase label above a section heading, led by a tick in the accent colour. */
export function SectionEyebrow({ children, centered = false }: SectionEyebrowProps) {
  return (
    <p
      className={cn(
        "mb-3 flex items-center gap-2 font-mono text-xs font-medium tracking-widest text-brand-fg uppercase",
        centered && "justify-center"
      )}
    >
      <span aria-hidden className="h-0.5 w-5 rounded-full bg-wax" />
      {children}
    </p>
  );
}
