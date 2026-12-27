import { useId } from "react";

import type { NavLinkGroup } from "../content";
import { LandingLink } from "./landing-link";

export function FooterLinkList({ group }: { group: NavLinkGroup }) {
  const headingId = useId();

  return (
    <nav aria-labelledby={headingId} className="space-y-4">
      <h2 id={headingId} className="text-sm font-semibold tracking-wider uppercase">
        {group.title}
      </h2>
      <ul className="space-y-4">
        {group.links.map((link) => (
          <li key={link.href}>
            <LandingLink href={link.href} className="text-base leading-6 hover:underline">
              {link.label}
            </LandingLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
