import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionAdmin, getSessionHotel } from "@/lib/auth";
import { revalidatePublicPages } from "@/lib/revalidate";

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const [admin, sessionHotel] = await Promise.all([
      getSessionAdmin(),
      getSessionHotel(),
    ]);

    if (!admin && !sessionHotel) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = params;
    const existing = await prisma.hotelRoom.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 });
    }

    if (!admin && sessionHotel?.id !== existing.hotelId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    let serializedImages: string | null | undefined = undefined;
    let resolvedImageUrl = body.imageUrl;
    if (body.images !== undefined) {
      const list = Array.isArray(body.images)
        ? body.images.map((u: unknown) => String(u).trim()).filter(Boolean)
        : typeof body.images === "string" && body.images.trim().startsWith("[")
        ? JSON.parse(body.images)
        : [];
      serializedImages = list.length > 0 ? JSON.stringify(list) : null;
      if (!resolvedImageUrl && list[0]) {
        resolvedImageUrl = list[0];
      }
    }

    const updated = await prisma.hotelRoom.update({
      where: { id },
      data: {
        name: body.name !== undefined ? body.name.trim() : undefined,
        roomType: body.roomType,
        pricePerNight:
          body.pricePerNight !== undefined
            ? Number(body.pricePerNight)
            : undefined,
        maxGuests:
          body.maxGuests !== undefined ? Number(body.maxGuests) : undefined,
        bedType: body.bedType,
        description:
          body.description !== undefined ? body.description.trim() : undefined,
        amenities: body.amenities,
        imageUrl: resolvedImageUrl,
        images: serializedImages,
        availableRooms:
          body.availableRooms !== undefined
            ? Number(body.availableRooms)
            : undefined,
        active: body.active !== undefined ? Boolean(body.active) : undefined,
      },
    });

    revalidatePublicPages();
    return NextResponse.json({ success: true, room: updated });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to update room" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const [admin, sessionHotel] = await Promise.all([
      getSessionAdmin(),
      getSessionHotel(),
    ]);

    if (!admin && !sessionHotel) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = params;
    const existing = await prisma.hotelRoom.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 });
    }

    if (!admin && sessionHotel?.id !== existing.hotelId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await prisma.hotelRoom.delete({ where: { id } });
    revalidatePublicPages();
    return NextResponse.json({ success: true, message: "Room deleted" });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to delete room" },
      { status: 500 }
    );
  }
}
