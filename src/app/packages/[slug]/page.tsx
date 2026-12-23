import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import PackageDetailClient from "@/components/packages/PackageDetailClient";
import { ArrowLeft, MapPin, Clock, Star, Share2 } from "lucide-react";

export const revalidate = 60;

interface Props {
  params: { slug: string };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const pkg = await prisma.package.findFirst({
    where: { OR: [{ slug: params.slug }, { id: params.slug }] },
    select: {
      title: true,
      overview: true,
      price: true,
      durationDays: true,
      durationNights: true,
      destinationName: true,
      coverImage: true,
    },
  });

  if (!pkg) {
    return { title: "Package Not Found" };
  }

  const title = `${pkg.title} (${pkg.durationDays}D/${pkg.durationNights}N)`;
  const description = `${pkg.destinationName} • ₹${pkg.price.toLocaleString("en-IN")} — ${pkg.overview.slice(0, 150)}`;
  const image = pkg.coverImage || "/assets/img/1.jpg";

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [{ url: image, width: 1200, height: 630, alt: pkg.title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

export default async function PackageDetailPage({ params }: Props) {
  const { slug } = params;

  const [pkg, waSetting] = await Promise.all([
    prisma.package.findFirst({
      where: {
        OR: [{ slug }, { id: slug }],
      },
      include: {
        images: { orderBy: { order: "asc" } },
        itineraries: { orderBy: { dayNumber: "asc" } },
        destination: true,
      },
    }),
    prisma.websiteSetting.findUnique({
      where: { key: "whatsapp_number" },
    }),
  ]);

  if (!pkg) {
    notFound();
  }

  return (
    <div className="flex flex-col min-h-screen bg-[#F3F6FD]">
      {/* Header Bar */}
      <section className="bg-[#181f3d] text-white py-12 border-b border-[#2d3766]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link
            href="/packages"
            className="inline-flex items-center gap-1.5 text-xs text-gray-300 hover:text-[#F79837] mb-4 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to All Packages
          </Link>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <span className="bg-[#F79837] text-white text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded">
                  {pkg.category}
                </span>
                <span className="text-gray-300 text-xs flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#F79837]" />
                  {pkg.destinationName}
                </span>
                <span className="text-gray-300 text-xs flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#F79837]" />
                  {pkg.durationDays} Days / {pkg.durationNights} Nights
                </span>
              </div>
              <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-bold text-white">
                {pkg.title}
              </h1>
            </div>

            <div className="flex items-center gap-3">
              <a
                href="#enquiry"
                className="btn-theme-accent text-xs py-2.5 px-6"
              >
                Book This Package
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Main Container */}
      <section className="py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <PackageDetailClient pkg={pkg} whatsappNumber={waSetting?.value} />
        </div>
      </section>
    </div>
  );
}
