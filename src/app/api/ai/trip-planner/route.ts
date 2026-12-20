import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const geminiKey = process.env.GEMINI_API_KEY;
    if (!geminiKey) {
      return NextResponse.json(
        { error: "AI Trip Planner is not configured." },
        { status: 503 }
      );
    }

    const body = await request.json();
    const days = Math.min(14, Math.max(1, Number(body.days) || 4));
    const travellers = Math.min(25, Math.max(1, Number(body.travellers) || 2));
    const budget = String(body.budget || "Premium 4-Star").trim();
    const interest = String(body.interest || "Family & Nature").trim();

    const prompt = `Create a concise, practical Kerala tour itinerary for a visitor on Layali Kerala.
Days: ${days}
Travellers: ${travellers}
Comfort / Budget Tier: ${budget}
Trip Style / Interest: ${interest}

Return ONLY valid JSON matching this structure:
{
  "title": "Short catching trip title (e.g. 4-Day Munnar & Alleppey Escape)",
  "summary": "2 sentences summarizing the route and experience.",
  "estimatedPricePerPerson": "₹24,000 - ₹32,000",
  "itinerary": [
    {
      "day": 1,
      "place": "Kochi to Munnar",
      "plan": "1-2 sentences of key highlights."
    }
  ]
}
Make sure "itinerary" has exactly ${days} items (day 1 to day ${days}).`;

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
        { error: "AI service is busy. Please try again in a moment." },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(jsonText);
    return NextResponse.json({ success: true, plan: parsed });
  } catch (err) {
    console.error(
      "AI Trip Planner error:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Failed to generate trip plan." },
      { status: 500 }
    );
  }
}
