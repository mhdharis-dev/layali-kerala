"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  BedDouble,
  Plus,
  Edit2,
  Trash2,
  LogOut,
  ExternalLink,
  Users,
  X,
  Loader2,
  Upload,
  CheckCircle,
  MapPin,
  Save,
  Sparkles,
} from "lucide-react";
import MultiImageUploader from "@/components/common/MultiImageUploader";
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
  active: boolean;
}

interface HotelProfile {
  id: string;
  name: string;
  slug: string;
  email: string;
  phone: string | null;
  location: string;
  address: string | null;
  description: string;
  starRating: number;
  amenities: string | null;
  coverImage: string | null;
  images?: string | null;
  active: boolean;
  rooms: RoomItem[];
}

export default function HotelPortalClient({
  initialHotel,
}: {
  initialHotel: HotelProfile;
}) {
  const router = useRouter();
  const [hotel, setHotel] = useState<HotelProfile>(initialHotel);
  const [rooms, setRooms] = useState<RoomItem[]>(initialHotel.rooms);

  // Room modal state
  const [roomModalOpen, setRoomModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<RoomItem | null>(null);
  const [savingRoom, setSavingRoom] = useState(false);
  const [generatingHotelAi, setGeneratingHotelAi] = useState(false);
  const [generatingRoomAi, setGeneratingRoomAi] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [roomError, setRoomError] = useState("");

  // Hotel profile editing state
  const [profileOpen, setProfileOpen] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [profileData, setProfileData] = useState({
    phone: hotel.phone || "",
    address: hotel.address || "",
    description: hotel.description,
    amenities: hotel.amenities || "",
    coverImage: hotel.coverImage || "/assets/img/2.jpg",
    images: parseImagesList(hotel.images, hotel.coverImage),
  });

  const [roomForm, setRoomForm] = useState({
    name: "",
    roomType: "Deluxe",
    pricePerNight: 5500,
    maxGuests: 2,
    bedType: "King Bed",
    availableRooms: 2,
    description: "",
    amenities: "Air Conditioning\nFree Wi-Fi\nComplimentary Breakfast\nPrivate Balcony",
    imageUrl: "/assets/img/2.jpg",
    images: [] as string[],
    active: true,
  });

  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/hotel-auth/logout", { method: "POST" });
      window.location.assign("/hotel/login");
    } finally {
      setLoggingOut(false);
    }
  };

  const openCreateRoom = () => {
    setEditingRoom(null);
    setRoomError("");
    setRoomForm({
      name: "",
      roomType: "Deluxe",
      pricePerNight: 5500,
      maxGuests: 2,
      bedType: "King Bed",
      availableRooms: 2,
      description: "",
      amenities: "Air Conditioning\nFree Wi-Fi\nComplimentary Breakfast\nPrivate Balcony",
      imageUrl: "/assets/img/2.jpg",
      images: [],
      active: true,
    });
    setRoomModalOpen(true);
  };

  const openEditRoom = (room: RoomItem) => {
    setEditingRoom(room);
    setRoomError("");
    setRoomForm({
      name: room.name,
      roomType: room.roomType,
      pricePerNight: room.pricePerNight,
      maxGuests: room.maxGuests,
      bedType: room.bedType || "King Bed",
      availableRooms: room.availableRooms,
      description: room.description,
      amenities: room.amenities || "",
      imageUrl: room.imageUrl || "/assets/img/2.jpg",
      images: parseImagesList(room.images, room.imageUrl),
      active: room.active,
    });
    setRoomModalOpen(true);
  };

  const handleGenerateHotelAi = async () => {
    setGeneratingHotelAi(true);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "hotel",
          name: hotel.name,
          location: hotel.location,
          starRating: hotel.starRating,
        }),
      });
      const json = await res.json();
      if (res.ok && json.data) {
        setProfileData((prev) => ({
          ...prev,
          description: json.data.description || prev.description,
          amenities: json.data.amenities || prev.amenities,
        }));
      }
    } finally {
      setGeneratingHotelAi(false);
    }
  };

  const handleGenerateRoomAi = async () => {
    if (!roomForm.name.trim()) {
      setRoomError("Please enter a Room Name first.");
      return;
    }
    setGeneratingRoomAi(true);
    setRoomError("");
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "room",
          name: roomForm.name,
          roomType: roomForm.roomType,
          bedType: roomForm.bedType,
          maxGuests: roomForm.maxGuests,
          hotelName: hotel.name,
        }),
      });
      const json = await res.json();
      if (res.ok && json.data) {
        setRoomForm((prev) => ({
          ...prev,
          description: json.data.description || prev.description,
          amenities: json.data.amenities || prev.amenities,
        }));
      } else {
        setRoomError(json.error || "Failed to generate room copy with AI.");
      }
    } catch {
      setRoomError("Network error while generating AI content.");
    } finally {
      setGeneratingRoomAi(false);
    }
  };

  const handleUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: "room" | "hotel"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setRoomError("");
    try {
      const payload = new FormData();
      payload.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: payload });
      const data = await res.json();
      if (res.ok && data.url) {
        if (target === "room") {
          setRoomForm((prev) => ({ ...prev, imageUrl: data.url }));
        } else {
          setProfileData((prev) => ({ ...prev, coverImage: data.url }));
        }
      } else {
        setRoomError(data.error || "Failed to upload image");
      }
    } catch {
      setRoomError("Failed to upload image");
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  };

  const handleSaveRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingRoom(true);
    setRoomError("");

    try {
      if (editingRoom) {
        const res = await fetch(`/api/hotel-rooms/${editingRoom.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(roomForm),
        });
        const data = await res.json();
        if (res.ok) {
          setRooms((prev) =>
            prev.map((r) => (r.id === editingRoom.id ? data.room : r))
          );
          setRoomModalOpen(false);
        } else {
          setRoomError(data.error || "Failed to update room");
        }
      } else {
        const res = await fetch("/api/hotel-rooms", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(roomForm),
        });
        const data = await res.json();
        if (res.ok) {
          setRooms((prev) => [data.room, ...prev]);
          setRoomModalOpen(false);
        } else {
          setRoomError(data.error || "Failed to add room");
        }
      }
    } catch {
      setRoomError("Network error. Please try again.");
    } finally {
      setSavingRoom(false);
    }
  };

  const handleDeleteRoom = async (id: string) => {
    if (!confirm("Delete this room listing?")) return;
    try {
      const res = await fetch(`/api/hotel-rooms/${id}`, { method: "DELETE" });
      if (res.ok) {
        setRooms((prev) => prev.filter((r) => r.id !== id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const toggleRoomActive = async (room: RoomItem) => {
    const newActive = !room.active;
    try {
      const res = await fetch(`/api/hotel-rooms/${room.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: newActive }),
      });
      if (res.ok) {
        setRooms((prev) =>
          prev.map((r) => (r.id === room.id ? { ...r, active: newActive } : r))
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileSuccess(false);
    try {
      const res = await fetch(`/api/hotels/${hotel.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profileData),
      });
      const data = await res.json();
      if (res.ok) {
        setHotel((prev) => ({ ...prev, ...data.hotel }));
        setProfileSuccess(true);
        setTimeout(() => setProfileSuccess(false), 3000);
        setProfileOpen(false);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F3F6FD]">
      {/* Top Bar */}
      <header className="bg-[#232c57] text-white border-b border-[#181f3d] sticky top-0 z-30 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative h-9 w-32 bg-white/10 p-1 rounded-lg">
              <Image
                src="/assets/img/logo.png"
                alt="Layali Kerala"
                fill
                className="object-contain brightness-200"
              />
            </div>
            <span className="hidden sm:inline-block text-xs font-bold uppercase tracking-wider text-[#F79837] border-l border-white/20 pl-3">
              Hotel Partner Portal
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href={`/hotels/${hotel.slug}`}
              target="_blank"
              className="text-xs font-semibold bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#F79837]" />
              View Public Page
            </Link>
            <button
              onClick={() => setConfirmLogoutOpen(true)}
              className="text-xs font-semibold text-red-300 hover:text-red-200 flex items-center gap-1 px-2 py-1.5"
            >
              <LogOut className="w-3.5 h-3.5" /> Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Hotel Summary Card */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="relative w-24 h-24 rounded-xl overflow-hidden shrink-0 border border-gray-100">
              <Image
                src={hotel.coverImage || "/assets/img/2.jpg"}
                alt={hotel.name}
                fill
                className="object-cover"
              />
            </div>
            <div>
              <div className="flex items-center gap-2 text-xs text-[#818090] mb-1">
                <MapPin className="w-3.5 h-3.5 text-[#F79837]" />
                <span>{hotel.location}</span>
                <span>•</span>
                <span>{hotel.starRating}-Star Property</span>
              </div>
              <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#232c57]">
                {hotel.name}
              </h1>
              <p className="text-xs text-[#818090] mt-1 max-w-2xl line-clamp-2">
                {hotel.description}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={() => setProfileOpen(!profileOpen)}
              className="btn-theme-outline text-xs py-2 px-4"
            >
              {profileOpen ? "Close Profile Editor" : "Edit Hotel Info"}
            </button>
            <button
              onClick={openCreateRoom}
              className="btn-theme text-xs py-2 px-4 flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Share New Room
            </button>
          </div>
        </div>

        {profileSuccess && (
          <div className="p-4 bg-green-50 border border-green-200 text-green-700 rounded-xl text-xs flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-green-600" />
            <span>Hotel profile updated on the website!</span>
          </div>
        )}

        {/* Collapsible Hotel Profile Editor */}
        {profileOpen && (
          <form
            onSubmit={handleSaveProfile}
            className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 space-y-4 text-xs"
          >
            <h2 className="font-heading font-bold text-lg text-[#232c57] border-b border-gray-100 pb-2 flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#F79837]" /> Update Property Details
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-[#1E293B] mb-1">
                  Contact Phone
                </label>
                <input
                  type="text"
                  value={profileData.phone}
                  onChange={(e) =>
                    setProfileData({ ...profileData, phone: e.target.value })
                  }
                  className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#1E293B] mb-1">
                  Street Address
                </label>
                <input
                  type="text"
                  value={profileData.address}
                  onChange={(e) =>
                    setProfileData({ ...profileData, address: e.target.value })
                  }
                  className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                />
              </div>
            </div>

            <MultiImageUploader
              label="Property Photos (Multiple Images)"
              images={profileData.images}
              onChange={(nextImages) =>
                setProfileData((prev) => ({
                  ...prev,
                  images: nextImages,
                  coverImage: nextImages[0] || prev.coverImage,
                }))
              }
            />

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block font-semibold text-[#1E293B]">
                  Hotel Description
                </label>
                <button
                  type="button"
                  onClick={handleGenerateHotelAi}
                  disabled={generatingHotelAi}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#F3F6FD] hover:bg-[#e5ecfb] text-[#232c57] text-[11px] font-semibold border border-[#232c57]/15 transition disabled:opacity-50"
                >
                  {generatingHotelAi ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Sparkles className="w-3 h-3 text-[#F79837]" />
                  )}
                  {generatingHotelAi ? "Writing..." : "AI Write (Booking.com Style)"}
                </button>
              </div>
              <textarea
                rows={3}
                value={profileData.description}
                onChange={(e) =>
                  setProfileData({ ...profileData, description: e.target.value })
                }
                className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#1E293B] mb-1">
                Property Amenities (one per line)
              </label>
              <textarea
                rows={3}
                value={profileData.amenities}
                onChange={(e) =>
                  setProfileData({ ...profileData, amenities: e.target.value })
                }
                className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingProfile}
                className="btn-theme text-xs py-2 px-5 flex items-center gap-1.5"
              >
                {savingProfile ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                Save Property Info
              </button>
            </div>
          </form>
        )}

        {/* Rooms Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-heading text-xl sm:text-2xl font-bold text-[#232c57]">
                Shared Rooms & Suites ({rooms.length})
              </h2>
              <p className="text-xs text-[#818090]">
                Active rooms are displayed publicly on your Layali Kerala hotel page.
              </p>
            </div>
          </div>

          {rooms.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-gray-100 space-y-3">
              <BedDouble className="w-12 h-12 text-gray-300 mx-auto" />
              <h3 className="font-heading text-lg font-bold text-[#232c57]">
                No Rooms Shared Yet
              </h3>
              <p className="text-xs text-[#818090] max-w-md mx-auto">
                Click &quot;Share New Room&quot; to publish your room categories, nightly rates, and availability to Layali Kerala travellers.
              </p>
              <button onClick={openCreateRoom} className="btn-theme text-xs">
                Share Your First Room
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {rooms.map((room) => (
                <div
                  key={room.id}
                  className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="relative h-48 w-full">
                      <Image
                        src={room.imageUrl || "/assets/img/2.jpg"}
                        alt={room.name}
                        fill
                        className="object-cover"
                      />
                      <div className="absolute top-3 left-3 bg-[#232c57] text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                        {room.roomType}
                      </div>
                      <div className="absolute top-3 right-3 bg-white/95 text-[#232c57] text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                        {room.availableRooms} Available
                      </div>
                    </div>

                    <div className="p-5">
                      <h3 className="font-heading font-bold text-lg text-[#232c57] mb-1">
                        {room.name}
                      </h3>
                      <div className="flex items-center gap-3 text-xs text-[#818090] mb-3">
                        <span className="flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-[#F79837]" />
                          Max {room.maxGuests} Guests
                        </span>
                        {room.bedType && <span>• {room.bedType}</span>}
                      </div>
                      <p className="text-xs text-[#818090] line-clamp-2 mb-4">
                        {room.description}
                      </p>

                      <div className="flex items-baseline justify-between border-t border-gray-100 pt-3">
                        <div>
                          <span className="font-heading text-xl font-bold text-[#232c57]">
                            ₹{room.pricePerNight.toLocaleString("en-IN")}
                          </span>
                          <span className="text-[11px] text-[#818090]"> / night</span>
                        </div>
                        <button
                          onClick={() => toggleRoomActive(room)}
                          className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                            room.active
                              ? "bg-green-100 text-green-700"
                              : "bg-gray-100 text-gray-500"
                          }`}
                        >
                          {room.active ? "Published" : "Hidden"}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="bg-[#F3F6FD] px-5 py-3 border-t border-gray-100 flex items-center justify-end gap-2">
                    <button
                      onClick={() => openEditRoom(room)}
                      className="p-1.5 text-gray-600 hover:text-[#232c57] hover:bg-white rounded transition"
                      title="Edit Room"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteRoom(room.id)}
                      className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-white rounded transition"
                      title="Delete Room"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Add / Edit Room Modal */}
      {roomModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 border border-gray-100">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3 mb-4">
              <h3 className="font-heading text-lg font-bold text-[#232c57] flex items-center gap-2">
                <BedDouble className="w-5 h-5 text-[#F79837]" />
                {editingRoom ? "Edit Room Details" : "Share Room Details"}
              </h3>
              <button
                onClick={() => setRoomModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {roomError && (
              <div className="mb-4 p-3 bg-red-50 text-red-600 rounded text-xs">
                {roomError}
              </div>
            )}

            <form onSubmit={handleSaveRoom} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#1E293B] mb-1">
                    Room Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Deluxe Valley Suite"
                    value={roomForm.name}
                    onChange={(e) =>
                      setRoomForm({ ...roomForm, name: e.target.value })
                    }
                    className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#1E293B] mb-1">
                    Room Category
                  </label>
                  <select
                    value={roomForm.roomType}
                    onChange={(e) =>
                      setRoomForm({ ...roomForm, roomType: e.target.value })
                    }
                    className="w-full p-2.5 border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-[#232c57]"
                  >
                    <option value="Standard">Standard</option>
                    <option value="Deluxe">Deluxe</option>
                    <option value="Executive Suite">Executive Suite</option>
                    <option value="Family Suite">Family Suite</option>
                    <option value="Pool Villa">Pool Villa</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold text-[#1E293B] mb-1">
                    Price / Night (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={roomForm.pricePerNight}
                    onChange={(e) =>
                      setRoomForm({
                        ...roomForm,
                        pricePerNight: Number(e.target.value),
                      })
                    }
                    className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#1E293B] mb-1">
                    Max Guests
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={roomForm.maxGuests}
                    onChange={(e) =>
                      setRoomForm({
                        ...roomForm,
                        maxGuests: Number(e.target.value),
                      })
                    }
                    className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#1E293B] mb-1">
                    Available Units
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={roomForm.availableRooms}
                    onChange={(e) =>
                      setRoomForm({
                        ...roomForm,
                        availableRooms: Number(e.target.value),
                      })
                    }
                    className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#1E293B] mb-1">
                    Bed Type
                  </label>
                  <input
                    type="text"
                    placeholder="King Bed"
                    value={roomForm.bedType}
                    onChange={(e) =>
                      setRoomForm({ ...roomForm, bedType: e.target.value })
                    }
                    className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                  />
                </div>
              </div>

              <MultiImageUploader
                label="Room Photos (Multiple Images)"
                images={roomForm.images}
                onChange={(nextImages) =>
                  setRoomForm((prev) => ({
                    ...prev,
                    images: nextImages,
                    imageUrl: nextImages[0] || prev.imageUrl,
                  }))
                }
              />

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-[#1E293B]">
                    Room Description *
                  </label>
                  <button
                    type="button"
                    onClick={handleGenerateRoomAi}
                    disabled={generatingRoomAi}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#F3F6FD] hover:bg-[#e5ecfb] text-[#232c57] text-[11px] font-semibold border border-[#232c57]/15 transition disabled:opacity-50"
                  >
                    {generatingRoomAi ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Sparkles className="w-3 h-3 text-[#F79837]" />
                    )}
                    {generatingRoomAi ? "Writing..." : "AI Write (Booking.com Style)"}
                  </button>
                </div>
                <textarea
                  rows={3}
                  required
                  value={roomForm.description}
                  onChange={(e) =>
                    setRoomForm({ ...roomForm, description: e.target.value })
                  }
                  className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#1E293B] mb-1">
                  Room Amenities (one per line)
                </label>
                <textarea
                  rows={3}
                  value={roomForm.amenities}
                  onChange={(e) =>
                    setRoomForm({ ...roomForm, amenities: e.target.value })
                  }
                  className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                />
              </div>

              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={roomForm.active}
                  onChange={(e) =>
                    setRoomForm({ ...roomForm, active: e.target.checked })
                  }
                  className="w-4 h-4 text-[#232c57] rounded"
                />
                <span>Publish on website immediately</span>
              </label>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setRoomModalOpen(false)}
                  className="btn-theme-outline text-xs py-2 px-4"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingRoom}
                  className="btn-theme text-xs py-2 px-6 flex items-center gap-2"
                >
                  {savingRoom && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {editingRoom ? "Save Room" : "Publish Room"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Logout Confirmation Modal */}
      {confirmLogoutOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 border border-gray-100 space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-red-50 text-red-600 shrink-0">
                <LogOut className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-heading text-lg font-bold text-[#232c57]">
                  Confirm Logout
                </h3>
                <p className="text-xs text-[#818090] mt-1 leading-relaxed">
                  Are you sure you want to log out of the Partner Hotel Portal?
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmLogoutOpen(false)}
                disabled={loggingOut}
                className="btn-theme-outline text-xs py-2 px-4"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="bg-red-600 hover:bg-red-700 text-white font-semibold text-xs py-2 px-4 rounded-lg transition"
              >
                {loggingOut ? "Logging out..." : "Yes, Log Out"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
