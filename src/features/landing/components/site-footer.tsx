import { Mail } from "lucide-react";

import { ThemeMenu } from "@/components/shared/theme-menu";
import { siteConfig } from "@/config/site";

import { FOOTER_LINK_GROUPS, SOCIAL_LINKS, SUPPORT_EMAIL } from "../content";
import { FooterLinkList } from "./footer-link-list";
import { NewsletterSignup } from "./newsletter-signup";

const headingClass = "font-mono text-xs font-medium tracking-widest text-nav-muted uppercase";

interface SiteFooterProps {
  /** False on the other public pages, where section links have to lead to the landing page. */
  onLandingPage?: boolean;
}

export function SiteFooter({ onLandingPage = true }: SiteFooterProps) {
  const groups = onLandingPage
    ? FOOTER_LINK_GROUPS
    : FOOTER_LINK_GROUPS.map((group) => ({
        ...group,
        links: group.links.map((link) =>
          link.href.startsWith("#") ? { ...link, href: `/home${link.href}` } : link
        ),
      }));

  return (
    <footer className="border-t border-white/10 bg-sidebar text-white">
      <div className="mx-auto max-w-6xl px-6 py-16">
        <div className="xl:grid xl:grid-cols-4 xl:gap-8">
          <div className="xl:col-span-1">
            <h2 className={headingClass}>Subscribe to our newsletter for product updates</h2>
            <NewsletterSignup />
          </div>
          <div className="mt-12 grid grid-cols-2 gap-8 sm:grid-cols-3 xl:col-span-2 xl:mt-0">
            {groups.map((group) => (
              <FooterLinkList key={group.title} group={group} />
            ))}
          </div>
          <div className="mt-12 xl:col-span-1 xl:mt-0">
            <h2 className={headingClass}>{siteConfig.name}</h2>
            <p className="mt-4 text-sm text-nav-muted">{siteConfig.description}</p>
            {SUPPORT_EMAIL && (
              <a href={`mailto:${SUPPORT_EMAIL}`} className="mt-4 flex text-sm hover:underline">
                <Mail aria-hidden className="size-5 shrink-0 text-wax" />
                <span className="ml-3 break-all">{SUPPORT_EMAIL}</span>
              </a>
            )}
          </div>
        </div>
        <div className="mt-12 border-t border-white/10 pt-8 md:flex md:items-center md:justify-between">
          {SOCIAL_LINKS.length > 0 && (
            <ul className="flex space-x-6 max-md:mb-8 md:order-2">
              {SOCIAL_LINKS.map(({ label, href, icon: Icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="text-nav-muted hover:text-white"
                  >
                    <Icon className="size-6" />
                  </a>
                </li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap items-center gap-4 md:order-1">
            <p className="font-mono text-xs tracking-wider text-nav-muted uppercase">
              © {siteConfig.name}. All rights reserved.
            </p>
            <ThemeMenu className="border-white/30 bg-transparent text-white hover:bg-white/15 focus-visible:outline-white" />
          </div>
        </div>
      </div>
    </footer>
  );
}
