export interface ImportedItinerary {
  tempId: string;
  dayNumber: number;
  title: string;
  description: string;
  meals: string;
}

export interface ImportedPackage {
  tempId: string;
  title: string;
  destinationName: string;
  category: string;
  durationDays: number;
  durationNights: number;
  price: number;
  coverImage: string;
  overview: string;
  inclusions: string;
  exclusions: string;
  accommodation: string;
  featured: boolean;
  active: boolean;
  itineraries: ImportedItinerary[];
  saved?: boolean;
}

export const PACKAGE_IMPORT_STORAGE_KEY = "layali_imported_packages";

export function makePackageSlug(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "package"
  );
}

export function createBlankPackage(index = 0): ImportedPackage {
  const uid = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}_${index}`;
  return {
    tempId: `manual_pkg_${uid}`,
    title: "",
    destinationName: "Munnar & Alleppey",
    category: "Popular",
    durationDays: 4,
    durationNights: 3,
    price: 25000,
    coverImage: "/assets/img/1.jpg",
    overview: "",
    inclusions:
      "Private AC Vehicle with Chauffeur\nHotel / Resort accommodation\nDaily Breakfast\nSightseeing as per itinerary",
    exclusions:
      "Airfare / Train tickets\nEntry tickets to monuments\nPersonal laundry and tips",
    accommodation: "Premium 4-Star Resort stay",
    featured: false,
    active: true,
    itineraries: [
      {
        tempId: `manual_day_${uid}_1`,
        dayNumber: 1,
        title: "Arrival & Transfer to Resort",
        description: "Pick up from Kochi Airport/Railway Station and transfer to resort.",
        meals: "Dinner",
      },
    ],
  };
}
