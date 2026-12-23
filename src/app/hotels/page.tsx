import React from "react";
import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { MapPin, Star, BedDouble, ArrowRight, CheckCircle2 } from "lucide-react";

export const revalidate = 60;

export default async function HotelsPage() {
  let hotels: Awaited<
    ReturnType<
      typeof prisma.hotel.findMany<{
        include: {
          rooms: {
            where: { active: true };
            orderBy: { pricePerNight: "asc" };
          };
        };
      }>
    >
  > = [];

  try {
    hotels = await prisma.hotel.findMany({
      where: { active: true },
      orderBy: [{ starRating: "desc" }, { createdAt: "desc" }],
      include: {
        rooms: {
          where: { active: true },
          orderBy: { pricePerNight: "asc" },
        },
      },
    });
  } catch (err) {
    console.error("HotelsPage DB error:", err);
  }

  return (
    <div className="flex flex-col min-h-screen bg-[#F3F6FD]">
      {/* Banner */}
      <section className="relative py-20 bg-[#181f3d] text-white">
        <div className="absolute inset-0 opacity-25">
          <Image
            src="/assets/img/2.jpg"
            alt="Partner Hotels & Resorts"
            fill
            className="object-cover"
          />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <span className="text-xs uppercase tracking-widest text-[#F79837] font-bold">
            Handpicked Hospitality
          </span>
          <h1 className="font-heading text-4xl sm:text-5xl font-bold mt-2 mb-3 text-white">
            Partner Hotels & Resorts
          </h1>
          <p className="text-gray-300 max-w-2xl mx-auto text-sm sm:text-base">
            Explore rooms, family suites, and private pool villas shared directly by our trusted partner hotels across Kerala.
          </p>
        </div>
      </section>

      {/* Hotels Grid */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {hotels.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-gray-100">
              <p className="text-sm text-[#818090]">
                No partner hotels are currently listed. Please check back soon or contact us for custom stay bookings.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {hotels.map((hotel) => {
                const startingPrice =
                  hotel.rooms.length > 0 ? hotel.rooms[0].pricePerNight : null;
                const amenitiesList = hotel.amenities
                  ? hotel.amenities.split("\n").filter((a) => a.trim().length > 0)
                  : [];

                return (
                  <div
                    key={hotel.id}
                    className="travel-card bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 flex flex-col justify-between group"
                  >
                    <div>
                      <div className="relative h-60 w-full overflow-hidden">
                        <Image
                          src={hotel.coverImage || "/assets/img/2.jpg"}
                          alt={hotel.name}
                          fill
                          className="object-cover group-hover:scale-105 transition duration-500"
                        />
                        <div className="absolute top-4 left-4 bg-[#232c57] text-white text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1">
                          <Star className="w-3.5 h-3.5 text-[#F79837] fill-[#F79837]" />
                          {hotel.starRating}-Star
                        </div>
                        <div className="absolute top-4 right-4 bg-white/95 text-[#232c57] text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1">
                          <BedDouble className="w-3.5 h-3.5 text-[#F79837]" />
                          {hotel.rooms.length}{" "}
                          {hotel.rooms.length === 1 ? "Room Type" : "Room Types"}
                        </div>
                      </div>

                      <div className="p-6">
                        <div className="flex items-center gap-1.5 text-xs text-[#818090] mb-2">
                          <MapPin className="w-3.5 h-3.5 text-[#F79837]" />
                          <span>{hotel.location}</span>
                        </div>
                        <h3 className="font-heading text-xl font-bold text-[#232c57] mb-2 line-clamp-1">
                          <Link
                            href={`/hotels/${hotel.slug}`}
                            className="hover:text-[#F79837] transition"
                          >
                            {hotel.name}
                          </Link>
                        </h3>
                        <p className="text-sm text-[#818090] line-clamp-2 mb-4">
                          {hotel.description}
                        </p>

                        {amenitiesList.length > 0 && (
                          <div className="bg-[#F3F6FD] p-3 rounded-lg text-xs space-y-1">
                            {amenitiesList.slice(0, 2).map((item, idx) => (
                              <div
                                key={idx}
                                className="flex items-center gap-2 text-gray-700"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 text-green-600 shrink-0" />
                                <span className="truncate">{item}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="p-6 pt-0 border-t border-gray-100 mt-2">
                      <div className="flex items-center justify-between pt-4">
                        <div>
                          {startingPrice !== null ? (
                            <>
                              <span className="text-[11px] text-[#818090] block">
                                Rooms From
                              </span>
                              <span className="font-heading text-2xl font-bold text-[#232c57]">
                                ₹{startingPrice.toLocaleString("en-IN")}
                              </span>
                              <span className="text-xs text-gray-400">
                                {" "}
                                / night
                              </span>
                            </>
                          ) : (
                            <span className="text-xs text-[#818090]">
                              Enquire for rates
                            </span>
                          )}
                        </div>
                        <Link
                          href={`/hotels/${hotel.slug}`}
                          className="btn-theme text-xs py-2.5 px-4 flex items-center gap-1.5"
                        >
                          View Rooms <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
