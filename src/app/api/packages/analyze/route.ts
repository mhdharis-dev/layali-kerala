import { NextResponse } from "next/server";
import { getSessionAdmin } from "@/lib/auth";
import * as XLSX from "xlsx";
import type { ImportedItinerary, ImportedPackage } from "@/lib/packageImport";

export const runtime = "nodejs";

type AiPackageResult =
  | { status: "valid"; packages: ImportedPackage[] }
  | { status: "rejected"; reason: string }
  | { status: "unavailable" };

function buildImportedPackage(raw: any, idx: number): ImportedPackage {
  const uid = `${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`;
  const itineraries: ImportedItinerary[] = Array.isArray(raw.itineraries)
    ? raw.itineraries.map((d: any, dIdx: number) => ({
        tempId: `pkg_day_${uid}_${dIdx}`,
        dayNumber: Number(d.dayNumber) || dIdx + 1,
        title: String(d.title || `Day ${dIdx + 1}`).trim(),
        description: String(d.description || "").trim(),
        meals: String(d.meals || "").trim(),
      }))
    : [];

  return {
    tempId: `pkg_${uid}`,
    title: String(raw.title || `Kerala Tour Package ${idx + 1}`).trim(),
    destinationName: String(raw.destinationName || "Kerala").trim(),
    category: String(raw.category || "Popular").trim(),
    durationDays: Number(raw.durationDays) || Math.max(itineraries.length, 1),
    durationNights:
      Number(raw.durationNights) ??
      Math.max((Number(raw.durationDays) || itineraries.length || 2) - 1, 0),
    price: Number(raw.price) || 0,
    coverImage: "/assets/img/1.jpg",
    overview: String(raw.overview || "").trim(),
    inclusions: Array.isArray(raw.inclusions)
      ? raw.inclusions.join("\n")
      : String(raw.inclusions || "").trim(),
    exclusions: Array.isArray(raw.exclusions)
      ? raw.exclusions.join("\n")
      : String(raw.exclusions || "").trim(),
    accommodation: String(raw.accommodation || "").trim(),
    featured: false,
    active: true,
    itineraries,
  };
}

async function analyzePackagesWithAi(rawText: string): Promise<AiPackageResult> {
  const geminiKey = process.env.GEMINI_API_KEY;
  if (!geminiKey) return { status: "unavailable" };

  const prompt = `You are a strict document validator and tour package extractor for Layali Kerala (a Kerala travel & tourism agency).
First, inspect the document text and decide whether it is genuinely a tour package brochure, travel itinerary, holiday quotation, or Kerala tour tariff sheet.
If the document is NOT related to tour packages or travel itineraries (for example: software documentation, resumes, general invoices, restaurant menus without tour packages, or unrelated files), you MUST reject it by setting "isValidDocument": false and explaining why in "rejectionReason".

Return ONLY valid JSON matching this exact structure:
{
  "isValidDocument": true,
  "rejectionReason": "",
  "packages": [
    {
      "title": "Package Title",
      "destinationName": "Munnar & Alleppey",
      "category": "Popular | Honeymoon | Family | Luxury | Nature | Medical",
      "durationDays": 4,
      "durationNights": 3,
      "price": 25000,
      "overview": "2-3 sentence summary of the tour package.",
      "inclusions": "Newline-separated list of inclusions",
      "exclusions": "Newline-separated list of exclusions",
      "accommodation": "Short summary of stay type",
      "itineraries": [
        {
          "dayNumber": 1,
          "title": "Arrival & Transfer",
          "description": "Day activities summary",
          "meals": "Breakfast, Dinner"
        }
      ]
    }
  ]
}
Rules:
- If "isValidDocument" is false, set "packages" to [] and provide a concise "rejectionReason".
- If "isValidDocument" is true and price is not listed, set price to 0.
Document text:
${rawText.slice(0, 18000)}`;

  try {
    let jsonText = "";
    const models = ["gemini-3.5-flash-lite", "gemini-3.8-flash"];
    for (const model of models) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": geminiKey,
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: "application/json" },
          }),
        }
      );
      if (res.ok) {
        const data = await res.json();
        jsonText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
        if (jsonText) break;
      }
    }

    if (!jsonText) return { status: "unavailable" };
    const parsed = JSON.parse(jsonText);

    if (parsed?.isValidDocument === false) {
      return {
        status: "rejected",
        reason:
          typeof parsed.rejectionReason === "string" && parsed.rejectionReason.trim()
            ? parsed.rejectionReason.trim()
            : "Invalid document: This file does not contain tour package or travel itinerary details.",
      };
    }

    if (!Array.isArray(parsed?.packages) || parsed.packages.length === 0) {
      return {
        status: "rejected",
        reason:
          "Unmatched document: No tour package details could be extracted from this file.",
      };
    }

    const packages = parsed.packages.map((p: any, idx: number) =>
      buildImportedPackage(p, idx)
    );
    return { status: "valid", packages };
  } catch (err) {
    console.warn(
      "AI package analysis error:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return { status: "unavailable" };
  }
}

export async function POST(request: Request) {
  try {
    const admin = await getSessionAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "Please upload a PDF, Excel (.xlsx/.xls), CSV, or TXT file." },
        { status: 400 }
      );
    }

    const fileName = file.name || "packages";
    const lowerName = fileName.toLowerCase();
    const buffer = Buffer.from(await file.arrayBuffer());
    let textContent = "";

    if (
      lowerName.endsWith(".xlsx") ||
      lowerName.endsWith(".xls") ||
      lowerName.endsWith(".csv")
    ) {
      const wb = XLSX.read(buffer, { type: "buffer" });
      textContent = wb.SheetNames.map((s) =>
        XLSX.utils.sheet_to_csv(wb.Sheets[s])
      )
        .join("\n")
        .trim();
    } else if (lowerName.endsWith(".pdf")) {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { PDFParse } = require("pdf-parse");
      const parser = new PDFParse({ data: buffer });
      try {
        const textResult = await parser.getText();
        textContent = (textResult?.text || "")
          .replace(/--\s*\d+\s+of\s+\d+\s*--/gi, "")
          .trim();
      } finally {
        await parser.destroy().catch(() => {});
      }
    } else if (lowerName.endsWith(".txt")) {
      textContent = buffer.toString("utf-8").trim();
    } else {
      return NextResponse.json(
        { error: "Unsupported format. Please upload PDF, XLSX, XLS, CSV, or TXT." },
        { status: 400 }
      );
    }

    if (textContent.length < 15) {
      return NextResponse.json(
        {
          error:
            "Unmatched document: No readable text found in this file. Please upload a text-based tour package PDF, Excel, CSV, or TXT file.",
        },
        { status: 422 }
      );
    }

    const aiResult = await analyzePackagesWithAi(textContent);
    if (aiResult.status === "rejected") {
      return NextResponse.json({ error: aiResult.reason }, { status: 422 });
    }
    if (aiResult.status === "unavailable") {
      return NextResponse.json(
        {
          error:
            "AI analysis service is temporarily unavailable. Please try again or add the package manually.",
        },
        { status: 503 }
      );
    }

    return NextResponse.json({
      success: true,
      engine: "ai",
      fileName,
      packages: aiResult.packages,
    });
  } catch (error: any) {
    console.error("Analyze package document error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to analyze package document" },
      { status: 500 }
    );
  }
}
