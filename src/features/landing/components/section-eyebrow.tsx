import { cn } from "@/lib/utils";

interface SectionEyebrowProps {
  children: React.ReactNode;
  /** Centred eyebrows get a rule on both sides; left-aligned ones only lead with one. */
  centered?: boolean;
}

/** Small uppercase label above a section heading. */
export function SectionEyebrow({ children, centered = false }: SectionEyebrowProps) {
  return (
    <div className={cn("mb-2 flex items-center", centered && "justify-center")}>
      <div className="mr-2 h-1 w-6 rounded-full bg-gray-300" />
      <p className="text-lg font-semibold tracking-wider text-gray-500 uppercase">{children}</p>
      {centered && <div className="ml-2 h-1 w-6 rounded-full bg-gray-300" />}
    </div>
  );
}
