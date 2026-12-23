import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionAdmin, getSessionHotel } from "@/lib/auth";
import { revalidatePublicPages } from "@/lib/revalidate";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const hotelId = searchParams.get("hotelId");
    const sessionHotel = await getSessionHotel();

    const where: any = {};
    if (hotelId) {
      where.hotelId = hotelId;
    } else if (sessionHotel) {
      where.hotelId = sessionHotel.id;
    } else {
      where.active = true;
    }

    const rooms = await prisma.hotelRoom.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ rooms });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch rooms" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const [admin, sessionHotel] = await Promise.all([
      getSessionAdmin(),
      getSessionHotel(),
    ]);

    if (!admin && !sessionHotel) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const targetHotelId = admin && body.hotelId ? body.hotelId : sessionHotel?.id;

    if (!targetHotelId) {
      return NextResponse.json(
        { error: "Hotel ID is required" },
        { status: 400 }
      );
    }

    const {
      name,
      roomType,
      pricePerNight,
      maxGuests,
      bedType,
      description,
      amenities,
      imageUrl,
      images,
      availableRooms,
      active,
    } = body;

    if (!name || !description) {
      return NextResponse.json(
        { error: "Room name and description are required" },
        { status: 400 }
      );
    }

    const normalizedImages = Array.isArray(images)
      ? images.map((u: unknown) => String(u).trim()).filter(Boolean)
      : typeof images === "string" && images.trim().startsWith("[")
      ? JSON.parse(images)
      : [];
    const primaryImage =
      imageUrl || normalizedImages[0] || "/assets/img/2.jpg";

    const room = await prisma.hotelRoom.create({
      data: {
        hotelId: targetHotelId,
        name: name.trim(),
        roomType: roomType || "Deluxe",
        pricePerNight: Number(pricePerNight) || 0,
        maxGuests: Number(maxGuests) || 2,
        bedType: bedType?.trim() || "King Bed",
        description: description.trim(),
        amenities: amenities || null,
        imageUrl: primaryImage,
        images: normalizedImages.length > 0 ? JSON.stringify(normalizedImages) : null,
        availableRooms: Number(availableRooms) || 1,
        active: active !== undefined ? Boolean(active) : true,
      },
    });

    revalidatePublicPages();
    return NextResponse.json({ success: true, room }, { status: 201 });
  } catch (error: any) {
    console.error("Create room error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create room" },
      { status: 500 }
    );
  }
}
