import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionAdmin, getSessionHotel } from "@/lib/auth";
import { revalidatePublicPages } from "@/lib/revalidate";
import bcrypt from "bcryptjs";

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const hotel = await prisma.hotel.findFirst({
      where: { OR: [{ id }, { slug: id }] },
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
        images: true,
        active: true,
        createdAt: true,
        rooms: {
          where: { active: true },
          orderBy: { pricePerNight: "asc" },
        },
      },
    });

    if (!hotel) {
      return NextResponse.json({ error: "Hotel not found" }, { status: 404 });
    }

    return NextResponse.json({ hotel });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch hotel" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const [admin, sessionHotel] = await Promise.all([
      getSessionAdmin(),
      getSessionHotel(),
    ]);

    const { id } = params;
    if (!admin && (!sessionHotel || sessionHotel.id !== id)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const updateData: any = {};

    if (body.name !== undefined) updateData.name = body.name.trim();
    if (body.phone !== undefined) updateData.phone = body.phone?.trim() || null;
    if (body.location !== undefined) updateData.location = body.location.trim();
    if (body.address !== undefined) updateData.address = body.address?.trim() || null;
    if (body.description !== undefined) updateData.description = body.description.trim();
    if (body.starRating !== undefined) updateData.starRating = Number(body.starRating) || 4;
    if (body.amenities !== undefined) updateData.amenities = body.amenities || null;
    if (body.coverImage !== undefined) updateData.coverImage = body.coverImage || null;
    if (body.images !== undefined) {
      const list = Array.isArray(body.images)
        ? body.images.map((u: unknown) => String(u).trim()).filter(Boolean)
        : typeof body.images === "string" && body.images.trim().startsWith("[")
        ? JSON.parse(body.images)
        : [];
      updateData.images = list.length > 0 ? JSON.stringify(list) : null;
      if (!body.coverImage && list[0]) {
        updateData.coverImage = list[0];
      }
    }

    // Only admin can change email, active status, or password
    if (admin) {
      if (body.email !== undefined) updateData.email = body.email.toLowerCase().trim();
      if (body.active !== undefined) updateData.active = Boolean(body.active);
      if (body.password && body.password.trim().length > 0) {
        updateData.password = await bcrypt.hash(body.password.trim(), 10);
      }
    }

    const updated = await prisma.hotel.update({
      where: { id },
      data: updateData,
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
        images: true,
        active: true,
        createdAt: true,
      },
    });

    revalidatePublicPages();
    return NextResponse.json({ success: true, hotel: updated });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to update hotel" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const admin = await getSessionAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = params;
    await prisma.hotel.delete({ where: { id } });
    return NextResponse.json({ success: true, message: "Hotel deleted" });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to delete hotel" },
      { status: 500 }
    );
  }
}
