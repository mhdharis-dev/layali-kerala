import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const geminiKey = process.env.GEMINI_API_KEY;
    if (!geminiKey) {
      return NextResponse.json(
        { error: "Translation service is not configured." },
        { status: 503 }
      );
    }

    const body = await request.json();
    const texts: string[] = Array.isArray(body?.texts)
      ? body.texts
          .map((t: unknown) => (typeof t === "string" ? t.trim() : ""))
          .filter(Boolean)
          .slice(0, 100)
      : [];

    if (texts.length === 0) {
      return NextResponse.json({ translations: [] });
    }

    const prompt = `Translate each string in the JSON array into natural, fluent Modern Standard Arabic suitable for a Kerala luxury travel & tourism website (Layali Kerala).
Keep brand names like "Layali Kerala" as "ليالي كيرالا" or natural Arabic, keep numbers, currencies (₹), phone numbers, and emails intact.
Return ONLY a valid JSON object with a "translations" array of the exact same length and order as the input array.

Input strings:
${JSON.stringify(texts)}`;

    const models = ["gemini-3.5-flash-lite", "gemini-3.8-flash"];
    let jsonText = "";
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

    if (!jsonText) {
      return NextResponse.json(
        { error: "Translation service temporarily unavailable." },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(jsonText);
    const translations = Array.isArray(parsed?.translations)
      ? parsed.translations.map((item: unknown, idx: number) =>
          typeof item === "string" && item.trim() ? item : texts[idx]
        )
      : texts;

    return NextResponse.json({ translations });
  } catch (err) {
    console.error(
      "Translate error:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Failed to translate content" },
      { status: 500 }
    );
  }
}
