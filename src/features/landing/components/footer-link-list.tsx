import { useId } from "react";

import type { NavLinkGroup } from "../content";
import { LandingLink } from "./landing-link";

export function FooterLinkList({ group }: { group: NavLinkGroup }) {
  const headingId = useId();

  return (
    <nav aria-labelledby={headingId} className="space-y-4">
      <h2
        id={headingId}
        className="font-mono text-xs font-medium tracking-widest text-nav-muted uppercase"
      >
        {group.title}
      </h2>
      <ul className="space-y-3">
        {group.links.map((link) => (
          <li key={link.href}>
            <LandingLink href={link.href} className="text-sm hover:underline">
              {link.label}
            </LandingLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
