import { NextResponse } from "next/server";
import { getSessionAdmin } from "@/lib/auth";
import * as XLSX from "xlsx";
import {
  ImportedResort,
  ImportedRoom,
  guessRoomType,
  makeSlug,
} from "@/lib/hotelImport";

const KERALA_LOCATIONS = [
  "Munnar",
  "Alleppey",
  "Alappuzha",
  "Wayanad",
  "Thekkady",
  "Periyar",
  "Kochi",
  "Cochin",
  "Fort Kochi",
  "Kovalam",
  "Trivandrum",
  "Thiruvananthapuram",
  "Kumarakom",
  "Varkala",
  "Athirappilly",
  "Perinthalmanna",
  "Kozhikode",
  "Calicut",
  "Bekal",
  "Idukki",
  "Vagamon",
  "Marari",
  "Poovar",
];

const HOTEL_KEYWORDS = [
  "resort",
  "hotel",
  "retreat",
  "palace",
  "villa",
  "villas",
  "heritage",
  "inn",
  "lodge",
  "homestay",
  "residency",
  "sanctuary",
  "heights",
  "meadows",
  "valley",
  "mist",
  "backwater",
];

const ROOM_KEYWORDS = [
  "room",
  "suite",
  "villa",
  "cottage",
  "deluxe",
  "standard",
  "executive",
  "family",
  "pool",
  "honeymoon",
  "studio",
  "bungalow",
  "club",
  "superior",
  "garden",
  "lake",
  "valley",
  "duplex",
  "tent",
  "cabin",
  "ac ",
  "non-ac",
];

function detectLocation(text: string): string {
  for (const loc of KERALA_LOCATIONS) {
    if (new RegExp(`\\b${loc}\\b`, "i").test(text)) {
      return `${loc}, Kerala`;
    }
  }
  return "Kerala";
}

function createDefaultRoom(
  name: string,
  pricePerNight: number,
  idx: number,
  extra?: Partial<ImportedRoom>
): ImportedRoom {
  const cleanName = name.replace(/\s+/g, " ").trim() || `Room ${idx + 1}`;
  return {
    tempId: `room-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    roomType: extra?.roomType || guessRoomType(cleanName),
    pricePerNight: Number.isFinite(pricePerNight) && pricePerNight > 0 ? pricePerNight : 0,
    maxGuests: extra?.maxGuests || (cleanName.toLowerCase().includes("family") ? 4 : 2),
    bedType: extra?.bedType || (cleanName.toLowerCase().includes("twin") ? "Twin Beds" : "King Bed"),
    availableRooms: extra?.availableRooms || 2,
    description:
      extra?.description ||
      `${cleanName} with comfortable furnishings and warm Kerala hospitality.`,
    amenities:
      extra?.amenities ||
      "Air Conditioning\nFree Wi-Fi\nComplimentary Breakfast",
  };
}

function createDefaultResort(
  name: string,
  idx: number,
  rooms: ImportedRoom[],
  extra?: Partial<ImportedResort>
): ImportedResort {
  const cleanName = name.replace(/\s+/g, " ").trim() || `Resort ${idx + 1}`;
  const slug = makeSlug(cleanName);
  const location = extra?.location || detectLocation(cleanName);
  return {
    tempId: `resort-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    location,
    starRating: extra?.starRating || 4,
    phone: extra?.phone || "",
    email: extra?.email || `${slug}@layalikerala.com`,
    password: extra?.password || "hotel123",
    description:
      extra?.description ||
      `${cleanName} located in ${location}, offering curated rooms and authentic hospitality.`,
    amenities:
      extra?.amenities ||
      "Free Wi-Fi\nHalal Dining\n24/7 Room Service\nAirport Transfer",
    rooms,
  };
}

