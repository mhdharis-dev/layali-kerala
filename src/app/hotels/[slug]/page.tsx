import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import HotelDetailClient from "@/components/hotels/HotelDetailClient";
import { ArrowLeft, MapPin, Star, Phone } from "lucide-react";

export const revalidate = 60;

interface Props {
  params: { slug: string };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const hotel = await prisma.hotel.findFirst({
    where: { OR: [{ slug: params.slug }, { id: params.slug }], active: true },
    select: {
      name: true,
      location: true,
      starRating: true,
      description: true,
      coverImage: true,
    },
  });

  if (!hotel) {
    return { title: "Hotel Not Found" };
  }

  const title = `${hotel.name} — ${hotel.location}`;
  const description = `${hotel.starRating}-Star Partner Property in ${hotel.location}. ${hotel.description.slice(0, 140)}`;
  const image = hotel.coverImage || "/assets/img/2.jpg";

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [{ url: image, width: 1200, height: 630, alt: hotel.name }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

export default async function HotelDetailPage({ params }: Props) {
  const { slug } = params;

  const [hotel, waSetting] = await Promise.all([
    prisma.hotel.findFirst({
      where: {
        OR: [{ slug }, { id: slug }],
        active: true,
      },
      include: {
        rooms: {
          where: { active: true },
          orderBy: { pricePerNight: "asc" },
        },
      },
    }),
    prisma.websiteSetting.findUnique({
      where: { key: "whatsapp_number" },
    }),
  ]);

  if (!hotel) {
    notFound();
  }

  const serializedHotel = {
    id: hotel.id,
    name: hotel.name,
    slug: hotel.slug,
    phone: hotel.phone,
    location: hotel.location,
    address: hotel.address,
    description: hotel.description,
    starRating: hotel.starRating,
    amenities: hotel.amenities,
    coverImage: hotel.coverImage,
    rooms: hotel.rooms.map((r) => ({
      id: r.id,
      name: r.name,
      roomType: r.roomType,
      pricePerNight: r.pricePerNight,
      maxGuests: r.maxGuests,
      bedType: r.bedType,
      description: r.description,
      amenities: r.amenities,
      imageUrl: r.imageUrl,
      availableRooms: r.availableRooms,
    })),
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#F3F6FD]">
      {/* Header */}
      <section className="bg-[#181f3d] text-white py-12 border-b border-[#2d3766]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link
            href="/hotels"
            className="inline-flex items-center gap-1.5 text-xs text-gray-300 hover:text-[#F79837] mb-4 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Partner Hotels
          </Link>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-3 mb-2">
                <span className="bg-[#F79837] text-white text-xs font-bold px-2.5 py-0.5 rounded inline-flex items-center gap-1">
                  <Star className="w-3 h-3 fill-white" /> {hotel.starRating}-Star Property
                </span>
                <span className="text-gray-300 text-xs flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#F79837]" />
                  {hotel.location}
                </span>
                {hotel.phone && (
                  <span className="text-gray-300 text-xs flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-[#F79837]" />
                    {hotel.phone}
                  </span>
                )}
              </div>
              <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-bold text-white">
                {hotel.name}
              </h1>
            </div>
          </div>
        </div>
      </section>

      <section className="py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <HotelDetailClient
            hotel={serializedHotel}
            whatsappNumber={waSetting?.value}
          />
        </div>
      </section>
    </div>
  );
}
