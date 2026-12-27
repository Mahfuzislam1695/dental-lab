import type { MetadataRoute } from "next";

import { siteConfig } from "@/config/site";

const PUBLIC_PATHS = ["/home", "/login", "/signup", "/contact", "/terms", "/privacy"] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PATHS.map((path) => ({
    url: `${siteConfig.url}${path}`,
    changeFrequency: "monthly",
    priority: path === "/home" ? 1 : 0.5,
  }));
}
