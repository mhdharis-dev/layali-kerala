import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionAdmin } from "@/lib/auth";
import bcrypt from "bcryptjs";
import { ImportedResort, makeSlug } from "@/lib/hotelImport";

export async function POST(request: Request) {
  try {
    const admin = await getSessionAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const resorts: ImportedResort[] = Array.isArray(body?.resorts)
      ? body.resorts
      : [];

    if (resorts.length === 0) {
      return NextResponse.json(
        { error: "No resorts provided to save." },
        { status: 400 }
      );
    }

    let createdHotels = 0;
    let updatedHotels = 0;
    let createdRooms = 0;

    for (const resort of resorts) {
      const name = (resort.name || "").trim();
      if (!name) continue;

      const baseSlug = makeSlug(name);
      const email = (
        resort.email?.trim() || `${baseSlug}@layalikerala.com`
      ).toLowerCase();

      // Merge if hotel with matching slug, email, or name already exists
      const existingHotel = await prisma.hotel.findFirst({
        where: {
          OR: [
            { slug: baseSlug },
            { email },
            { name },
          ],
        },
      });

      const validRooms = (resort.rooms || [])
        .filter((rm) => rm.name && rm.name.trim().length > 0)
        .map((rm) => ({
          name: rm.name.trim(),
          roomType: rm.roomType || "Deluxe",
          pricePerNight: Number(rm.pricePerNight) || 0,
          maxGuests: Number(rm.maxGuests) || 2,
          bedType: rm.bedType?.trim() || "King Bed",
          availableRooms: Number(rm.availableRooms) || 1,
          description:
            rm.description?.trim() ||
            `${rm.name.trim()} at ${name}.`,
          amenities: rm.amenities || null,
          imageUrl: "/assets/img/2.jpg",
          active: true,
        }));

      if (existingHotel) {
        await prisma.hotel.update({
          where: { id: existingHotel.id },
          data: {
            location: resort.location?.trim() || existingHotel.location,
            phone: resort.phone?.trim() || existingHotel.phone,
            starRating: Number(resort.starRating) || existingHotel.starRating,
            description: resort.description?.trim() || existingHotel.description,
          },
        });

        if (validRooms.length > 0) {
          await prisma.hotelRoom.createMany({
            data: validRooms.map((r) => ({
              ...r,
              hotelId: existingHotel.id,
            })),
          });
          createdRooms += validRooms.length;
        }
        updatedHotels += 1;
      } else {
        const hashedPassword = await bcrypt.hash(
          resort.password?.trim() || "hotel123",
          10
        );

        const existingEmailCheck = await prisma.hotel.findUnique({
          where: { email },
        });
        const finalEmail = existingEmailCheck
          ? `${baseSlug}-${Date.now().toString().slice(-4)}@layalikerala.com`
          : email;

        const existingSlugCheck = await prisma.hotel.findUnique({
          where: { slug: baseSlug },
        });
        const finalSlug = existingSlugCheck
          ? `${baseSlug}-${Date.now().toString().slice(-4)}`
          : baseSlug;

        await prisma.hotel.create({
          data: {
            name,
            slug: finalSlug,
            email: finalEmail,
            password: hashedPassword,
            phone: resort.phone?.trim() || null,
            location: resort.location?.trim() || "Kerala",
            description:
              resort.description?.trim() ||
              `${name} in ${resort.location?.trim() || "Kerala"}.`,
            starRating: Number(resort.starRating) || 4,
            amenities:
              resort.amenities ||
              "Free Wi-Fi\nHalal Dining\n24/7 Room Service\nAirport Transfer",
            coverImage: "/assets/img/2.jpg",
            active: true,
            rooms: {
              create: validRooms,
            },
          },
        });

        createdHotels += 1;
        createdRooms += validRooms.length;
      }
    }

    return NextResponse.json(
      {
        success: true,
        createdHotels,
        updatedHotels,
        createdRooms,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Bulk import error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to save imported resorts" },
      { status: 500 }
    );
  }
}
