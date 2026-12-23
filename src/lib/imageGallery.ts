export function parseImagesList(
  images?: string | string[] | null,
  fallback?: string | null
): string[] {
  let list: string[] = [];
  if (Array.isArray(images)) {
    list = images.map((u) => String(u).trim()).filter(Boolean);
  } else if (typeof images === "string" && images.trim()) {
    try {
      const parsed = JSON.parse(images);
      if (Array.isArray(parsed)) {
        list = parsed.map((u) => String(u).trim()).filter(Boolean);
      }
    } catch {
      list = images
        .split("\n")
        .map((u) => u.trim())
        .filter(Boolean);
    }
  }

  if (fallback && fallback.trim() && !list.includes(fallback.trim())) {
    list = [fallback.trim(), ...list];
  }
  return list;
}
