export interface ImportedRoom {
  tempId: string;
  name: string;
  roomType: string;
  pricePerNight: number;
  maxGuests: number;
  bedType: string;
  availableRooms: number;
  description: string;
  amenities: string;
}

export interface ImportedResort {
  tempId: string;
  name: string;
  location: string;
  starRating: number;
  phone: string;
  email: string;
  password: string;
  description: string;
  amenities: string;
  rooms: ImportedRoom[];
  saved?: boolean;
}

export const IMPORT_STORAGE_KEY = "layali_imported_resorts";

export function makeSlug(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "resort"
  );
}

export function guessRoomType(name: string): string {
  const lower = name.toLowerCase();
  if (lower.includes("pool") || lower.includes("villa")) return "Pool Villa";
  if (lower.includes("family")) return "Family Suite";
  if (lower.includes("executive") || lower.includes("presidential") || lower.includes("suite")) {
    return "Executive Suite";
  }
  if (lower.includes("deluxe") || lower.includes("premium") || lower.includes("luxury")) {
    return "Deluxe";
  }
  return "Standard";
}

export function createBlankResort(index = 0): ImportedResort {
  const uid = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  return {
    tempId: `manual_resort_${uid}`,
    name: "",
    location: "Munnar, Idukki",
    starRating: 4,
    phone: "",
    email: "",
    password: "",
    description: "",
    amenities: "Free Wi-Fi\nHalal Dining\n24/7 Room Service\nAirport Transfer",
    rooms: [
      {
        tempId: `manual_room_${uid}_${index}`,
        name: "Deluxe Room",
        roomType: "Deluxe",
        pricePerNight: 0,
        maxGuests: 2,
        bedType: "King Bed",
        availableRooms: 1,
        description: "",
        amenities: "Air Conditioning\nFree Wi-Fi\nComplimentary Breakfast",
      },
    ],
  };
}