function parsePriceFromLine(line: string): { price: number; textWithoutPrice: string } | null {
  // Match currency patterns like ₹5,500, Rs. 5500, INR 5,500, 5,500/-, or trailing number >= 400
  const currencyMatch = line.match(
    /(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d{1,2})?)(?:\s*\/-|\s*per\s*night|\s*\/\s*night)?/i
  );
  if (currencyMatch) {
    const val = Number(currencyMatch[1].replace(/,/g, ""));
    if (val >= 100) {
      const textWithoutPrice = line.replace(currencyMatch[0], " ").trim();
      return { price: val, textWithoutPrice };
    }
  }

  const slashMatch = line.match(/([\d,]+)\s*\/-/);
  if (slashMatch) {
    const val = Number(slashMatch[1].replace(/,/g, ""));
    if (val >= 100) {
      return { price: val, textWithoutPrice: line.replace(slashMatch[0], " ").trim() };
    }
  }

  // Trailing standalone number >= 400 (e.g. "Deluxe Room   5500" or "Deluxe Room - 5,500")
  const trailingMatch = line.match(/(?:^|[\s\-–:|])([\d,]{3,7})(?:\s*(?:per\s*night|\/night|night))?\s*$/i);
  if (trailingMatch) {
    const val = Number(trailingMatch[1].replace(/,/g, ""));
    if (val >= 400 && val <= 500000) {
      const idx = line.lastIndexOf(trailingMatch[1]);
      const textWithoutPrice = line.slice(0, idx).replace(/[\-–:|]+$/, "").trim();
      if (textWithoutPrice.length >= 3) {
        return { price: val, textWithoutPrice };
      }
    }
  }

  return null;
}

function parseExcelWorkbook(buffer: Buffer, fallbackName: string): ImportedResort[] {
  const workbook = XLSX.read(buffer, { type: "buffer" });
  const resortMap = new Map<string, ImportedResort>();

  workbook.SheetNames.forEach((sheetName, sheetIdx) => {
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<Record<string, any>>(sheet, { defval: "" });
    if (!rows.length) return;

    rows.forEach((row, rowIdx) => {
      const entries = Object.entries(row);
      const findVal = (keys: string[]) => {
        for (const [k, v] of entries) {
          const lk = k.toLowerCase().trim();
          if (keys.some((kw) => lk.includes(kw))) {
            return String(v ?? "").trim();
          }
        }
        return "";
      };

      const resortName =
        findVal(["resort", "hotel", "property"]) ||
        (workbook.SheetNames.length > 1 && !/^sheet\d+$/i.test(sheetName)
          ? sheetName
          : fallbackName);

      const roomName = findVal(["room name", "room", "category", "suite", "accommodation"]);
      const priceRaw = findVal(["rate", "price", "tariff", "amount", "cost"]);
      const locationVal = findVal(["location", "place", "city", "destination", "district"]);
      const guestsRaw = findVal(["guest", "pax", "occupancy", "person"]);
      const bedVal = findVal(["bed"]);
      const unitsRaw = findVal(["unit", "available", "count", "qty", "inventory"]);
      const phoneVal = findVal(["phone", "mobile", "contact"]);
      const starRaw = findVal(["star", "rating"]);
      const descVal = findVal(["description", "detail", "note"]);

      if (!roomName && !priceRaw) return;

      const price = Number(priceRaw.replace(/[^0-9.]/g, "")) || 0;
      const maxGuests = Number(guestsRaw.replace(/[^0-9]/g, "")) || undefined;
      const availableRooms = Number(unitsRaw.replace(/[^0-9]/g, "")) || undefined;
      const starRating = Number(starRaw.replace(/[^0-9]/g, "")) || undefined;

      const key = resortName.toLowerCase().trim();
      if (!resortMap.has(key)) {
        resortMap.set(
          key,
          createDefaultResort(resortName, sheetIdx + rowIdx, [], {
            location: locationVal || detectLocation(resortName),
            phone: phoneVal || "",
            starRating: starRating && starRating >= 1 && starRating <= 5 ? starRating : 4,
          })
        );
      }

      const resort = resortMap.get(key)!;
      if (roomName) {
        resort.rooms.push(
          createDefaultRoom(roomName, price, resort.rooms.length, {
            maxGuests,
            bedType: bedVal || undefined,
            availableRooms,
            description: descVal || undefined,
          })
        );
      }
    });
  });

  return Array.from(resortMap.values()).filter((r) => r.rooms.length > 0 || r.name);
}

