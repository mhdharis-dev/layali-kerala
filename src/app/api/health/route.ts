import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const revalidate = 0;

export async function GET() {
  const rawUrl = process.env.DATABASE_URL || "";
  const hasDatabaseUrl = rawUrl.length > 0;
  const hasSurroundingQuotes =
    (rawUrl.startsWith('"') && rawUrl.endsWith('"')) ||
    (rawUrl.startsWith("'") && rawUrl.endsWith("'"));
  const startsWithPostgres =
    rawUrl.startsWith("postgres://") || rawUrl.startsWith("postgresql://");

  let dbConnected = false;
  let errorMessage = "";

  try {
    await prisma.$queryRaw`SELECT 1`;
    dbConnected = true;
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : "Unknown DB error";
    // Strip any credentials if present in error text
    errorMessage = rawMsg.replace(/postgres(?:ql)?:\/\/[^\s@]+@/gi, "postgresql://***@");
  }

  return NextResponse.json(
    {
      ok: dbConnected,
      hasDatabaseUrl,
      hasSurroundingQuotes,
      startsWithPostgres,
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
      hasCloudinary: Boolean(
        process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_UPLOAD_PRESET
      ),
      errorMessage: dbConnected ? null : errorMessage,
    },
    { status: dbConnected ? 200 : 500 }
  );
}
