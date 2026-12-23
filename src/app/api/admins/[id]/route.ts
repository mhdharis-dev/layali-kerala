import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionAdmin } from "@/lib/auth";
import bcrypt from "bcryptjs";

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const currentAdmin = await getSessionAdmin();
    if (!currentAdmin || currentAdmin.role !== "superadmin") {
      return NextResponse.json(
        { error: "Only the main superadmin can edit admin accounts." },
        { status: 403 }
      );
    }

    const { id } = params;
    const body = await request.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").toLowerCase().trim();
    const role = String(body.role || "staff").trim();
    const password = String(body.password || "");

    if (!name || !email) {
      return NextResponse.json(
        { error: "Name and email are required." },
        { status: 400 }
      );
    }

    const existingWithEmail = await prisma.admin.findFirst({
      where: {
        email,
        NOT: { id },
      },
      select: { id: true },
    });
    if (existingWithEmail) {
      return NextResponse.json(
        { error: "Another admin with this email already exists." },
        { status: 400 }
      );
    }

    const updateData: {
      name: string;
      email: string;
      role: string;
      password?: string;
    } = {
      name,
      email,
      role,
    };

    if (password.trim()) {
      updateData.password = await bcrypt.hash(password.trim(), 10);
    }

    const updated = await prisma.admin.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ success: true, admin: updated });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to update admin account." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const currentAdmin = await getSessionAdmin();
    if (!currentAdmin || currentAdmin.role !== "superadmin") {
      return NextResponse.json(
        { error: "Only the main superadmin can delete admin accounts." },
        { status: 403 }
      );
    }

    const { id } = params;
    if (id === currentAdmin.id) {
      return NextResponse.json(
        { error: "You cannot delete your own active account." },
        { status: 400 }
      );
    }

    await prisma.admin.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to delete admin account." },
      { status: 500 }
    );
  }
}
