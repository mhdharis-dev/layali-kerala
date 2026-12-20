import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";

export const revalidate = 3600;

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

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSafeSiteUrl();

  const staticRoutes: MetadataRoute.Sitemap = [
    "",
    "/packages",
    "/destinations",
    "/hotels",
    "/about",
    "/contact",
  ].map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: path === "" ? 1.0 : 0.8,
  }));

  try {
    const [packages, destinations, hotels] = await Promise.all([
      prisma.package.findMany({
        where: { active: true },
        select: { slug: true, updatedAt: true },
      }),
      prisma.destination.findMany({
        select: { slug: true, updatedAt: true },
      }),
      prisma.hotel.findMany({
        where: { active: true },
        select: { slug: true, updatedAt: true },
      }),
    ]);

    const dynamicRoutes: MetadataRoute.Sitemap = [
      ...packages.map((p) => ({
        url: `${baseUrl}/packages/${p.slug}`,
        lastModified: p.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.9,
      })),
      ...destinations.map((d) => ({
        url: `${baseUrl}/destinations/${d.slug}`,
        lastModified: d.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.8,
      })),
      ...hotels.map((h) => ({
        url: `${baseUrl}/hotels/${h.slug}`,
        lastModified: h.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.8,
      })),
    ];

    return [...staticRoutes, ...dynamicRoutes];
  } catch {
    return staticRoutes;
  }
}
