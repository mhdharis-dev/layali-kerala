import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { signHotelToken } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    const hotel = await prisma.hotel.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    if (!hotel) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    if (!hotel.active) {
      return NextResponse.json(
        { error: "This hotel account is currently inactive. Please contact Layali Kerala admin." },
        { status: 403 }
      );
    }

    const isValid = await bcrypt.compare(password, hotel.password);
    if (!isValid) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    const token = await signHotelToken({
      id: hotel.id,
      email: hotel.email,
      name: hotel.name,
      slug: hotel.slug,
      role: "hotel",
    });

    const response = NextResponse.json({
      success: true,
      hotel: {
        id: hotel.id,
        name: hotel.name,
        email: hotel.email,
        slug: hotel.slug,
      },
    });

    response.cookies.set({
      name: "hotel_token",
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });

    return response;
  } catch (error: any) {
    console.error("Hotel login error:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred" },
      { status: 500 }
    );
  }
}
