export interface ImportedDestination {
  tempId: string;
  name: string;
  location: string;
  description: string;
  touristAttractions: string;
  bestTimeToVisit: string;
  coverImage: string;
  featured: boolean;
  saved?: boolean;
}

export const DESTINATION_IMPORT_STORAGE_KEY = "layali_imported_destinations";

export const KERALA_LOCATION_PRESETS = [
  "Munnar, Idukki",
  "Alleppey (Alappuzha)",
  "Wayanad",
  "Kochi (Fort Kochi)",
  "Thekkady, Idukki",
  "Kumarakom, Kottayam",
  "Kovalam, Trivandrum",
  "Varkala, Trivandrum",
  "Athirappilly, Thrissur",
  "Vagamon, Idukki",
  "Bekal, Kasaragod",
  "Poovar, Trivandrum",
];

export function makeDestinationSlug(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "destination"
  );
}

export function createBlankDestination(index = 0): ImportedDestination {
  const uid = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}_${index}`;
  return {
    tempId: `manual_dest_${uid}`,
    name: "",
    location: "Munnar, Idukki",
    description: "",
    touristAttractions: "",
    bestTimeToVisit: "September to March",
    coverImage: "/assets/img/3.jpg",
    featured: true,
  };
}