function parseTextToResorts(text: string, fallbackName: string): ImportedResort[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => l.length > 1 && !/^--\s*\d+\s+of\s+\d+\s*--$/i.test(l));

  // Check if document has any hospitality/resort/room context at all
  const fullLower = text.toLowerCase();
  const hasHotelContext =
    HOTEL_KEYWORDS.some((kw) => fullLower.includes(kw)) ||
    /\b(?:resort|hotel|property)\s*[:\-–]/i.test(text);
  const hasRoomContext = ROOM_KEYWORDS.some((rk) => fullLower.includes(rk));

  if (!hasHotelContext && !hasRoomContext) {
    return [];
  }

  const resorts: ImportedResort[] = [];
  let currentResort: ImportedResort | null = null;
  let matchedExplicitResort = false;
  let matchedRoomCount = 0;

  const ensureResort = (name: string): ImportedResort => {
    const existing = resorts.find(
      (r) => r.name.toLowerCase() === name.toLowerCase()
    );
    if (existing) {
      return existing;
    }
    const created = createDefaultResort(name, resorts.length, []);
    resorts.push(created);
    return created;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Skip common table header lines
    if (
      /^(room\s*(name|type|category)|sl\.?\s*no|s\.?\s*no|particulars|tariff\s*sheet)/i.test(
        line
      ) &&
      !parsePriceFromLine(line)
    ) {
      continue;
    }

    // Check explicit "Resort:" or "Hotel:" prefix
    const explicitHotelMatch = line.match(/^(?:resort|hotel|property)\s*[:\-–]\s*(.+)$/i);
    if (explicitHotelMatch) {
      matchedExplicitResort = true;
      currentResort = ensureResort(explicitHotelMatch[1].trim());
      continue;
    }

    // Check if line contains a phone number for the current resort
    const phoneMatch = line.match(/(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}/);
    if (phoneMatch && currentResort && !currentResort.phone) {
      currentResort.phone = phoneMatch[0];
    }

    // Check if line has a price -> likely a room row
    const priceInfo = parsePriceFromLine(line);
    if (priceInfo) {
      if (!currentResort) {
        currentResort = ensureResort(fallbackName);
      }

      let roomName = priceInfo.textWithoutPrice
        .replace(/^\d+[\.\)]\s*/, "")
        .replace(/^[-•*]\s*/, "")
        .trim();

      // Extract optional guest count like "(2 Pax)" or "4 Guests"
      let maxGuests: number | undefined;
      const paxMatch = roomName.match(/(\d+)\s*(?:pax|guests?|adults?|persons?)/i);
      if (paxMatch) {
        maxGuests = Number(paxMatch[1]);
        roomName = roomName.replace(paxMatch[0], "").replace(/[()]/g, "").trim();
      }

      if (roomName.length >= 2) {
        matchedRoomCount += 1;
        currentResort.rooms.push(
          createDefaultRoom(roomName, priceInfo.price, currentResort.rooms.length, {
            maxGuests,
          })
        );
      }
      continue;
    }

    // No price on this line: check if it looks like a Resort / Hotel heading
    const lower = line.toLowerCase();
    const looksLikeHotelHeading =
      HOTEL_KEYWORDS.some((kw) => lower.includes(kw)) &&
      !ROOM_KEYWORDS.some((rk) => lower.startsWith(rk)) &&
      line.length <= 90;

    // Also detect numbered headings like "1. Tea Mist Valley" or "2) Backwater Haven"
    const numberedHeading = /^\d+[\.\)]\s+[A-Za-z]/.test(line) && line.length <= 80;

    if (looksLikeHotelHeading || numberedHeading) {
      const cleanHeading = line
        .replace(/^\d+[\.\)]\s*/, "")
        .replace(/[:\-–]+$/, "")
        .trim();
      if (cleanHeading.length >= 3) {
        if (looksLikeHotelHeading) matchedExplicitResort = true;
        currentResort = ensureResort(cleanHeading);
        continue;
      }
    }

    // Check if it's a room name without a price (e.g., bullet or room keyword)
    const hasRoomKeyword = ROOM_KEYWORDS.some((rk) => lower.includes(rk));
    if (hasRoomKeyword && line.length <= 65) {
      if (!currentResort) {
        currentResort = ensureResort(fallbackName);
      }
      const cleanRoom = line
        .replace(/^\d+[\.\)]\s*/, "")
        .replace(/^[-•*]\s*/, "")
        .trim();
      if (cleanRoom.length >= 3) {
        matchedRoomCount += 1;
        currentResort.rooms.push(
          createDefaultRoom(cleanRoom, 0, currentResort.rooms.length)
        );
      }
    }
  }

  // Must have matched at least one resort name or room entry
  if (!matchedExplicitResort && matchedRoomCount === 0) {
    return [];
  }

  // Filter out empty resorts unless an explicit resort heading was matched
  const withRooms = resorts.filter((r) => r.rooms.length > 0);
  if (withRooms.length > 0) return withRooms;
  if (matchedExplicitResort && resorts.length > 0) {
    return resorts.map((r) => ({
      ...r,
      rooms: [createDefaultRoom("Deluxe Room", 0, 0)],
    }));
  }

  return [];
}

