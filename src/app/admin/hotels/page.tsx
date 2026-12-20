import React from "react";
import { prisma } from "@/lib/prisma";
import HotelsManagerClient from "@/components/admin/HotelsManagerClient";

export const revalidate = 0;

export default async function AdminHotelsPage() {
  const hotelsData = await prisma.hotel.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      slug: true,
      email: true,
      phone: true,
      location: true,
      address: true,
      description: true,
      starRating: true,
      amenities: true,
      coverImage: true,
      active: true,
      rooms: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  const hotels = hotelsData.map((h) => ({
    id: h.id,
    name: h.name,
    slug: h.slug,
    email: h.email,
    phone: h.phone,
    location: h.location,
    address: h.address,
    description: h.description,
    starRating: h.starRating,
    amenities: h.amenities,
    coverImage: h.coverImage,
    active: h.active,
    rooms: h.rooms.map((r) => ({
      id: r.id,
      hotelId: r.hotelId,
      name: r.name,
      roomType: r.roomType,
      pricePerNight: r.pricePerNight,
      maxGuests: r.maxGuests,
      bedType: r.bedType,
      description: r.description,
      amenities: r.amenities,
      imageUrl: r.imageUrl,
      availableRooms: r.availableRooms,
      active: r.active,
    })),
  }));

  return <HotelsManagerClient initialHotels={hotels} />;
}
