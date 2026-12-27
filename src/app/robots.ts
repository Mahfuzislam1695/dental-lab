import type { MetadataRoute } from "next";

import { siteConfig } from "@/config/site";

/** Only the public pages are worth indexing; everything else sits behind the login. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/home", "/login", "/signup", "/contact", "/terms", "/privacy"],
      disallow: "/",
    },
    sitemap: `${siteConfig.url}/sitemap.xml`,
  };
}
