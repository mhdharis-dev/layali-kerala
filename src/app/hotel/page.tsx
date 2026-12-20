import React from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionHotel } from "@/lib/auth";
import HotelPortalClient from "@/components/hotel/HotelPortalClient";

export const revalidate = 0;

export default async function HotelPortalPage() {
  const session = await getSessionHotel();
  if (!session) {
    redirect("/hotel/login");
  }

  const hotel = await prisma.hotel.findUnique({
    where: { id: session.id },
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

  if (!hotel) {
    redirect("/hotel/login");
  }

  const serializedHotel = {
    ...hotel,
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
      active: r.active,
    })),
  };

  return <HotelPortalClient initialHotel={serializedHotel} />;
}
