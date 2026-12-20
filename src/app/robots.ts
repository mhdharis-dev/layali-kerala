import type { MetadataRoute } from "next";

function getSafeSiteUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_APP_URL || "https://layalikerala.com").trim();
  const normalized =
    raw.startsWith("http://") || raw.startsWith("https://")
      ? raw
      : `https://${raw}`;
  try {
    return new URL(normalized).origin;
  } catch {
    return "https://layalikerala.com";
  }
}

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSafeSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/hotel", "/api"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
