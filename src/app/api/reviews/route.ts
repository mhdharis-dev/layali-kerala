import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionAdmin } from "@/lib/auth";
import { revalidatePublicPages } from "@/lib/revalidate";
import { CustomerReview, parseReviewsJson } from "@/lib/reviews";

const REVIEWS_KEY = "customer_reviews";

export async function GET() {
  try {
    const setting = await prisma.websiteSetting.findUnique({
      where: { key: REVIEWS_KEY },
    });
    const reviews = parseReviewsJson(setting?.value);
    return NextResponse.json({ reviews });
  } catch {
    return NextResponse.json(
      { error: "Failed to load reviews" },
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
    const name = String(body.name || "").trim();
    const location = String(body.location || "").trim();
    const quoteEn = String(body.quoteEn || "").trim();
    const quoteAr = String(body.quoteAr || "").trim();
    const rating = Math.min(5, Math.max(1, Number(body.rating) || 5));

    if (!name || !quoteEn) {
      return NextResponse.json(
        { error: "Reviewer name and review text are required" },
        { status: 400 }
      );
    }

    const setting = await prisma.websiteSetting.findUnique({
      where: { key: REVIEWS_KEY },
    });
    const current = parseReviewsJson(setting?.value);

    const newReview: CustomerReview = {
      id: `rev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name,
      location: location || "Kerala Visitor",
      rating,
      quoteEn,
      ...(quoteAr ? { quoteAr } : {}),
    };

    const updated = [newReview, ...current];
    await prisma.websiteSetting.upsert({
      where: { key: REVIEWS_KEY },
      update: { value: JSON.stringify(updated) },
      create: { key: REVIEWS_KEY, value: JSON.stringify(updated) },
    });

    revalidatePublicPages();
    return NextResponse.json({ success: true, review: newReview, reviews: updated }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to save review" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const admin = await getSessionAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Review id is required" }, { status: 400 });
    }

    const setting = await prisma.websiteSetting.findUnique({
      where: { key: REVIEWS_KEY },
    });
    const current = parseReviewsJson(setting?.value);
    const updated = current.filter((r) => r.id !== id);

    await prisma.websiteSetting.upsert({
      where: { key: REVIEWS_KEY },
      update: { value: JSON.stringify(updated) },
      create: { key: REVIEWS_KEY, value: JSON.stringify(updated) },
    });

    revalidatePublicPages();
    return NextResponse.json({ success: true, reviews: updated });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete review" },
      { status: 500 }
    );
  }
}
