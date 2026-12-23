import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import FloatingWidgets from "@/components/layout/FloatingWidgets";
import { LanguageProvider } from "@/components/layout/LanguageContext";
import { Analytics } from "@vercel/analytics/next";

function getSafeMetadataBase(): URL {
  const raw = (process.env.NEXT_PUBLIC_APP_URL || "https://layalikerala.com").trim();
  const normalized =
    raw.startsWith("http://") || raw.startsWith("https://")
      ? raw
      : `https://${raw}`;
  try {
    return new URL(normalized);
  } catch {
    return new URL("https://layalikerala.com");
  }
}

export const metadata: Metadata = {
  metadataBase: getSafeMetadataBase(),
  title: {
    default: "Layali Kerala - Travel & Tourism Management Platform",
    template: "%s | Layali Kerala",
  },
  description:
    "Explore God's Own Country with Layali Kerala. Discover Munnar tea hills, Alleppey backwaters, luxury houseboats, and customized family holiday & medical tourism packages.",
  keywords: [
    "Layali Kerala",
    "Kerala Tourism",
    "Munnar Travel",
    "Alleppey Houseboat",
    "Arab Travel Partner Kerala",
    "Kerala Tour Packages",
    "Medical Tourism Kerala",
    "Perinthalmanna Travel Agency",
  ],
  openGraph: {
    type: "website",
    siteName: "Layali Kerala",
    title: "Layali Kerala - Luxury Kerala Tour Packages & Hospitality",
    description:
      "Explore God's Own Country with Layali Kerala. Discover Munnar tea hills, Alleppey backwaters, luxury resorts, and customized holiday packages.",
    images: [
      {
        url: "/assets/img/1.jpg",
        width: 1200,
        height: 630,
        alt: "Layali Kerala Tourism",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Layali Kerala - Travel & Tourism",
    description:
      "Explore God's Own Country with Layali Kerala. Customized tour packages & luxury resorts.",
    images: ["/assets/img/1.jpg"],
  },
  icons: {
    icon: "/assets/img/favicon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" type="image/png" href="/assets/img/favicon.png" />
      </head>
      <body className="min-h-screen flex flex-col bg-white">
        <LanguageProvider>
          <Navbar />
          <main className="flex-grow">{children}</main>
          <FloatingWidgets />
          <Footer />
        </LanguageProvider>
        <Analytics />
      </body>
    </html>
  );
}
