import { NextResponse } from "next/server";
import { getSessionHotel } from "@/lib/auth";

export async function GET() {
  const hotel = await getSessionHotel();
  if (!hotel) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ hotel });
}
