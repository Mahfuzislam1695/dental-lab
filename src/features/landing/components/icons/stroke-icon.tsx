interface StrokeIconProps {
  className?: string;
  children: React.ReactNode;
}

/** Shared 24px outline frame for the glyphs lucide does not ship. Decorative. */
export function StrokeIcon({ className, children }: StrokeIconProps) {
  return (
    <svg
      aria-hidden
      width={24}
      height={24}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {children}
    </svg>
  );
}
