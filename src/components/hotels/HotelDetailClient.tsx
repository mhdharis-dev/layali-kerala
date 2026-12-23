"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  MapPin,
  Users,
  BedDouble,
  CheckCircle2,
  Sparkles,
  Camera,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import EnquiryModal from "@/components/packages/EnquiryModal";
import { getWhatsAppUrl } from "@/lib/whatsapp";
import { parseImagesList } from "@/lib/imageGallery";

interface RoomItem {
  id: string;
  name: string;
  roomType: string;
  pricePerNight: number;
  maxGuests: number;
  bedType: string | null;
  description: string;
  amenities: string | null;
  imageUrl: string | null;
  images?: string | null;
  availableRooms: number;
}

interface HotelDetail {
  id: string;
  name: string;
  slug: string;
  phone: string | null;
  location: string;
  address: string | null;
  description: string;
  starRating: number;
  amenities: string | null;
  coverImage: string | null;
  images?: string | null;
  rooms: RoomItem[];
}

export default function HotelDetailClient({
  hotel,
  whatsappNumber,
}: {
  hotel: HotelDetail;
  whatsappNumber?: string | null;
}) {
  const [selectedRoomTitle, setSelectedRoomTitle] = useState<string | null>(null);
  const [lightboxImages, setLightboxImages] = useState<string[] | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const hotelImages = parseImagesList(
    hotel.images,
    hotel.coverImage || "/assets/img/2.jpg"
  );
  const hotelAmenities = hotel.amenities
    ? hotel.amenities.split("\n").filter((a) => a.trim().length > 0)
    : [];

  const openLightbox = (imgs: string[], idx = 0) => {
    if (imgs.length === 0) return;
    setLightboxImages(imgs);
    setLightboxIndex(idx);
  };

  return (
    <div className="space-y-10">
      {/* Booking.com-style Photo Collage Grid */}
      <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 p-4 sm:p-6 space-y-6">
        {hotelImages.length === 1 ? (
          <div
            onClick={() => openLightbox(hotelImages, 0)}
            className="relative h-72 sm:h-[420px] w-full rounded-xl overflow-hidden cursor-pointer group"
          >
            <Image
              src={hotelImages[0]}
              alt={hotel.name}
              fill
              className="object-cover group-hover:scale-[1.02] transition duration-300"
              priority
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5 h-auto md:h-[400px]">
            {/* Main Hero Photo */}
            <div
              onClick={() => openLightbox(hotelImages, 0)}
              className="md:col-span-2 relative h-64 md:h-full rounded-xl overflow-hidden cursor-pointer group"
            >
              <Image
                src={hotelImages[0]}
                alt={hotel.name}
                fill
                className="object-cover group-hover:scale-[1.02] transition duration-300"
                priority
              />
            </div>

            {/* Side Grid (up to 4 thumbnails) */}
            <div className="md:col-span-2 grid grid-cols-2 gap-2.5 h-full">
              {hotelImages.slice(1, 5).map((img, idx) => {
                const isLastVisible = idx === 3 && hotelImages.length > 5;
                return (
                  <div
                    key={`${img}-${idx}`}
                    onClick={() => openLightbox(hotelImages, idx + 1)}
                    className="relative h-32 md:h-full rounded-xl overflow-hidden cursor-pointer group"
                  >
                    <Image
                      src={img}
                      alt={`${hotel.name} photo ${idx + 2}`}
                      fill
                      className="object-cover group-hover:scale-105 transition duration-300"
                    />
                    {isLastVisible && (
                      <div className="absolute inset-0 bg-black/55 flex items-center justify-center text-white font-heading font-bold text-sm">
                        +{hotelImages.length - 5} more photos
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {hotelImages.length > 1 && (
          <div className="flex justify-end -mt-2">
            <button
              type="button"
              onClick={() => openLightbox(hotelImages, 0)}
              className="text-xs font-semibold text-[#232c57] hover:underline inline-flex items-center gap-1.5"
            >
              <Camera className="w-3.5 h-3.5 text-[#F79837]" />
              View all {hotelImages.length} photos
            </button>
          </div>
        )}

        {/* Hotel Overview + Facilities */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pt-2 border-t border-gray-100">
          <div className="lg:col-span-2 space-y-4">
            <h2 className="font-heading text-2xl font-bold text-[#232c57]">
              About {hotel.name}
            </h2>
            <p className="text-sm text-[#475569] leading-relaxed whitespace-pre-line">
              {hotel.description}
            </p>

            {hotelAmenities.length > 0 && (
              <div className="pt-2">
                <h3 className="font-heading text-sm font-bold text-[#232c57] uppercase tracking-wider mb-3 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#F79837]" /> Most Popular Facilities
                </h3>
                <div className="flex flex-wrap gap-2">
                  {hotelAmenities.map((item, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F3F6FD] text-xs font-medium text-[#1E293B]"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-green-600 shrink-0" />
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Booking CTA Box */}
          <div className="bg-[#F3F6FD] rounded-2xl p-6 space-y-4 h-fit border border-gray-200/70">
            <div className="text-xs font-bold uppercase tracking-wider text-[#232c57]">
              Property Highlights
            </div>
            {hotel.address && (
              <div className="text-xs text-[#1E293B] flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#F79837] shrink-0 mt-0.5" />
                <span>{hotel.address}</span>
              </div>
            )}
            <div className="text-xs text-[#475569]">
              Verified {hotel.starRating}-Star Partner Property in {hotel.location}. Instant confirmation support via Layali Kerala.
            </div>
            <div className="pt-2 space-y-2.5">
              <button
                onClick={() => setSelectedRoomTitle(hotel.name)}
                className="btn-theme w-full text-xs py-2.5"
              >
                Reserve / Enquire Stay
              </button>
              <a
                href={getWhatsAppUrl(
                  whatsappNumber,
                  `Hello Layali Kerala, I would like to enquire about staying at ${hotel.name}.`
                )}
                target="_blank"
                rel="noreferrer"
                className="btn-theme-accent w-full text-center block text-xs py-2.5"
              >
                WhatsApp Enquiry
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Rooms Section */}
      <div className="space-y-6">
        <div>
          <span className="section-tag">Available Accommodations</span>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#232c57]">
            Rooms &amp; Suites at {hotel.name}
          </h2>
        </div>

        {hotel.rooms.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 text-center border border-gray-100">
            <BedDouble className="w-10 h-10 text-gray-300 mx-auto mb-2" />
            <p className="text-sm text-[#818090]">
              Room inventory is being updated. Contact Layali Kerala for current availability and special rates.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {hotel.rooms.map((room) => {
              const roomImages = parseImagesList(
                room.images,
                room.imageUrl || "/assets/img/2.jpg"
              );
              const roomAmenities = room.amenities
                ? room.amenities.split("\n").filter((a) => a.trim().length > 0)
                : [];

              return (
                <div
                  key={room.id}
                  className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 flex flex-col justify-between"
                >
                  <div>
                    <div
                      onClick={() => openLightbox(roomImages, 0)}
                      className="relative h-56 w-full cursor-pointer group"
                    >
                      <Image
                        src={roomImages[0]}
                        alt={room.name}
                        fill
                        className="object-cover group-hover:scale-[1.02] transition duration-300"
                      />
                      <div className="absolute top-4 left-4 bg-[#232c57] text-white text-xs font-bold px-3 py-1 rounded-full">
                        {room.roomType}
                      </div>
                      <div className="absolute top-4 right-4 bg-white/95 text-[#232c57] text-xs font-bold px-3 py-1 rounded-full">
                        {room.availableRooms}{" "}
                        {room.availableRooms === 1 ? "Room" : "Rooms"} Available
                      </div>
                      {roomImages.length > 1 && (
                        <div className="absolute bottom-3 right-3 bg-black/70 text-white text-[11px] font-semibold px-2.5 py-1 rounded-full inline-flex items-center gap-1">
                          <Camera className="w-3 h-3" /> {roomImages.length} photos
                        </div>
                      )}
                    </div>

                    {roomImages.length > 1 && (
                      <div className="flex items-center gap-2 px-6 pt-3 overflow-x-auto">
                        {roomImages.map((img, rImgIdx) => (
                          <button
                            key={`${img}-${rImgIdx}`}
                            type="button"
                            onClick={() => openLightbox(roomImages, rImgIdx)}
                            className="relative w-14 h-10 rounded-md overflow-hidden border border-gray-200 hover:border-[#232c57] shrink-0"
                          >
                            <Image
                              src={img}
                              alt={`${room.name} ${rImgIdx + 1}`}
                              fill
                              className="object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="p-6 space-y-4">
                      <div>
                        <h3 className="font-heading text-xl font-bold text-[#232c57]">
                          {room.name}
                        </h3>
                        <div className="flex flex-wrap items-center gap-4 text-xs text-[#818090] mt-1">
                          <span className="flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 text-[#F79837]" />
                            Up to {room.maxGuests} Guests
                          </span>
                          {room.bedType && (
                            <span className="flex items-center gap-1">
                              <BedDouble className="w-3.5 h-3.5 text-[#F79837]" />
                              {room.bedType}
                            </span>
                          )}
                        </div>
                      </div>

                      <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                        {room.description}
                      </p>

                      {roomAmenities.length > 0 && (
                        <div className="grid grid-cols-2 gap-2 bg-[#F3F6FD] p-3 rounded-xl text-xs">
                          {roomAmenities.map((am, i) => (
                            <div
                              key={i}
                              className="flex items-center gap-1.5 text-[#1E293B]"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-green-600 shrink-0" />
                              <span className="truncate">{am}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="p-6 pt-4 border-t border-gray-100 flex items-center justify-between">
                    <div>
                      <span className="text-[11px] text-[#818090] block">
                        Nightly Tariff
                      </span>
                      <span className="font-heading text-2xl font-bold text-[#232c57]">
                        ₹{room.pricePerNight.toLocaleString("en-IN")}
                      </span>
                      <span className="text-xs text-gray-400"> / night</span>
                    </div>

                    <button
                      onClick={() =>
                        setSelectedRoomTitle(`${hotel.name} — ${room.name}`)
                      }
                      className="btn-theme text-xs py-2.5 px-5"
                    >
                      Enquire Room
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Lightbox Photo Gallery Modal */}
      {lightboxImages && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-4"
          onClick={() => setLightboxImages(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImages(null)}
            className="absolute top-4 right-4 text-white/80 hover:text-white p-2 rounded-full bg-white/10"
            aria-label="Close gallery"
          >
            <X className="w-6 h-6" />
          </button>

          <div
            className="relative w-full max-w-4xl h-[65vh] flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightboxImages[lightboxIndex]}
              alt={`Photo ${lightboxIndex + 1}`}
              className="max-h-full max-w-full object-contain rounded-xl"
            />
            {lightboxImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex((prev) =>
                      prev === 0 ? lightboxImages.length - 1 : prev - 1
                    )
                  }
                  className="absolute left-2 p-2 rounded-full bg-black/60 hover:bg-black/80 text-white"
                  aria-label="Previous photo"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex((prev) =>
                      prev === lightboxImages.length - 1 ? 0 : prev + 1
                    )
                  }
                  className="absolute right-2 p-2 rounded-full bg-black/60 hover:bg-black/80 text-white"
                  aria-label="Next photo"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </>
            )}
          </div>

          <div className="text-xs text-white/80 mt-3">
            {lightboxIndex + 1} / {lightboxImages.length}
          </div>
        </div>
      )}

      {selectedRoomTitle && (
        <EnquiryModal
          isOpen={true}
          onClose={() => setSelectedRoomTitle(null)}
          packageName={selectedRoomTitle}
          whatsappNumber={whatsappNumber}
        />
      )}
    </div>
  );
}
