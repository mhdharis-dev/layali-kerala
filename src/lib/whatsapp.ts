const DEFAULT_WHATSAPP_NUMBER = "919605695729";

/**
 * Formats a raw phone/WhatsApp number into digits suitable for wa.me links.
 * Falls back to the default agency number when empty or invalid.
 */
export function normalizeWhatsAppNumber(rawNumber?: string | null): string {
  if (!rawNumber || !rawNumber.trim()) {
    return DEFAULT_WHATSAPP_NUMBER;
  }

  let digits = rawNumber.replace(/[^0-9]/g, "").replace(/^0+/, "");
  if (!digits) {
    return DEFAULT_WHATSAPP_NUMBER;
  }

  // Assume 10-digit local numbers are Indian (+91)
  if (digits.length === 10) {
    digits = `91${digits}`;
  }

  return digits;
}

export function getWhatsAppUrl(
  rawNumber?: string | null,
  message?: string
): string {
  const digits = normalizeWhatsAppNumber(rawNumber);
  const base = `https://wa.me/${digits}`;
  if (message) {
    return `${base}?text=${encodeURIComponent(message)}`;
  }
  return base;
}
