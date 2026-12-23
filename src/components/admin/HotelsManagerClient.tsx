"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { IMPORT_STORAGE_KEY } from "@/lib/hotelImport";
import {
  Building2,
  Plus,
  Edit2,
  Trash2,
  Eye,
  Star,
  MapPin,
  BedDouble,
  Users,
  X,
  Loader2,
  Upload,
  KeyRound,
  ExternalLink,
  ArrowLeft,
  FileSpreadsheet,
  Sparkles,
} from "lucide-react";
import MultiImageUploader from "@/components/common/MultiImageUploader";
import { parseImagesList } from "@/lib/imageGallery";

interface RoomItem {
  id: string;
  hotelId: string;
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

interface HotelItem {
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

export default function HotelsManagerClient({
  initialHotels,
}: {
  initialHotels: HotelItem[];
}) {
  const router = useRouter();
  const [hotels, setHotels] = useState<HotelItem[]>(initialHotels);
  const [analyzingDoc, setAnalyzingDoc] = useState(false);
  const [docError, setDocError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHotel, setEditingHotel] = useState<HotelItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [generatingHotelAi, setGeneratingHotelAi] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Selected hotel for full room management
  const [selectedHotelId, setSelectedHotelId] = useState<string | null>(null);
  const selectedHotel = hotels.find((h) => h.id === selectedHotelId) || null;

  // Room modal state
  const [roomModalOpen, setRoomModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<RoomItem | null>(null);
  const [savingRoom, setSavingRoom] = useState(false);
  const [generatingRoomAi, setGeneratingRoomAi] = useState(false);
  const [uploadingRoomImg, setUploadingRoomImg] = useState(false);
  const [roomError, setRoomError] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    location: "Munnar, Idukki",
    address: "",
    description: "",
    starRating: 4,
    amenities: "Free Wi-Fi\nHalal Dining\n24/7 Room Service\nAirport Transfer",
    coverImage: "/assets/img/2.jpg",
    images: [] as string[],
    active: true,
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

  const openCreateModal = () => {
    setEditingHotel(null);
    setErrorMsg("");
    setFormData({
      name: "",
      email: "",
      password: "",
      phone: "",
      location: "Munnar, Idukki",
      address: "",
      description: "",
      starRating: 4,
      amenities: "Free Wi-Fi\nHalal Dining\n24/7 Room Service\nAirport Transfer",
      coverImage: "/assets/img/2.jpg",
      images: [],
      active: true,
    });
    setModalOpen(true);
  };

  const openEditModal = (hotel: HotelItem) => {
    setEditingHotel(hotel);
    setErrorMsg("");
    setFormData({
      name: hotel.name,
      email: hotel.email,
      password: "",
      phone: hotel.phone || "",
      location: hotel.location,
      address: hotel.address || "",
      description: hotel.description,
      starRating: hotel.starRating,
      amenities: hotel.amenities || "",
      coverImage: hotel.coverImage || "/assets/img/2.jpg",
      images: parseImagesList(hotel.images, hotel.coverImage),
      active: hotel.active,
    });
    setModalOpen(true);
  };

  const handleGenerateHotelAi = async () => {
    if (!formData.name.trim()) {
      setErrorMsg("Please enter a Hotel / Resort Name first.");
      return;
    }
    setGeneratingHotelAi(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "hotel",
          name: formData.name,
          location: formData.location,
          starRating: formData.starRating,
        }),
      });
      const json = await res.json();
      if (res.ok && json.data) {
        setFormData((prev) => ({
          ...prev,
          description: json.data.description || prev.description,
          amenities: json.data.amenities || prev.amenities,
        }));
      } else {
        setErrorMsg(json.error || "Failed to generate description with AI.");
      }
    } catch {
      setErrorMsg("Network error while generating AI content.");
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
          hotelName: selectedHotel?.name || "Resort",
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

  const handleImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: "hotel" | "room"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (target === "hotel") {
      setUploading(true);
      setErrorMsg("");
    } else {
      setUploadingRoomImg(true);
      setRoomError("");
    }
    try {
      const payload = new FormData();
      payload.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: payload });
      const data = await res.json();
      if (res.ok && data.url) {
        if (target === "hotel") {
          setFormData((prev) => ({ ...prev, coverImage: data.url }));
        } else {
          setRoomForm((prev) => ({ ...prev, imageUrl: data.url }));
        }
      } else {
        const msg = data.error || "Failed to upload image";
        if (target === "hotel") setErrorMsg(msg);
        else setRoomError(msg);
      }
    } catch {
      const msg = "Failed to upload image";
      if (target === "hotel") setErrorMsg(msg);
      else setRoomError(msg);
    } finally {
      if (target === "hotel") setUploading(false);
      else setUploadingRoomImg(false);
      e.target.value = "";
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg("");

    try {
      if (editingHotel) {
        const res = await fetch(`/api/hotels/${editingHotel.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
        const data = await res.json();
        if (res.ok) {
          setHotels((prev) =>
            prev.map((h) =>
              h.id === editingHotel.id ? { ...data.hotel, rooms: h.rooms } : h
            )
          );
          setModalOpen(false);
        } else {
          setErrorMsg(data.error || "Failed to update hotel");
        }
      } else {
        const res = await fetch("/api/hotels", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
        const data = await res.json();
        if (res.ok) {
          setHotels((prev) => [{ ...data.hotel, rooms: [] }, ...prev]);
          setModalOpen(false);
        } else {
          setErrorMsg(data.error || "Failed to create hotel");
        }
      }
    } catch {
      setErrorMsg("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this hotel and all of its shared rooms?")) return;
    try {
      const res = await fetch(`/api/hotels/${id}`, { method: "DELETE" });
      if (res.ok) {
        setHotels((prev) => prev.filter((h) => h.id !== id));
        if (selectedHotelId === id) setSelectedHotelId(null);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const toggleStatus = async (hotel: HotelItem) => {
    const newActive = !hotel.active;
    try {
      const res = await fetch(`/api/hotels/${hotel.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: newActive }),
      });
      if (res.ok) {
        setHotels((prev) =>
          prev.map((h) => (h.id === hotel.id ? { ...h, active: newActive } : h))
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAnalyzeDocument = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAnalyzingDoc(true);
    setDocError("");
    try {
      const payload = new FormData();
      payload.append("file", file);

      const res = await fetch("/api/hotels/analyze", {
        method: "POST",
        body: payload,
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.resorts) && data.resorts.length > 0) {
        sessionStorage.setItem(IMPORT_STORAGE_KEY, JSON.stringify(data.resorts));
        router.push("/admin/hotels/import");
      } else {
        setDocError(
          data.error ||
            "Unmatched document: No resort names or room details found."
        );
      }
    } catch {
      setDocError("Network error while analyzing document.");
    } finally {
      setAnalyzingDoc(false);
      e.target.value = "";
    }
  };

  // Room CRUD handlers (Admin full access)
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

  const handleSaveRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHotel) return;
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
          setHotels((prev) =>
            prev.map((h) =>
              h.id === selectedHotel.id
                ? {
                    ...h,
                    rooms: h.rooms.map((r) =>
                      r.id === editingRoom.id ? data.room : r
                    ),
                  }
                : h
            )
          );
          setRoomModalOpen(false);
        } else {
          setRoomError(data.error || "Failed to update room");
        }
      } else {
        const res = await fetch("/api/hotel-rooms", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...roomForm, hotelId: selectedHotel.id }),
        });
        const data = await res.json();
        if (res.ok) {
          setHotels((prev) =>
            prev.map((h) =>
              h.id === selectedHotel.id
                ? { ...h, rooms: [data.room, ...h.rooms] }
                : h
            )
          );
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

  const handleDeleteRoom = async (roomId: string) => {
    if (!selectedHotel) return;
    if (!confirm("Delete this room listing?")) return;
    try {
      const res = await fetch(`/api/hotel-rooms/${roomId}`, { method: "DELETE" });
      if (res.ok) {
        setHotels((prev) =>
          prev.map((h) =>
            h.id === selectedHotel.id
              ? { ...h, rooms: h.rooms.filter((r) => r.id !== roomId) }
              : h
          )
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  const toggleRoomActive = async (room: RoomItem) => {
    if (!selectedHotel) return;
    const newActive = !room.active;
    try {
      const res = await fetch(`/api/hotel-rooms/${room.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: newActive }),
      });
      if (res.ok) {
        setHotels((prev) =>
          prev.map((h) =>
            h.id === selectedHotel.id
              ? {
                  ...h,
                  rooms: h.rooms.map((r) =>
                    r.id === room.id ? { ...r, active: newActive } : r
                  ),
                }
              : h
          )
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      {selectedHotel ? (
        /* Room Management View for Selected Hotel */
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <button
                onClick={() => setSelectedHotelId(null)}
                className="text-xs font-semibold text-[#232c57] hover:underline flex items-center gap-1 mb-2"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to All Partner Hotels
              </button>
              <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#232c57]">
                Rooms at {selectedHotel.name}
              </h1>
              <p className="text-xs text-[#818090] mt-1">
                Add, edit, publish/hide, or delete rooms for {selectedHotel.name} ({selectedHotel.location}).
              </p>
            </div>
            <div className="flex items-center gap-3 self-start">
              <Link
                href={`/hotels/${selectedHotel.slug}`}
                target="_blank"
                className="btn-theme-outline text-xs py-2 px-3.5 flex items-center gap-1.5"
              >
                <Eye className="w-3.5 h-3.5" /> View Public Page
              </Link>
              <button
                onClick={openCreateRoom}
                className="btn-theme text-xs py-2 px-4 flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Add Room
              </button>
            </div>
          </div>

          {selectedHotel.rooms.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-gray-100 space-y-3">
              <BedDouble className="w-12 h-12 text-gray-300 mx-auto" />
              <h3 className="font-heading text-lg font-bold text-[#232c57]">
                No Rooms Added Yet
              </h3>
              <p className="text-xs text-[#818090] max-w-md mx-auto">
                Click &quot;Add Room&quot; to publish room categories, nightly rates, and availability for {selectedHotel.name}.
              </p>
              <button onClick={openCreateRoom} className="btn-theme text-xs">
                Add First Room
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {selectedHotel.rooms.map((room) => (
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
        </>
      ) : (
        /* Hotels List View */
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#232c57]">
                Partner Hotels & Resorts
              </h1>
              <p className="text-xs text-[#818090] mt-1">
                Manage partner hotels and their rooms directly, or let hotels sign in at{" "}
                <Link
                  href="/hotel/login"
                  target="_blank"
                  className="text-[#232c57] font-semibold underline inline-flex items-center gap-0.5"
                >
                  /hotel/login <ExternalLink className="w-3 h-3" />
                </Link>
                .
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 self-start">
              <label className="cursor-pointer btn-theme-outline text-xs py-2 px-3.5 flex items-center gap-1.5">
                {analyzingDoc ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Analyzing Document...
                  </>
                ) : (
                  <>
                    <FileSpreadsheet className="w-3.5 h-3.5 text-[#F79837]" />
                    Import PDF / Excel
                  </>
                )}
                <input
                  type="file"
                  accept=".pdf,.xlsx,.xls,.csv,.txt"
                  onChange={handleAnalyzeDocument}
                  disabled={analyzingDoc}
                  className="hidden"
                />
              </label>
              <button
                onClick={() => router.push("/admin/hotels/import?mode=manual")}
                className="btn-theme text-xs py-2 px-4 flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Add Partner Hotel
              </button>
            </div>
          </div>

          {docError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs">
              {docError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {hotels.map((hotel) => (
              <div
                key={hotel.id}
                className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-44 w-full overflow-hidden">
                    <Image
                      src={hotel.coverImage || "/assets/img/2.jpg"}
                      alt={hotel.name}
                      fill
                      className="object-cover"
                    />
                    <div className="absolute top-3 left-3 bg-[#232c57] text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                      <Star className="w-3 h-3 text-[#F79837] fill-[#F79837]" />
                      {hotel.starRating}-Star
                    </div>
                    <button
                      onClick={() => setSelectedHotelId(hotel.id)}
                      className="absolute top-3 right-3 bg-white/95 hover:bg-white text-[#232c57] text-[11px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-sm transition"
                    >
                      <BedDouble className="w-3 h-3 text-[#F79837]" />
                      {hotel.rooms.length}{" "}
                      {hotel.rooms.length === 1 ? "Room" : "Rooms"}
                    </button>
                  </div>

                  <div className="p-5">
                    <div className="flex items-center gap-1.5 text-xs text-[#818090] mb-1">
                      <MapPin className="w-3.5 h-3.5 text-[#F79837]" />
                      <span>{hotel.location}</span>
                    </div>
                    <h3 className="font-heading font-bold text-lg text-[#232c57] line-clamp-1 mb-1">
                      {hotel.name}
                    </h3>
                    <p className="text-[11px] text-[#232c57] font-medium mb-2 flex items-center gap-1">
                      <KeyRound className="w-3 h-3 text-[#F79837]" />
                      Login: {hotel.email}
                    </p>
                    <p className="text-xs text-[#818090] line-clamp-2 mb-4">
                      {hotel.description}
                    </p>

                    <div className="flex items-center justify-between border-t border-gray-100 pt-3">
                      <button
                        onClick={() => setSelectedHotelId(hotel.id)}
                        className="text-xs font-bold text-[#232c57] hover:text-[#F79837] flex items-center gap-1 transition"
                      >
                        <BedDouble className="w-3.5 h-3.5" />
                        Manage Rooms ({hotel.rooms.length})
                      </button>
                      <button
                        onClick={() => toggleStatus(hotel)}
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                          hotel.active
                            ? "bg-green-100 text-green-700"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {hotel.active ? "Active" : "Inactive"}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="bg-[#F3F6FD] px-5 py-3 border-t border-gray-100 flex items-center justify-between text-xs">
                  <Link
                    href={`/hotels/${hotel.slug}`}
                    target="_blank"
                    className="text-[#232c57] font-semibold hover:underline flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" /> Preview
                  </Link>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openEditModal(hotel)}
                      className="p-1.5 text-gray-600 hover:text-[#232c57] hover:bg-white rounded transition"
                      title="Edit Hotel"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(hotel.id)}
                      className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-white rounded transition"
                      title="Delete Hotel"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Add / Edit Hotel Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 border border-gray-100">
            <div className="flex items-center justify-between border-b border-gray-100 pb-4 mb-4">
              <h3 className="font-heading text-xl font-bold text-[#232c57] flex items-center gap-2">
                <Building2 className="w-5 h-5 text-[#F79837]" />
                {editingHotel ? "Edit Partner Hotel" : "Add Partner Hotel"}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="mb-4 p-3 bg-red-50 text-red-600 rounded text-xs">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#1E293B] mb-1">
                    Hotel / Resort Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Tea Mist Valley Resort"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#1E293B] mb-1">
                    Location *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Munnar, Idukki"
                    value={formData.location}
                    onChange={(e) =>
                      setFormData({ ...formData, location: e.target.value })
                    }
                    className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#F3F6FD] p-3.5 rounded-xl border border-gray-100">
                <div>
                  <label className="block font-semibold text-[#232c57] mb-1">
                    Partner Login Email *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="hotel@domain.com"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#232c57] mb-1">
                    {editingHotel
                      ? "New Password (leave blank to keep)"
                      : "Partner Login Password *"}
                  </label>
                  <input
                    type="password"
                    required={!editingHotel}
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={(e) =>
                      setFormData({ ...formData, password: e.target.value })
                    }
                    className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-[#1E293B] mb-1">
                    Contact Phone
                  </label>
                  <input
                    type="text"
                    placeholder="+91 9605 695 729"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                    className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#1E293B] mb-1">
                    Star Rating
                  </label>
                  <select
                    value={formData.starRating}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        starRating: Number(e.target.value),
                      })
                    }
                    className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57] bg-white"
                  >
                    <option value={3}>3-Star</option>
                    <option value={4}>4-Star</option>
                    <option value={5}>5-Star Luxury</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#1E293B] mb-1">
                    Address
                  </label>
                  <input
                    type="text"
                    placeholder="Street / Town"
                    value={formData.address}
                    onChange={(e) =>
                      setFormData({ ...formData, address: e.target.value })
                    }
                    className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                  />
                </div>
              </div>

              <MultiImageUploader
                label="Hotel / Resort Photos (Multiple Images)"
                images={formData.images}
                onChange={(nextImages) =>
                  setFormData((prev) => ({
                    ...prev,
                    images: nextImages,
                    coverImage: nextImages[0] || prev.coverImage,
                  }))
                }
              />

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-[#1E293B]">
                    Hotel Description *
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
                  required
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#1E293B] mb-1">
                  Hotel Amenities (one per line)
                </label>
                <textarea
                  rows={3}
                  value={formData.amenities}
                  onChange={(e) =>
                    setFormData({ ...formData, amenities: e.target.value })
                  }
                  className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                />
              </div>

              <div className="pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.active}
                    onChange={(e) =>
                      setFormData({ ...formData, active: e.target.checked })
                    }
                    className="w-4 h-4 text-[#232c57] rounded"
                  />
                  <span>Active (Hotel can log in & appear on website)</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-theme-outline text-xs py-2 px-4"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-theme text-xs py-2 px-6 flex items-center gap-2"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {editingHotel ? "Save Changes" : "Create Hotel"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Room Modal (Admin) */}
      {roomModalOpen && selectedHotel && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 border border-gray-100">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3 mb-4">
              <h3 className="font-heading text-lg font-bold text-[#232c57] flex items-center gap-2">
                <BedDouble className="w-5 h-5 text-[#F79837]" />
                {editingRoom
                  ? `Edit Room — ${selectedHotel.name}`
                  : `Add Room — ${selectedHotel.name}`}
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
    </div>
  );
}
