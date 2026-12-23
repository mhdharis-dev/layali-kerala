import { NextResponse } from "next/server";
import { getSessionAdmin, getSessionHotel } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const [admin, hotel] = await Promise.all([
      getSessionAdmin(),
      getSessionHotel(),
    ]);
    if (!admin && !hotel) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const geminiKey = process.env.GEMINI_API_KEY;
    if (!geminiKey) {
      return NextResponse.json(
        { error: "AI generation is not configured on the server." },
        { status: 503 }
      );
    }

    const body = await request.json();
    const { type } = body;

    let prompt = "";
    if (type === "package") {
      const title = String(body.title || "").trim();
      const destination = String(body.destinationName || "Kerala").trim();
      const category = String(body.category || "Popular").trim();
      const days = Number(body.durationDays) || 4;
      const nights = Number(body.durationNights) || 3;

      if (!title) {
        return NextResponse.json(
          { error: "Please enter a package title first." },
          { status: 400 }
        );
      }

      prompt = `Write engaging, luxury Kerala tourism copy for Layali Kerala.
Package Title: ${title}
Destination: ${destination}
Category: ${category}
Duration: ${days} Days / ${nights} Nights

Return ONLY valid JSON:
{
  "overview": "2-3 compelling sentences describing the experience.",
  "inclusions": "5-6 newline-separated inclusions",
  "exclusions": "3-4 newline-separated exclusions",
  "accommodation": "1 concise sentence describing the stay style"
}`;
    } else if (type === "hotel") {
      const name = String(body.name || "").trim();
      const location = String(body.location || "Kerala").trim();
      const starRating = Number(body.starRating) || 4;

      if (!name) {
        return NextResponse.json(
          { error: "Please enter the hotel/resort name first." },
          { status: 400 }
        );
      }

      prompt = `Write polished, Booking.com-style hospitality copy for a partner resort/hotel on Layali Kerala.
Property Name: ${name}
Location: ${location}
Star Rating: ${starRating} Star

Style guide (like Booking.com):
- Warm, clear, trustworthy tone highlighting the setting, guest comfort, family/couple appeal, dining, and nearby Kerala attractions.
- 3-4 well-crafted sentences in "description".
- 6-8 popular Booking.com-style property amenities in "amenities" (newline-separated, e.g. Free Wi-Fi, Halal Dining, Swimming Pool, 24-Hour Front Desk, Family Rooms, Airport Shuttle, Free Parking, Garden / View).

Return ONLY valid JSON:
{
  "description": "Booking.com-style property overview...",
  "amenities": "6-8 newline-separated property amenities"
}`;
    } else if (type === "room") {
      const name = String(body.name || "").trim();
      const roomType = String(body.roomType || "Deluxe").trim();
      const bedType = String(body.bedType || "King Bed").trim();
      const maxGuests = Number(body.maxGuests) || 2;
      const hotelName = String(body.hotelName || "the resort").trim();

      if (!name) {
        return NextResponse.json(
          { error: "Please enter the room name first." },
          { status: 400 }
        );
      }

      prompt = `Write crisp, Booking.com-style room listing copy for a hotel room.
Room Name: ${name}
Room Category: ${roomType}
Bed Type: ${bedType}
Max Guests: ${maxGuests}
Property: ${hotelName}

Return ONLY valid JSON:
{
  "description": "2-3 inviting sentences describing the room space, view, comfort, and suitability for guests (Booking.com style).",
  "amenities": "5-6 newline-separated room amenities (e.g., Air Conditioning, Private Balcony, Free Wi-Fi, Flat-Screen TV, Tea/Coffee Maker, Complimentary Breakfast)"
}`;
    } else if (type === "destination") {
      const name = String(body.name || "").trim();
      const location = String(body.location || "").trim();
      const target = name || location;

      if (!target) {
        return NextResponse.json(
          { error: "Please enter a destination name or location first." },
          { status: 400 }
        );
      }

      prompt = `Write rich, inviting Kerala tourism copy for Layali Kerala about this destination.
Destination Name: ${name || location}
Region / Location: ${location || "Kerala, India"}

Return ONLY valid JSON:
{
  "name": "${(name || location).replace(/"/g, '\\"')}",
  "location": "${(location || "Kerala").replace(/"/g, '\\"')}",
  "description": "3-4 vivid, engaging sentences describing why travelers love this place, its scenery, culture, and vibe.",
  "touristAttractions": "6-8 newline-separated famous attractions, viewpoints, activities, or experiences in this destination",
  "bestTimeToVisit": "Best months/season to visit (e.g., September to March)"
}`;
    } else {
      return NextResponse.json(
        { error: "Unsupported generation type." },
        { status: 400 }
      );
    }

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
        { error: "AI service is temporarily busy. Please try again." },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(jsonText);
    return NextResponse.json({ success: true, data: parsed });
  } catch (err) {
    console.error(
      "AI generate error:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Failed to generate content with AI" },
      { status: 500 }
    );
  }
}
