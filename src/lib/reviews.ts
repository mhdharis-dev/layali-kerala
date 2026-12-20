export interface CustomerReview {
  id: string;
  name: string;
  location: string;
  rating: number;
  quoteEn: string;
  quoteAr?: string;
}

export const DEFAULT_REVIEWS: CustomerReview[] = [
  {
    id: "rev_1",
    name: "وليد البلوشي (Waleed Al-Balushi)",
    location: "Muscat, Oman",
    rating: 5,
    quoteAr:
      "تجربة رائعة جداً مع ليالي كيرلا. السائق كان يتحدث العربية بطلاقة والسيارة فاخرة ونظيفة. اهتمام استثنائي بالعائلة من المطار وحتى المغادرة. شكراً لكم.",
    quoteEn:
      "Truly wonderful experience with Layali Kerala. The chauffeur was fluent in Arabic, the car was luxury and spotless. Exceptional family care from airport pickup to departure.",
  },
  {
    id: "rev_2",
    name: "سعيد الوداعي (Saeed Al-Wadaie)",
    location: "Riyadh, Saudi Arabia",
    rating: 5,
    quoteAr:
      "حجزنا منتجع مونار والهاوس بوت في ألبي. الخدمة كانت تفوق التوقعات والأسعار ممتازة جداً بدون أي تعقيد. أفضل مكتب سياحي في كيرلا بلا منازع.",
    quoteEn:
      "We booked Munnar resort and houseboat in Alleppey. Service exceeded expectations and prices were very competitive. Hands down the best agency in Kerala.",
  },
  {
    id: "rev_3",
    name: "محمد السيد (Mohammed Al-Sayed)",
    location: "Dubai, UAE",
    rating: 5,
    quoteAr:
      "استفدنا من خدمات السياحة العلاجية والمنتجعات الصحية بإشراف فريق ليالي كيرلا في برينتلمانّا. ترتيب المواعيد والمستشفيات كان احترافياً للغاية.",
    quoteEn:
      "We utilized medical tourism and Ayurvedic wellness under the supervision of Layali Kerala team in Perinthalmanna. Hospital appointments and transfers were flawless.",
  },
];

export function parseReviewsJson(raw?: string | null): CustomerReview[] {
  if (!raw) return DEFAULT_REVIEWS;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // Fallback to defaults
  }
  return DEFAULT_REVIEWS;
}
