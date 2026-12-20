import React from "react";
import { prisma } from "@/lib/prisma";
import BannersManagerClient, {
  LinkOption,
} from "@/components/admin/BannersManagerClient";

export const revalidate = 0;

export default async function AdminBannersPage() {
  const [banners, packages, destinations, hotels] = await Promise.all([
    prisma.banner.findMany({
      orderBy: { order: "asc" },
    }),
    prisma.package.findMany({
      where: { active: true },
      select: { title: true, slug: true },
      orderBy: { title: "asc" },
    }),
    prisma.destination.findMany({
      select: { name: true, slug: true },
      orderBy: { name: "asc" },
    }),
    prisma.hotel.findMany({
      where: { active: true },
      select: { name: true, slug: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const linkOptions: LinkOption[] = [
    { label: "Home Page", value: "/", group: "Pages" },
    { label: "All Tour Packages", value: "/packages", group: "Pages" },
    { label: "Partner Hotels & Resorts", value: "/hotels", group: "Pages" },
    { label: "Kerala Destinations", value: "/destinations", group: "Pages" },
    { label: "About Us", value: "/about", group: "Pages" },
    { label: "Contact & Enquiries", value: "/contact", group: "Pages" },
    ...packages.map((p) => ({
      label: p.title,
      value: `/packages/${p.slug}`,
      group: "Tour Packages",
    })),
    ...hotels.map((h) => ({
      label: h.name,
      value: `/hotels/${h.slug}`,
      group: "Hotels & Resorts",
    })),
    ...destinations.map((d) => ({
      label: d.name,
      value: `/destinations/${d.slug}`,
      group: "Destinations",
    })),
  ];

  return (
    <BannersManagerClient
      initialBanners={banners}
      linkOptions={linkOptions}
    />
  );
}
