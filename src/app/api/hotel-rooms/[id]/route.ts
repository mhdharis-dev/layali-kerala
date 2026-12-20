import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionAdmin, getSessionHotel } from "@/lib/auth";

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
        imageUrl: body.imageUrl,
        availableRooms:
          body.availableRooms !== undefined
            ? Number(body.availableRooms)
            : undefined,
        active: body.active !== undefined ? Boolean(body.active) : undefined,
      },
    });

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
    return NextResponse.json({ success: true, message: "Room deleted" });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to delete room" },
      { status: 500 }
    );
  }
}
