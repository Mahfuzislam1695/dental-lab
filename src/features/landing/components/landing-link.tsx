import Link from "next/link";

interface LandingLinkProps {
  /** `#id` scrolls within the page; anything else is an app route. */
  href: string;
  className?: string;
  children: React.ReactNode;
}

/** A link to a section of the landing page or to another route of the app. */
export function LandingLink({ href, className, children }: LandingLinkProps) {
  if (href.startsWith("#")) {
    return (
      <a href={href} className={className}>
        {children}
      </a>
    );
  }

  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}
