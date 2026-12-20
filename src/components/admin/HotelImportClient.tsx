"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  FileSpreadsheet,
  Loader2,
  Plus,
  Save,
  Trash2,
  Upload,
  BedDouble,
  Sparkles,
} from "lucide-react";
import {
  IMPORT_STORAGE_KEY,
  ImportedResort,
  ImportedRoom,
  createBlankResort,
  makeSlug,
} from "@/lib/hotelImport";

export default function HotelImportClient() {
  const router = useRouter();
  const [resorts, setResorts] = useState<ImportedResort[]>([]);
  const [activeTabIdx, setActiveTabIdx] = useState(0);
  const [loaded, setLoaded] = useState(false);

  const [analyzing, setAnalyzing] = useState(false);
  const [generatingAi, setGeneratingAi] = useState(false);
  const [savingCurrent, setSavingCurrent] = useState(false);
  const [savingAll, setSavingAll] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);
  const [isManualMode, setIsManualMode] = useState(false);
  const guardPushedRef = useRef(false);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("mode") === "manual") {
        setIsManualMode(true);
        setResorts([createBlankResort(0)]);
        setActiveTabIdx(0);
        setLoaded(true);
        return;
      }

      const raw = sessionStorage.getItem(IMPORT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setResorts(parsed);
        }
      }
    } catch {
      // Ignore invalid storage
    } finally {
      setLoaded(true);
    }
  }, []);

  // Keep sessionStorage updated when user edits
  useEffect(() => {
    if (!loaded) return;
    try {
      sessionStorage.setItem(IMPORT_STORAGE_KEY, JSON.stringify(resorts));
    } catch {
      // Ignore quota errors
    }
  }, [resorts, loaded]);

  const hasUnsavedChanges = resorts.some((r) => !r.saved);

  // Warn on browser tab close/refresh when there are unsaved resorts
  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedChanges]);

  // Intercept browser Back button when there are unsaved resorts
  useEffect(() => {
    if (!hasUnsavedChanges) {
      guardPushedRef.current = false;
      return;
    }
    if (!guardPushedRef.current) {
      window.history.pushState({ hotelImportGuard: true }, "", window.location.href);
      guardPushedRef.current = true;
    }
    const handlePopState = () => {
      if (hasUnsavedChanges) {
        window.history.pushState({ hotelImportGuard: true }, "", window.location.href);
        setConfirmLeaveOpen(true);
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [hasUnsavedChanges]);

  const handleBackClick = () => {
    if (hasUnsavedChanges) {
      setConfirmLeaveOpen(true);
      return;
    }
    router.push("/admin/hotels");
  };

  const confirmLeaveAndDiscard = () => {
    try {
      sessionStorage.removeItem(IMPORT_STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
    setConfirmLeaveOpen(false);
    router.push("/admin/hotels");
  };

  const handleGenerateResortAi = async () => {
    if (!activeResort?.name.trim()) {
      setErrorMsg("Please enter a Resort / Hotel Name first.");
      return;
    }
    setGeneratingAi(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "hotel",
          name: activeResort.name,
          location: activeResort.location,
          starRating: activeResort.starRating,
        }),
      });
      const json = await res.json();
      if (res.ok && json.data) {
        updateActiveResort({
          description: json.data.description || activeResort.description,
          amenities: json.data.amenities || activeResort.amenities,
        });
      } else {
        setErrorMsg(json.error || "Failed to generate description with AI.");
      }
    } catch {
      setErrorMsg("Network error while generating AI content.");
    } finally {
      setGeneratingAi(false);
    }
  };

  const handleAddManualResort = () => {
    const nextIdx = resorts.length;
    setResorts((prev) => [...prev, createBlankResort(nextIdx)]);
    setActiveTabIdx(nextIdx);
    setErrorMsg(null);
    setStatusMsg(null);
  };

  const activeResort = resorts[activeTabIdx] || null;

  const handleDocumentUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAnalyzing(true);
    setErrorMsg(null);
    setStatusMsg(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/hotels/analyze", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.resorts) && data.resorts.length > 0) {
        setResorts(data.resorts);
        setActiveTabIdx(0);
        setStatusMsg(
          `Extracted ${data.resorts.length} ${
            data.resorts.length === 1 ? "resort" : "resorts"
          } from "${data.fileName}". Review and edit below before saving.`
        );
      } else {
        setErrorMsg(
          data.error ||
            "Unmatched document: No resort names or room details found."
        );
      }
    } catch {
      setErrorMsg("Network error while analyzing document.");
    } finally {
      setAnalyzing(false);
      e.target.value = "";
    }
  };

  const updateActiveResort = (patch: Partial<ImportedResort>) => {
    setResorts((prev) =>
      prev.map((r, idx) => (idx === activeTabIdx ? { ...r, ...patch } : r))
    );
  };

  const updateRoom = (roomIdx: number, patch: Partial<ImportedRoom>) => {
    if (!activeResort) return;
    const updatedRooms = activeResort.rooms.map((rm, i) =>
      i === roomIdx ? { ...rm, ...patch } : rm
    );
    updateActiveResort({ rooms: updatedRooms });
  };

  const addRoomRow = () => {
    if (!activeResort) return;
    const newRoom: ImportedRoom = {
      tempId: `room-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: "",
      roomType: "Deluxe",
      pricePerNight: 0,
      maxGuests: 2,
      bedType: "King Bed",
      availableRooms: 2,
      description: "",
      amenities: "Air Conditioning\nFree Wi-Fi\nComplimentary Breakfast",
    };
    updateActiveResort({ rooms: [...activeResort.rooms, newRoom] });
  };

  const removeRoomRow = (roomIdx: number) => {
    if (!activeResort) return;
    updateActiveResort({
      rooms: activeResort.rooms.filter((_, i) => i !== roomIdx),
    });
  };

  const addNewResortTab = () => {
    const num = resorts.length + 1;
    const slug = makeSlug(`resort-${num}`);
    const newResort: ImportedResort = {
      tempId: `resort-${Date.now()}`,
      name: `New Resort ${num}`,
      location: "Kerala",
      starRating: 4,
      phone: "",
      email: `${slug}@layalikerala.com`,
      password: "hotel123",
      description: "",
      amenities: "Free Wi-Fi\nHalal Dining\n24/7 Room Service",
      rooms: [
        {
          tempId: `room-${Date.now()}`,
          name: "Deluxe Room",
          roomType: "Deluxe",
          pricePerNight: 0,
          maxGuests: 2,
          bedType: "King Bed",
          availableRooms: 2,
          description: "",
          amenities: "Air Conditioning\nFree Wi-Fi",
        },
      ],
    };
    setResorts((prev) => [...prev, newResort]);
    setActiveTabIdx(resorts.length);
  };

  const removeResortTab = (idx: number) => {
    if (resorts.length <= 1) return;
    const next = resorts.filter((_, i) => i !== idx);
    setResorts(next);
    if (activeTabIdx >= next.length) {
      setActiveTabIdx(next.length - 1);
    }
  };

  const handleSaveCurrent = async () => {
    if (!activeResort) return;
    if (!activeResort.name.trim()) {
      setErrorMsg("Please enter a resort name before saving.");
      return;
    }

    setSavingCurrent(true);
    setErrorMsg(null);
    setStatusMsg(null);

    try {
      const res = await fetch("/api/hotels/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resorts: [activeResort] }),
      });
      const data = await res.json();
      if (res.ok) {
        updateActiveResort({ saved: true });
        setStatusMsg(
          `Saved "${activeResort.name}" with ${data.createdRooms} ${
            data.createdRooms === 1 ? "room" : "rooms"
          }.`
        );
      } else {
        setErrorMsg(data.error || "Failed to save resort.");
      }
    } catch {
      setErrorMsg("Network error while saving resort.");
    } finally {
      setSavingCurrent(false);
    }
  };

  const handleSaveAll = async () => {
    const unsaved = resorts.filter((r) => !r.saved && r.name.trim().length > 0);
    if (unsaved.length === 0) {
      sessionStorage.removeItem(IMPORT_STORAGE_KEY);
      router.push("/admin/hotels");
      router.refresh();
      return;
    }

    setSavingAll(true);
    setErrorMsg(null);
    setStatusMsg(null);

    try {
      const res = await fetch("/api/hotels/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resorts: unsaved }),
      });
      const data = await res.json();
      if (res.ok) {
        sessionStorage.removeItem(IMPORT_STORAGE_KEY);
        router.push("/admin/hotels");
        router.refresh();
      } else {
        setErrorMsg(data.error || "Failed to save resorts.");
      }
    } catch {
      setErrorMsg("Network error while saving resorts.");
    } finally {
      setSavingAll(false);
    }
  };

  // Live totals for active resort
  const totalRoomCategories = activeResort?.rooms.length || 0;
  const totalUnits =
    activeResort?.rooms.reduce(
      (sum, r) => sum + (Number(r.availableRooms) || 0),
      0
    ) || 0;
  const totalInventoryValue =
    activeResort?.rooms.reduce(
      (sum, r) =>
        sum + (Number(r.pricePerNight) || 0) * (Number(r.availableRooms) || 0),
      0
    ) || 0;
  const rates =
    activeResort?.rooms
      .map((r) => Number(r.pricePerNight) || 0)
      .filter((p) => p > 0) || [];
  const minRate = rates.length ? Math.min(...rates) : 0;
  const maxRate = rates.length ? Math.max(...rates) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={handleBackClick}
            className="text-xs font-semibold text-[#232c57] hover:underline flex items-center gap-1 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Partner Hotels
          </button>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#232c57]">
            {isManualMode
              ? "Add Partner Hotel & Rooms"
              : "Import Resorts & Rooms from Document"}
          </h1>
          <p className="text-xs text-[#818090] mt-1">
            {isManualMode
              ? "Enter hotel details, rooms, and nightly rates in tabs, then save directly to the database."
              : "Review extracted resorts in tabs, edit rooms and nightly rates, and save directly to the database."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start">
          <label className="cursor-pointer btn-theme-outline text-xs py-2 px-3.5 flex items-center gap-1.5">
            {analyzing ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <Upload className="w-3.5 h-3.5 text-[#F79837]" />
                Upload PDF / Excel
              </>
            )}
            <input
              type="file"
              accept=".pdf,.xlsx,.xls,.csv,.txt"
              onChange={handleDocumentUpload}
              disabled={analyzing}
              className="hidden"
            />
          </label>

          {resorts.length > 0 && (
            <button
              onClick={handleSaveAll}
              disabled={savingAll || savingCurrent}
              className="btn-theme text-xs py-2 px-4 flex items-center gap-1.5"
            >
              {savingAll ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              Save All Resorts ({resorts.length})
            </button>
          )}
        </div>
      </div>

      {statusMsg && (
        <div className="p-3.5 bg-green-50 border border-green-200 text-green-700 rounded-xl text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs">
          {errorMsg}
        </div>
      )}

      {loaded && resorts.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-gray-100 space-y-4">
          <FileSpreadsheet className="w-12 h-12 text-gray-300 mx-auto" />
          <h2 className="font-heading text-xl font-bold text-[#232c57]">
            Upload a Resort Rate Sheet to Begin
          </h2>
          <p className="text-xs text-[#818090] max-w-md mx-auto">
            Upload a PDF, Excel (.xlsx / .xls), or CSV file containing one or more resorts and their room rates. We will extract them into editable tabs.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <label className="cursor-pointer btn-theme text-xs inline-flex items-center gap-2">
              <Upload className="w-4 h-4" /> Select PDF / Excel / CSV
              <input
                type="file"
                accept=".pdf,.xlsx,.xls,.csv,.txt"
                onChange={handleDocumentUpload}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={handleAddManualResort}
              className="btn-theme-outline text-xs inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4 text-[#F79837]" /> Add Resort Manually
            </button>
          </div>
        </div>
      ) : activeResort ? (
        <>
          {/* Top Resort Tabs */}
          <div className="bg-white rounded-xl p-2 shadow-sm border border-gray-100 flex items-center gap-2 overflow-x-auto">
            {resorts.map((resort, idx) => {
              const isActive = idx === activeTabIdx;
              return (
                <div
                  key={resort.tempId}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition ${
                    isActive
                      ? "bg-[#232c57] text-white shadow-sm"
                      : "bg-[#F3F6FD] text-[#1E293B] hover:bg-gray-200"
                  }`}
                  onClick={() => setActiveTabIdx(idx)}
                >
                  <Building2
                    className={`w-3.5 h-3.5 ${
                      isActive ? "text-[#F79837]" : "text-[#232c57]"
                    }`}
                  />
                  <span>{resort.name || `Resort ${idx + 1}`}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-white text-[#232c57]"
                    }`}
                  >
                    {resort.rooms.length}
                  </span>
                  {resort.saved && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-green-400" />
                  )}
                  {resorts.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeResortTab(idx);
                      }}
                      className={`ml-1 hover:text-red-400 ${
                        isActive ? "text-gray-300" : "text-gray-400"
                      }`}
                      title="Remove tab"
                    >
                      ×
                    </button>
                  )}
                </div>
              );
            })}

            <button
              type="button"
              onClick={addNewResortTab}
              className="px-3 py-2 rounded-lg text-xs font-semibold text-[#232c57] hover:bg-[#F3F6FD] flex items-center gap-1 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" /> Add Resort
            </button>
          </div>

          {/* Active Resort Details Card */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 space-y-4 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-3">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-[#F79837]" />
                <h2 className="font-heading text-lg font-bold text-[#232c57]">
                  Resort Details — {activeResort.name}
                </h2>
                {activeResort.saved && (
                  <span className="bg-green-100 text-green-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
                    Saved
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={handleSaveCurrent}
                disabled={savingCurrent || savingAll}
                className="btn-theme-accent text-xs py-2 px-4 flex items-center gap-1.5 self-start"
              >
                {savingCurrent ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                Save This Resort
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block font-semibold text-[#1E293B] mb-1">
                  Resort / Hotel Name *
                </label>
                <input
                  type="text"
                  value={activeResort.name}
                  onChange={(e) => {
                    const newName = e.target.value;
                    updateActiveResort({
                      name: newName,
                      email: `${makeSlug(newName)}@layalikerala.com`,
                    });
                  }}
                  className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#1E293B] mb-1">
                  Location
                </label>
                <input
                  type="text"
                  value={activeResort.location}
                  onChange={(e) =>
                    updateActiveResort({ location: e.target.value })
                  }
                  className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#1E293B] mb-1">
                  Star Rating
                </label>
                <select
                  value={activeResort.starRating}
                  onChange={(e) =>
                    updateActiveResort({ starRating: Number(e.target.value) })
                  }
                  className="w-full p-2.5 border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-[#232c57]"
                >
                  <option value={3}>3-Star</option>
                  <option value={4}>4-Star</option>
                  <option value={5}>5-Star Luxury</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#1E293B] mb-1">
                  Contact Phone
                </label>
                <input
                  type="text"
                  placeholder="+91 ..."
                  value={activeResort.phone}
                  onChange={(e) =>
                    updateActiveResort({ phone: e.target.value })
                  }
                  className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#F3F6FD] p-3 rounded-xl">
              <div>
                <label className="block font-semibold text-[#232c57] mb-1">
                  Partner Login Email
                </label>
                <input
                  type="email"
                  value={activeResort.email}
                  onChange={(e) =>
                    updateActiveResort({ email: e.target.value })
                  }
                  className="w-full p-2 bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#232c57] mb-1">
                  Partner Login Password
                </label>
                <input
                  type="text"
                  value={activeResort.password}
                  onChange={(e) =>
                    updateActiveResort({ password: e.target.value })
                  }
                  className="w-full p-2 bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-[#232c57]">
                    Short Description
                  </label>
                  <button
                    type="button"
                    onClick={handleGenerateResortAi}
                    disabled={generatingAi}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white hover:bg-gray-50 text-[#232c57] text-[10px] font-semibold border border-[#232c57]/20 transition disabled:opacity-50"
                  >
                    {generatingAi ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Sparkles className="w-3 h-3 text-[#F79837]" />
                    )}
                    {generatingAi ? "Writing..." : "AI Write"}
                  </button>
                </div>
                <input
                  type="text"
                  value={activeResort.description}
                  onChange={(e) =>
                    updateActiveResort({ description: e.target.value })
                  }
                  className="w-full p-2 bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                />
              </div>
            </div>
          </div>

          {/* Editable Rooms Table */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-heading text-lg font-bold text-[#232c57] flex items-center gap-2">
                  <BedDouble className="w-5 h-5 text-[#F79837]" />
                  Rooms & Nightly Rates ({activeResort.rooms.length})
                </h3>
                <p className="text-xs text-[#818090]">
                  Edit any room name, category, rate, or inventory before saving.
                </p>
              </div>
              <button
                type="button"
                onClick={addRoomRow}
                className="btn-theme-outline text-xs py-1.5 px-3 flex items-center gap-1 self-start"
              >
                <Plus className="w-3.5 h-3.5" /> Add Room Row
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F3F6FD] text-[#232c57] font-bold uppercase tracking-wider border-b border-gray-200">
                  <tr>
                    <th className="py-3 px-4 w-10">#</th>
                    <th className="py-3 px-3 min-w-[180px]">Room Name</th>
                    <th className="py-3 px-3 min-w-[140px]">Category</th>
                    <th className="py-3 px-3 min-w-[120px]">Rate / Night (₹)</th>
                    <th className="py-3 px-3 w-24">Guests</th>
                    <th className="py-3 px-3 min-w-[120px]">Bed Type</th>
                    <th className="py-3 px-3 w-24">Units</th>
                    <th className="py-3 px-3 min-w-[200px]">Description</th>
                    <th className="py-3 px-4 text-right w-14">Del</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-[#1E293B]">
                  {activeResort.rooms.map((room, rIdx) => (
                    <tr key={room.tempId} className="hover:bg-gray-50/70">
                      <td className="py-2.5 px-4 font-semibold text-[#818090]">
                        {rIdx + 1}
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="text"
                          value={room.name}
                          onChange={(e) =>
                            updateRoom(rIdx, { name: e.target.value })
                          }
                          placeholder="Room name"
                          className="w-full p-2 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <select
                          value={room.roomType}
                          onChange={(e) =>
                            updateRoom(rIdx, { roomType: e.target.value })
                          }
                          className="w-full p-2 border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-[#232c57]"
                        >
                          <option value="Standard">Standard</option>
                          <option value="Deluxe">Deluxe</option>
                          <option value="Executive Suite">Executive Suite</option>
                          <option value="Family Suite">Family Suite</option>
                          <option value="Pool Villa">Pool Villa</option>
                        </select>
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          min={0}
                          value={room.pricePerNight}
                          onChange={(e) =>
                            updateRoom(rIdx, {
                              pricePerNight: Number(e.target.value),
                            })
                          }
                          className="w-full p-2 border border-gray-200 rounded-lg font-semibold text-[#232c57] focus:outline-none focus:border-[#232c57]"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          min={1}
                          value={room.maxGuests}
                          onChange={(e) =>
                            updateRoom(rIdx, {
                              maxGuests: Number(e.target.value),
                            })
                          }
                          className="w-full p-2 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="text"
                          value={room.bedType}
                          onChange={(e) =>
                            updateRoom(rIdx, { bedType: e.target.value })
                          }
                          className="w-full p-2 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          min={0}
                          value={room.availableRooms}
                          onChange={(e) =>
                            updateRoom(rIdx, {
                              availableRooms: Number(e.target.value),
                            })
                          }
                          className="w-full p-2 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="text"
                          value={room.description}
                          onChange={(e) =>
                            updateRoom(rIdx, { description: e.target.value })
                          }
                          placeholder="Room details"
                          className="w-full p-2 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                        />
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => removeRoomRow(rIdx)}
                          className="p-1.5 text-gray-400 hover:text-red-500 rounded hover:bg-red-50 transition"
                          title="Delete row"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals Summary Bar */}
            <div className="bg-[#F3F6FD] px-6 py-4 border-t border-gray-200 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div>
                <span className="text-[#818090] block">Room Categories</span>
                <span className="font-heading text-lg font-bold text-[#232c57]">
                  {totalRoomCategories}
                </span>
              </div>
              <div>
                <span className="text-[#818090] block">Total Available Units</span>
                <span className="font-heading text-lg font-bold text-[#232c57]">
                  {totalUnits}
                </span>
              </div>
              <div>
                <span className="text-[#818090] block">Tariff Range</span>
                <span className="font-heading text-lg font-bold text-[#232c57]">
                  {rates.length > 0
                    ? `₹${minRate.toLocaleString("en-IN")} – ₹${maxRate.toLocaleString("en-IN")}`
                    : "₹0"}
                </span>
              </div>
              <div>
                <span className="text-[#818090] block">
                  Total Nightly Inventory Value
                </span>
                <span className="font-heading text-lg font-bold text-[#F79837]">
                  ₹{totalInventoryValue.toLocaleString("en-IN")}
                </span>
              </div>
            </div>
          </div>
        </>
      ) : null}

      {/* Unsaved Changes Confirmation Modal */}
      {confirmLeaveOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-gray-100 space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-amber-50 text-[#F79837] shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-heading text-lg font-bold text-[#232c57]">
                  Leave without saving?
                </h3>
                <p className="text-xs text-[#818090] mt-1 leading-relaxed">
                  You have unsaved hotel/resort details in this editor. If you close or leave now, your unsaved changes will be discarded.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmLeaveOpen(false)}
                className="btn-theme-outline text-xs py-2 px-4"
              >
                Stay on Page
              </button>
              <button
                type="button"
                onClick={confirmLeaveAndDiscard}
                className="bg-red-600 hover:bg-red-700 text-white font-semibold text-xs py-2 px-4 rounded-lg transition"
              >
                Leave & Discard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
