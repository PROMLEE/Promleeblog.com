import type { MetadataRoute } from "next";
import { siteUrl, translationLocales } from "@/lib/i18n/routing";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: "/api/" },
      // Training-only tokens are blocked. Search and user-request bots stay allowed.
      { userAgent: "GPTBot", disallow: "/" },
      { userAgent: "ClaudeBot", disallow: "/" },
      { userAgent: "Google-Extended", disallow: "/" },
      { userAgent: "Applebot-Extended", disallow: "/" },
    ],
    sitemap: [
      `${siteUrl}/sitemap.xml`,
      ...translationLocales.map((locale) => `${siteUrl}/${locale}/sitemap.xml`),
    ],
  };
}
