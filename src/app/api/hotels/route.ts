import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionAdmin } from "@/lib/auth";
import { revalidatePublicPages } from "@/lib/revalidate";
import bcrypt from "bcryptjs";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const includeInactive = searchParams.get("all") === "true";

    if (includeInactive) {
      const admin = await getSessionAdmin();
      if (!admin) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }

    const hotels = await prisma.hotel.findMany({
      where: includeInactive ? {} : { active: true },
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
        images: true,
        active: true,
        createdAt: true,
        rooms: {
          where: includeInactive ? {} : { active: true },
          orderBy: { pricePerNight: "asc" },
        },
      },
    });

    return NextResponse.json({ hotels });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch hotels" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const admin = await getSessionAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const {
      name,
      slug,
      email,
      password,
      phone,
      location,
      address,
      description,
      starRating,
      amenities,
      coverImage,
      images,
      active,
    } = body;

    const normalizedImages = Array.isArray(images)
      ? images.map((u: unknown) => String(u).trim()).filter(Boolean)
      : typeof images === "string" && images.trim().startsWith("[")
      ? JSON.parse(images)
      : [];
    const primaryCover =
      coverImage || normalizedImages[0] || "/assets/img/2.jpg";

    if (!name || !email || !password || !location || !description) {
      return NextResponse.json(
        { error: "Name, email, password, location, and description are required" },
        { status: 400 }
      );
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existingEmail = await prisma.hotel.findUnique({
      where: { email: normalizedEmail },
    });
    if (existingEmail) {
      return NextResponse.json(
        { error: "A hotel with this email already exists" },
        { status: 400 }
      );
    }

    const baseSlug =
      (slug || name)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") || "hotel";

    const existingSlug = await prisma.hotel.findUnique({
      where: { slug: baseSlug },
    });
    const finalSlug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const hashedPassword = await bcrypt.hash(password, 10);

    const hotel = await prisma.hotel.create({
      data: {
        name: name.trim(),
        slug: finalSlug,
        email: normalizedEmail,
        password: hashedPassword,
        phone: phone?.trim() || null,
        location: location.trim(),
        address: address?.trim() || null,
        description: description.trim(),
        starRating: Number(starRating) || 4,
        amenities: amenities || null,
        coverImage: primaryCover,
        images: normalizedImages.length > 0 ? JSON.stringify(normalizedImages) : null,
        active: active !== undefined ? Boolean(active) : true,
      },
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
    return NextResponse.json({ success: true, hotel }, { status: 201 });
  } catch (error: any) {
    console.error("Create hotel error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create hotel" },
      { status: 500 }
    );
  }
}