type AiAnalysisResult =
  | { status: "valid"; resorts: ImportedResort[] }
  | { status: "rejected"; reason: string }
  | { status: "unavailable" };

async function analyzeWithAi(rawText: string): Promise<AiAnalysisResult> {
  const geminiKey = process.env.GEMINI_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;

  if (!geminiKey && !openaiKey) return { status: "unavailable" };

  const prompt = `You are a strict document validator and data extractor for a travel & hospitality platform (Layali Kerala).
First, inspect the document text and decide whether it is genuinely a hotel, resort, homestay, or restaurant rate card, tariff sheet, property details, or room/dining package document.
If the document is NOT related to hotels, resorts, homestays, or restaurants (for example: software documentation, resumes, general invoices, contracts without property/room/restaurant rates, articles, or unrelated spreadsheets), you MUST reject it by setting "isValidDocument": false and explaining why in "rejectionReason".

Return ONLY valid JSON matching this exact structure:
{
  "isValidDocument": true,
  "rejectionReason": "",
  "resorts": [
    {
      "name": "Hotel / Resort / Restaurant Name",
      "location": "City/Area, Kerala",
      "starRating": 4,
      "phone": "",
      "description": "Short summary",
      "rooms": [
        {
          "name": "Room or Package Name",
          "roomType": "Deluxe | Standard | Executive Suite | Family Suite | Pool Villa",
          "pricePerNight": 5500,
          "maxGuests": 2,
          "bedType": "King Bed",
          "availableRooms": 2,
          "description": "Short room/rate description"
        }
      ]
    }
  ]
}
Rules:
- If "isValidDocument" is false, set "resorts" to [] and provide a clear, concise "rejectionReason" (e.g., "This appears to be technical documentation, not a hotel, resort, or restaurant rate document.").
- If "isValidDocument" is true and a rate is not listed, set pricePerNight to 0.
Document text:
${rawText.slice(0, 18000)}`;

  try {
    let jsonText = "";

    if (geminiKey) {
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
    } else if (openaiKey) {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          response_format: { type: "json_object" },
          messages: [{ role: "user", content: prompt }],
        }),
      });
      if (res.ok) {
        const data = await res.json();
        jsonText = data?.choices?.[0]?.message?.content || "";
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
            : "Invalid document: This file does not contain hotel, resort, or restaurant rate details.",
      };
    }

    if (!Array.isArray(parsed?.resorts) || parsed.resorts.length === 0) {
      return {
        status: "rejected",
        reason:
          "Unmatched document: No hotel, resort, or restaurant details could be found in this file.",
      };
    }

    const resorts = parsed.resorts.map((r: any, idx: number) =>
      createDefaultResort(
        r.name || `Resort ${idx + 1}`,
        idx,
        Array.isArray(r.rooms) && r.rooms.length > 0
          ? r.rooms.map((rm: any, rIdx: number) =>
              createDefaultRoom(
                rm.name || `Room ${rIdx + 1}`,
                Number(rm.pricePerNight) || 0,
                rIdx,
                {
                  roomType: rm.roomType,
                  maxGuests: Number(rm.maxGuests) || 2,
                  bedType: rm.bedType || "King Bed",
                  availableRooms: Number(rm.availableRooms) || 2,
                  description: rm.description,
                }
              )
            )
          : [createDefaultRoom("Deluxe Room", 0, 0)],
        {
          location: r.location,
          starRating: Number(r.starRating) || 4,
          phone: r.phone || "",
          description: r.description,
        }
      )
    );

    return { status: "valid", resorts };
  } catch (err) {
    console.warn(
      "AI analysis unavailable, falling back to local parser:",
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
        { error: "Please upload a PDF, Excel (.xlsx/.xls), or CSV file." },
        { status: 400 }
      );
    }

    const fileName = file.name || "resorts";
    const fallbackName = fileName
      .replace(/\.[^.]+$/, "")
      .replace(/[-_]+/g, " ")
      .trim() || "Partner Resort";
    const lowerName = fileName.toLowerCase();
    const buffer = Buffer.from(await file.arrayBuffer());

    let resorts: ImportedResort[] = [];
    let engine = "local";

    if (
      lowerName.endsWith(".xlsx") ||
      lowerName.endsWith(".xls") ||
      lowerName.endsWith(".csv")
    ) {
      const wb = XLSX.read(buffer, { type: "buffer" });
      const csvText = wb.SheetNames.map((s) =>
        XLSX.utils.sheet_to_csv(wb.Sheets[s])
      )
        .join("\n")
        .trim();

      if (csvText.length < 15) {
        return NextResponse.json(
          { error: "Unmatched document: The uploaded spreadsheet is empty or too short." },
          { status: 422 }
        );
      }

      const aiResult = await analyzeWithAi(csvText);
      if (aiResult.status === "rejected") {
        return NextResponse.json({ error: aiResult.reason }, { status: 422 });
      }
      if (aiResult.status === "valid") {
        resorts = aiResult.resorts;
        engine = "ai";
      } else {
        resorts = parseExcelWorkbook(buffer, fallbackName);
        if (resorts.length === 0) {
          resorts = parseTextToResorts(csvText, fallbackName);
        }
      }
    } else if (lowerName.endsWith(".pdf")) {
      // pdf-parse v2 exports PDFParse class
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { PDFParse } = require("pdf-parse");
      const parser = new PDFParse({ data: buffer });
      let rawText = "";
      try {
        const textResult = await parser.getText();
        rawText = textResult?.text || "";
      } finally {
        await parser.destroy().catch(() => {});
      }

      const cleanedText = rawText.replace(/--\s*\d+\s+of\s+\d+\s*--/gi, "").trim();
      if (cleanedText.length < 15) {
        return NextResponse.json(
          {
            error:
              "Unmatched document: No readable text found in this PDF (image-only/scanned PDFs are not supported). Please upload a text-based resort/room tariff PDF or Excel/CSV file.",
          },
          { status: 422 }
        );
      }

      const aiResult = await analyzeWithAi(cleanedText);
      if (aiResult.status === "rejected") {
        return NextResponse.json({ error: aiResult.reason }, { status: 422 });
      }
      if (aiResult.status === "valid") {
        resorts = aiResult.resorts;
        engine = "ai";
      } else {
        resorts = parseTextToResorts(cleanedText, fallbackName);
      }
    } else if (lowerName.endsWith(".txt")) {
      const rawText = buffer.toString("utf-8").trim();
      if (rawText.length < 15) {
        return NextResponse.json(
          {
            error:
              "Unmatched document: The uploaded text file is empty or too short.",
          },
          { status: 422 }
        );
      }
      const aiResult = await analyzeWithAi(rawText);
      if (aiResult.status === "rejected") {
        return NextResponse.json({ error: aiResult.reason }, { status: 422 });
      }
      if (aiResult.status === "valid") {
        resorts = aiResult.resorts;
        engine = "ai";
      } else {
        resorts = parseTextToResorts(rawText, fallbackName);
      }
    } else {
      return NextResponse.json(
        { error: "Unsupported format. Please upload PDF, XLSX, XLS, CSV, or TXT." },
        { status: 400 }
      );
    }

    if (!resorts || resorts.length === 0) {
      return NextResponse.json(
        {
          error:
            "Unmatched document: Could not find resort/hotel names or room details in this file. Please upload a valid resort/hotel tariff PDF or Excel sheet.",
        },
        { status: 422 }
      );
    }

    return NextResponse.json({
      success: true,
      engine,
      fileName,
      resorts,
    });
  } catch (error: any) {
    console.error("Analyze document error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to analyze document" },
      { status: 500 }
    );
  }
}
