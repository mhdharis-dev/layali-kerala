"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  MapPin,
  Users,
  BedDouble,
  CheckCircle2,
  Sparkles,
  Phone,
} from "lucide-react";
import EnquiryModal from "@/components/packages/EnquiryModal";
import { getWhatsAppUrl } from "@/lib/whatsapp";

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

  const hotelAmenities = hotel.amenities
    ? hotel.amenities.split("\n").filter((a) => a.trim().length > 0)
    : [];

  return (
    <div className="space-y-10">
      {/* Hotel Overview */}
      <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 grid grid-cols-1 lg:grid-cols-2">
        <div className="relative h-72 lg:h-auto min-h-[300px]">
          <Image
            src={hotel.coverImage || "/assets/img/2.jpg"}
            alt={hotel.name}
            fill
            className="object-cover"
            priority
          />
        </div>
        <div className="p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="font-heading text-2xl font-bold text-[#232c57] mb-2">
              About {hotel.name}
            </h2>
            <p className="text-sm text-[#818090] leading-relaxed">
              {hotel.description}
            </p>
          </div>

          {hotel.address && (
            <div className="text-xs text-[#1E293B] bg-[#F3F6FD] p-3.5 rounded-xl flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[#F79837] shrink-0 mt-0.5" />
              <span>{hotel.address}</span>
            </div>
          )}

          {hotelAmenities.length > 0 && (
            <div>
              <h3 className="font-heading text-sm font-bold text-[#232c57] uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#F79837]" /> Property Amenities
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {hotelAmenities.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2 text-xs text-[#1E293B]"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-green-600 shrink-0" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pt-2 flex flex-wrap gap-3">
            <button
              onClick={() => setSelectedRoomTitle(hotel.name)}
              className="btn-theme text-xs py-2.5 px-5"
            >
              Enquire Stay
            </button>
            <a
              href={getWhatsAppUrl(
                whatsappNumber,
                `Hello Layali Kerala, I would like to enquire about staying at ${hotel.name}.`
              )}
              target="_blank"
              rel="noreferrer"
              className="btn-theme-accent text-xs py-2.5 px-5"
            >
              WhatsApp Enquiry
            </a>
          </div>
        </div>
      </div>

      {/* Rooms Section */}
      <div className="space-y-6">
        <div>
          <span className="section-tag">Available Accommodations</span>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#232c57]">
            Rooms & Suites at {hotel.name}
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
              const roomAmenities = room.amenities
                ? room.amenities.split("\n").filter((a) => a.trim().length > 0)
                : [];

              return (
                <div
                  key={room.id}
                  className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 flex flex-col justify-between"
                >
                  <div>
                    <div className="relative h-56 w-full">
                      <Image
                        src={room.imageUrl || "/assets/img/2.jpg"}
                        alt={room.name}
                        fill
                        className="object-cover"
                      />
                      <div className="absolute top-4 left-4 bg-[#232c57] text-white text-xs font-bold px-3 py-1 rounded-full">
                        {room.roomType}
                      </div>
                      <div className="absolute top-4 right-4 bg-white/95 text-[#232c57] text-xs font-bold px-3 py-1 rounded-full">
                        {room.availableRooms}{" "}
                        {room.availableRooms === 1 ? "Room" : "Rooms"} Available
                      </div>
                    </div>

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

                      <p className="text-xs sm:text-sm text-[#818090] leading-relaxed">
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
