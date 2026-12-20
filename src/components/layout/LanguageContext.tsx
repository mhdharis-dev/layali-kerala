"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { usePathname } from "next/navigation";

export type Lang = "en" | "ar";

const DICT = {
  en: {
    tagline: "Kerala's Trusted Arab-Focused Travel Partner",
    home: "Home",
    about: "About Us",
    packages: "Tour Packages",
    hotels: "Hotels & Resorts",
    destinations: "Kerala Destinations",
    contact: "Contact Us",
    bookTour: "Book A Tour",
    hotelPortal: "Hotel Portal",
    staffPortal: "Staff Portal",
    toggleLabel: "العربية",
  },
  ar: {
    tagline: "شريك السفر الموثوق في كيرالا للسياح العرب",
    home: "الرئيسية",
    about: "من نحن",
    packages: "باقات السياحة",
    hotels: "الفنادق والمنتجعات",
    destinations: "وجهات كيرالا",
    contact: "اتصل بنا",
    bookTour: "احجز رحلة",
    hotelPortal: "بوابة الفنادق",
    staffPortal: "بوابة الموظفين",
    toggleLabel: "EN",
  },
} as const;

interface LanguageContextValue {
  lang: Lang;
  translating: boolean;
  toggleLang: () => void;
  t: (typeof DICT)[Lang];
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: "en",
  translating: false,
  toggleLang: () => {},
  t: DICT.en,
});

const AR_CACHE_KEY = "layali_ar_cache_v1";

function shouldTranslateText(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length < 2) return false;
  if (!/[A-Za-z]/.test(trimmed)) return false;
  if (/^[\w.+-]+@[\w-]+\.[\w.-]+$/.test(trimmed)) return false;
  if (/^https?:\/\//i.test(trimmed)) return false;
  return true;
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>("en");
  const [translating, setTranslating] = useState(false);
  const pathname = usePathname();

  const originalsRef = useRef<WeakMap<Text, string>>(new WeakMap());
  const cacheRef = useRef<Map<string, string>>(new Map());
  const isApplyingRef = useRef(false);

  useEffect(() => {
    try {
      const savedCache = sessionStorage.getItem(AR_CACHE_KEY);
      if (savedCache) {
        const entries = JSON.parse(savedCache);
        if (entries && typeof entries === "object") {
          Object.entries(entries).forEach(([k, v]) => {
            if (typeof v === "string") cacheRef.current.set(k, v);
          });
        }
      }
      const savedLang = localStorage.getItem("layali_lang");
      if (savedLang === "ar" || savedLang === "en") {
        setLang(savedLang);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const isPortal =
    pathname?.startsWith("/admin") ||
    pathname === "/hotel" ||
    pathname?.startsWith("/hotel/");

  const persistCache = () => {
    try {
      const obj: Record<string, string> = {};
      cacheRef.current.forEach((v, k) => {
        obj[k] = v;
      });
      sessionStorage.setItem(AR_CACHE_KEY, JSON.stringify(obj));
    } catch {
      // Ignore quota errors
    }
  };

  const restoreEnglish = useCallback(() => {
    isApplyingRef.current = true;
    try {
      const walker = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT
      );
      let node: Node | null = walker.nextNode();
      while (node) {
        const textNode = node as Text;
        const orig = originalsRef.current.get(textNode);
        if (orig !== undefined && textNode.nodeValue !== orig) {
          textNode.nodeValue = orig;
        }
        node = walker.nextNode();
      }
    } finally {
      isApplyingRef.current = false;
    }
  }, []);

  const translatePageToArabic = useCallback(async () => {
    if (typeof document === "undefined") return;

    const nodesToUpdate: { node: Text; orig: string; trimmed: string }[] = [];
    const missingSet = new Set<string>();

    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode(node) {
          const parent = node.parentElement;
          if (!parent) return NodeFilter.FILTER_REJECT;
          const tag = parent.tagName;
          if (
            tag === "SCRIPT" ||
            tag === "STYLE" ||
            tag === "NOSCRIPT" ||
            tag === "CODE" ||
            tag === "PRE" ||
            parent.closest("[data-no-translate]")
          ) {
            return NodeFilter.FILTER_REJECT;
          }
          return NodeFilter.FILTER_ACCEPT;
        },
      }
    );

    let current = walker.nextNode();
    while (current) {
      const textNode = current as Text;
      const val = textNode.nodeValue || "";
      if (!originalsRef.current.has(textNode) && shouldTranslateText(val)) {
        originalsRef.current.set(textNode, val);
      }
      const orig = originalsRef.current.get(textNode);
      if (orig && shouldTranslateText(orig)) {
        const trimmed = orig.trim();
        nodesToUpdate.push({ node: textNode, orig, trimmed });
        if (!cacheRef.current.has(trimmed)) {
          missingSet.add(trimmed);
        }
      }
      current = walker.nextNode();
    }

    const missing = Array.from(missingSet);
    if (missing.length > 0) {
      setTranslating(true);
      try {
        for (let i = 0; i < missing.length; i += 60) {
          const batch = missing.slice(i, i + 60);
          const res = await fetch("/api/translate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ texts: batch }),
          });
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data.translations)) {
              batch.forEach((src, idx) => {
                const tr = data.translations[idx];
                if (typeof tr === "string" && tr.trim()) {
                  cacheRef.current.set(src, tr.trim());
                }
              });
            }
          }
        }
        persistCache();
      } catch {
        // Keep original text on network error
      } finally {
        setTranslating(false);
      }
    }

    isApplyingRef.current = true;
    try {
      for (const item of nodesToUpdate) {
        const translated = cacheRef.current.get(item.trimmed);
        if (translated) {
          const leading = item.orig.match(/^\s*/)?.[0] || "";
          const trailing = item.orig.match(/\s*$/)?.[0] || "";
          const nextVal = `${leading}${translated}${trailing}`;
          if (item.node.nodeValue !== nextVal) {
            item.node.nodeValue = nextVal;
          }
        }
      }
    } finally {
      isApplyingRef.current = false;
    }
  }, []);

  useEffect(() => {
    const effectiveLang = isPortal ? "en" : lang;
    document.documentElement.lang = effectiveLang;
    // Keep layout LTR without flipping to the right
    document.documentElement.dir = "ltr";

    if (effectiveLang === "ar") {
      const timer = setTimeout(() => {
        translatePageToArabic();
      }, 80);

      let debounceTimer: ReturnType<typeof setTimeout> | null = null;
      const observer = new MutationObserver(() => {
        if (isApplyingRef.current) return;
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          translatePageToArabic();
        }, 200);
      });

      observer.observe(document.body, {
        childList: true,
        subtree: true,
      });

      return () => {
        clearTimeout(timer);
        if (debounceTimer) clearTimeout(debounceTimer);
        observer.disconnect();
      };
    } else {
      restoreEnglish();
    }
  }, [lang, isPortal, pathname, translatePageToArabic, restoreEnglish]);

  const toggleLang = () => {
    setLang((prev) => {
      const next: Lang = prev === "en" ? "ar" : "en";
      try {
        localStorage.setItem("layali_lang", next);
      } catch {
        // Ignore
      }
      return next;
    });
  };

  return (
    <LanguageContext.Provider
      value={{
        lang,
        translating,
        toggleLang,
        t: DICT[lang],
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
