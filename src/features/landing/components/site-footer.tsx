import { Mail } from "lucide-react";

import { ThemeMenu } from "@/components/shared/theme-menu";
import { siteConfig } from "@/config/site";

import { FOOTER_LINK_GROUPS, SOCIAL_LINKS, SUPPORT_EMAIL } from "../content";
import { FooterLinkList } from "./footer-link-list";
import { NewsletterSignup } from "./newsletter-signup";

const headingClass = "text-sm font-semibold tracking-wider uppercase";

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
    <footer className="bg-linear-to-r from-[#642866] to-[#6e44ff] text-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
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
            <p className="mt-4">{siteConfig.description}</p>
            {SUPPORT_EMAIL && (
              <a href={`mailto:${SUPPORT_EMAIL}`} className="mt-4 flex hover:underline">
                <Mail aria-hidden className="size-6 shrink-0" />
                <span className="ml-3 break-all">{SUPPORT_EMAIL}</span>
              </a>
            )}
          </div>
        </div>
        <div className="mt-8 border-t border-white pt-8 md:flex md:items-center md:justify-between">
          {SOCIAL_LINKS.length > 0 && (
            <ul className="flex space-x-6 max-md:mb-8 md:order-2">
              {SOCIAL_LINKS.map(({ label, href, icon: Icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="text-white hover:text-gray-400"
                  >
                    <Icon className="size-6" />
                  </a>
                </li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap items-center gap-4 md:order-1">
            <p className="text-base leading-6 text-white">
              © {siteConfig.name}. All rights reserved.
            </p>
            <ThemeMenu className="border border-white/60 bg-transparent text-white hover:bg-white/15 focus-visible:outline-white" />
          </div>
        </div>
      </div>
    </footer>
  );
}
