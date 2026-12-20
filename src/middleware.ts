import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const SECRET_KEY = new TextEncoder().encode(
  process.env.JWT_SECRET || "layali-kerala-secret-jwt-key-2024"
);

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Protect /admin routes (except /admin/login)
  if (pathname.startsWith("/admin") && !pathname.startsWith("/admin/login")) {
    const token = request.cookies.get("admin_token")?.value;

    if (!token) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("from", pathname);
      return NextResponse.redirect(loginUrl);
    }

    try {
      await jwtVerify(token, SECRET_KEY);
      return NextResponse.next();
    } catch (err) {
      const loginUrl = new URL("/admin/login", request.url);
      return NextResponse.redirect(loginUrl);
    }
  }

  // Protect /hotel routes (except /hotel/login)
  if (pathname.startsWith("/hotel") && !pathname.startsWith("/hotel/login") && !pathname.startsWith("/hotels")) {
    const token = request.cookies.get("hotel_token")?.value;

    if (!token) {
      const loginUrl = new URL("/hotel/login", request.url);
      loginUrl.searchParams.set("from", pathname);
      return NextResponse.redirect(loginUrl);
    }

    try {
      const { payload } = await jwtVerify(token, SECRET_KEY);
      if (payload.role !== "hotel") {
        const loginUrl = new URL("/hotel/login", request.url);
        return NextResponse.redirect(loginUrl);
      }
      return NextResponse.next();
    } catch (err) {
      const loginUrl = new URL("/hotel/login", request.url);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/hotel/:path*"],
};
