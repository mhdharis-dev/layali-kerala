import { NextResponse } from "next/server";
import { getSessionAdmin } from "@/lib/auth";
import * as XLSX from "xlsx";
import type { ImportedDestination } from "@/lib/destinationImport";

export const runtime = "nodejs";

type AiDestinationResult =
  | { status: "valid"; destinations: ImportedDestination[] }
  | { status: "rejected"; reason: string }
  | { status: "unavailable" };

function buildImportedDestination(raw: any, idx: number): ImportedDestination {
  const uid = `${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`;
  return {
    tempId: `dest_${uid}`,
    name: String(raw.name || `Destination ${idx + 1}`).trim(),
    location: String(raw.location || "Kerala").trim(),
    description: String(raw.description || "").trim(),
    touristAttractions: Array.isArray(raw.touristAttractions)
      ? raw.touristAttractions.join("\n")
      : String(raw.touristAttractions || "").trim(),
    bestTimeToVisit: String(
      raw.bestTimeToVisit || "September to March"
    ).trim(),
    coverImage: "/assets/img/3.jpg",
    featured: true,
  };
}

async function analyzeDestinationsWithAi(
  rawText: string
): Promise<AiDestinationResult> {
  const geminiKey = process.env.GEMINI_API_KEY;
  if (!geminiKey) return { status: "unavailable" };

  const prompt = `You are a strict document validator and travel destination extractor for Layali Kerala.
First, inspect the document text and decide whether it is genuinely about travel destinations, tourist places, sightseeing spots, or regional travel guides.
If the document is NOT related to travel destinations or tourist places (for example: software documentation, resumes, general invoices, or unrelated spreadsheets), you MUST reject it by setting "isValidDocument": false and explaining why in "rejectionReason".

Return ONLY valid JSON matching this exact structure:
{
  "isValidDocument": true,
  "rejectionReason": "",
  "destinations": [
    {
      "name": "Destination Name (e.g. Munnar)",
      "location": "Region / District (e.g. Idukki, Kerala)",
      "description": "3-4 engaging sentences describing the destination.",
      "touristAttractions": "Newline-separated list of 5-8 attractions/features",
      "bestTimeToVisit": "September to March"
    }
  ]
}
Rules:
- If "isValidDocument" is false, set "destinations" to [] and provide a concise "rejectionReason".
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
          typeof parsed.rejectionReason === "string" &&
          parsed.rejectionReason.trim()
            ? parsed.rejectionReason.trim()
            : "Invalid document: This file does not contain travel destination or sightseeing details.",
      };
    }

    if (
      !Array.isArray(parsed?.destinations) ||
      parsed.destinations.length === 0
    ) {
      return {
        status: "rejected",
        reason:
          "Unmatched document: No travel destinations could be extracted from this file.",
      };
    }

    const destinations = parsed.destinations.map((d: any, idx: number) =>
      buildImportedDestination(d, idx)
    );
    return { status: "valid", destinations };
  } catch (err) {
    console.warn(
      "AI destination analysis error:",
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

    const fileName = file.name || "destinations";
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
            "Unmatched document: No readable text found in this file.",
        },
        { status: 422 }
      );
    }

    const aiResult = await analyzeDestinationsWithAi(textContent);
    if (aiResult.status === "rejected") {
      return NextResponse.json({ error: aiResult.reason }, { status: 422 });
    }
    if (aiResult.status === "unavailable") {
      return NextResponse.json(
        {
          error:
            "AI analysis service is temporarily unavailable. Please try again or add the destination manually.",
        },
        { status: 503 }
      );
    }

    return NextResponse.json({
      success: true,
      engine: "ai",
      fileName,
      destinations: aiResult.destinations,
    });
  } catch (error: any) {
    console.error("Analyze destination document error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to analyze destination document" },
      { status: 500 }
    );
  }
}
