"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Compass,
  FileSpreadsheet,
  Loader2,
  MapPin,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import {
  DESTINATION_IMPORT_STORAGE_KEY,
  ImportedDestination,
  KERALA_LOCATION_PRESETS,
  createBlankDestination,
  makeDestinationSlug,
} from "@/lib/destinationImport";

export default function DestinationImportClient() {
  const router = useRouter();
  const [destinations, setDestinations] = useState<ImportedDestination[]>([]);
  const [activeTabIdx, setActiveTabIdx] = useState(0);
  const [loaded, setLoaded] = useState(false);

  const [analyzing, setAnalyzing] = useState(false);
  const [generatingAi, setGeneratingAi] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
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
        setDestinations([createBlankDestination(0)]);
        setActiveTabIdx(0);
        setLoaded(true);
        return;
      }

      const raw = sessionStorage.getItem(DESTINATION_IMPORT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setDestinations(parsed);
        }
      }
    } catch {
      // Ignore invalid storage
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      sessionStorage.setItem(
        DESTINATION_IMPORT_STORAGE_KEY,
        JSON.stringify(destinations)
      );
    } catch {
      // Ignore quota errors
    }
  }, [destinations, loaded]);

  const hasUnsavedChanges = destinations.some((d) => !d.saved);

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedChanges]);

  useEffect(() => {
    if (!hasUnsavedChanges) {
      guardPushedRef.current = false;
      return;
    }
    if (!guardPushedRef.current) {
      window.history.pushState(
        { destImportGuard: true },
        "",
        window.location.href
      );
      guardPushedRef.current = true;
    }
    const handlePopState = () => {
      if (hasUnsavedChanges) {
        window.history.pushState(
          { destImportGuard: true },
          "",
          window.location.href
        );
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
    router.push("/admin/destinations");
  };

  const confirmLeaveAndDiscard = () => {
    try {
      sessionStorage.removeItem(DESTINATION_IMPORT_STORAGE_KEY);
    } catch {
      // Ignore
    }
    setConfirmLeaveOpen(false);
    router.push("/admin/destinations");
  };

  const activeDest = destinations[activeTabIdx] || null;

  const updateActiveDest = (patch: Partial<ImportedDestination>) => {
    setDestinations((prev) =>
      prev.map((d, idx) => (idx === activeTabIdx ? { ...d, ...patch } : d))
    );
  };

  const attractionList = activeDest
    ? activeDest.touristAttractions
        .split("\n")
        .map((s) => s.trim())
        .filter((s, idx, arr) => s.length > 0 || idx === arr.length - 1)
    : [];

  const updateAttractionItem = (itemIdx: number, value: string) => {
    if (!activeDest) return;
    const lines = activeDest.touristAttractions
      ? activeDest.touristAttractions.split("\n")
      : [];
    lines[itemIdx] = value;
    updateActiveDest({ touristAttractions: lines.join("\n") });
  };

  const addAttractionItem = () => {
    if (!activeDest) return;
    const lines = activeDest.touristAttractions
      ? activeDest.touristAttractions.split("\n").filter((s) => s.trim())
      : [];
    lines.push("");
    updateActiveDest({ touristAttractions: lines.join("\n") });
  };

  const removeAttractionItem = (itemIdx: number) => {
    if (!activeDest) return;
    const lines = activeDest.touristAttractions
      .split("\n")
      .filter((_, idx) => idx !== itemIdx);
    updateActiveDest({ touristAttractions: lines.join("\n") });
  };

  const handleAddDestTab = () => {
    const nextIdx = destinations.length;
    setDestinations((prev) => [...prev, createBlankDestination(nextIdx)]);
    setActiveTabIdx(nextIdx);
    setErrorMsg(null);
    setStatusMsg(null);
  };

  const removeDestTab = (idx: number) => {
    setDestinations((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      if (activeTabIdx >= next.length) {
        setActiveTabIdx(Math.max(0, next.length - 1));
      }
      return next;
    });
  };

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

      const res = await fetch("/api/destinations/analyze", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (
        res.ok &&
        Array.isArray(data.destinations) &&
        data.destinations.length > 0
      ) {
        setDestinations(data.destinations);
        setActiveTabIdx(0);
        setIsManualMode(false);
        setStatusMsg(
          `Extracted ${data.destinations.length} ${
            data.destinations.length === 1 ? "destination" : "destinations"
          } from "${data.fileName}". Review and edit in tabs before saving.`
        );
      } else {
        setErrorMsg(
          data.error ||
            "Unmatched document: Could not extract destination details from this file."
        );
      }
    } catch {
      setErrorMsg("Network error while analyzing document.");
    } finally {
      setAnalyzing(false);
      e.target.value = "";
    }
  };

  const handleGenerateAi = async (overrideLocation?: string) => {
    if (!activeDest) return;
    const loc = (overrideLocation ?? activeDest.location).trim();
    const nm = activeDest.name.trim();
    if (!nm && !loc) {
      setErrorMsg(
        "Please pick a Location or enter a Destination Name first."
      );
      return;
    }

    setGeneratingAi(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "destination",
          name: nm || loc.split(",")[0].trim(),
          location: loc,
        }),
      });
      const json = await res.json();
      if (res.ok && json.data) {
        updateActiveDest({
          name: activeDest.name.trim() || json.data.name || loc.split(",")[0].trim(),
          location: loc || json.data.location || activeDest.location,
          description: json.data.description || activeDest.description,
          touristAttractions:
            json.data.touristAttractions || activeDest.touristAttractions,
          bestTimeToVisit:
            json.data.bestTimeToVisit || activeDest.bestTimeToVisit,
        });
      } else {
        setErrorMsg(json.error || "Failed to generate destination details.");
      }
    } catch {
      setErrorMsg("Network error while generating AI content.");
    } finally {
      setGeneratingAi(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    setErrorMsg(null);
    try {
      const payload = new FormData();
      payload.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: payload });
      const data = await res.json();
      if (res.ok && data.url) {
        updateActiveDest({ coverImage: data.url });
      } else {
        setErrorMsg(data.error || "Failed to upload cover image.");
      }
    } catch {
      setErrorMsg("Network error while uploading cover image.");
    } finally {
      setUploadingImg(false);
      e.target.value = "";
    }
  };

  const saveOneDestination = async (
    dest: ImportedDestination
  ): Promise<boolean> => {
    const finalName =
      dest.name.trim() || dest.location.split(",")[0].trim();
    if (!finalName) {
      setErrorMsg("Please enter a Destination Name before saving.");
      return false;
    }
    const finalDesc =
      dest.description.trim() ||
      `Explore the scenic beauty and top attractions of ${finalName}, ${dest.location}.`;

    const res = await fetch("/api/destinations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: finalName,
        slug: makeDestinationSlug(finalName),
        location: dest.location.trim() || "Kerala",
        description: finalDesc,
        touristAttractions: dest.touristAttractions
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean)
          .join("\n"),
        bestTimeToVisit: dest.bestTimeToVisit.trim() || "September to March",
        coverImage: dest.coverImage || "/assets/img/3.jpg",
        featured: dest.featured,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || `Failed to save ${finalName}`);
    }
    return true;
  };

  const handleSaveCurrent = async () => {
    if (!activeDest) return;
    setSavingCurrent(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const ok = await saveOneDestination(activeDest);
      if (ok) {
        updateActiveDest({ saved: true });
        setStatusMsg(
          `"${activeDest.name || activeDest.location}" saved to database!`
        );
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to save destination.");
    } finally {
      setSavingCurrent(false);
    }
  };

  const handleSaveAll = async () => {
    if (destinations.length === 0) return;
    setSavingAll(true);
    setErrorMsg(null);
    setStatusMsg(null);
    let savedCount = 0;

    try {
      const updated = [...destinations];
      for (let i = 0; i < updated.length; i++) {
        if (updated[i].saved) {
          savedCount++;
          continue;
        }
        const ok = await saveOneDestination(updated[i]);
        if (ok) {
          updated[i] = { ...updated[i], saved: true };
          savedCount++;
        }
      }
      setDestinations(updated);
      setStatusMsg(
        `Saved ${savedCount} of ${updated.length} destinations to database!`
      );
      setTimeout(() => {
        try {
          sessionStorage.removeItem(DESTINATION_IMPORT_STORAGE_KEY);
        } catch {
          // Ignore
        }
        router.push("/admin/destinations");
      }, 1200);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed while saving destinations.");
    } finally {
      setSavingAll(false);
    }
  };

  const validAttractionCount = activeDest
    ? activeDest.touristAttractions
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean).length
    : 0;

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
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Destinations
          </button>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#232c57]">
            {isManualMode
              ? "Add Destinations & Attractions"
              : "Import Destinations from Document"}
          </h1>
          <p className="text-xs text-[#818090] mt-1">
            Pick a location to auto-generate descriptions & attractions with AI, or upload a travel guide PDF/Excel. Edit anything freely before saving.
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

          {destinations.length > 0 && (
            <button
              type="button"
              onClick={handleSaveAll}
              disabled={savingAll || savingCurrent}
              className="btn-theme text-xs py-2 px-4 flex items-center gap-1.5"
            >
              {savingAll ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              Save All Destinations ({destinations.length})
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

      {loaded && destinations.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-gray-100 space-y-4">
          <FileSpreadsheet className="w-12 h-12 text-gray-300 mx-auto" />
          <h2 className="font-heading text-xl font-bold text-[#232c57]">
            Upload a Destination Guide or Add Manually
          </h2>
          <p className="text-xs text-[#818090] max-w-md mx-auto">
            Upload a PDF/Excel travel guide for AI extraction, or start adding destinations manually in tabs with AI-powered descriptions & attraction lists.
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
              onClick={handleAddDestTab}
              className="btn-theme-outline text-xs inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4 text-[#F79837]" /> Add Destination Manually
            </button>
          </div>
        </div>
      ) : activeDest ? (
        <>
          {/* Top Destination Tabs */}
          <div className="bg-white rounded-xl p-2 shadow-sm border border-gray-100 flex items-center gap-2 overflow-x-auto">
            {destinations.map((dest, idx) => {
              const isActive = idx === activeTabIdx;
              const label =
                dest.name.trim() ||
                dest.location.split(",")[0].trim() ||
                `Destination ${idx + 1}`;
              return (
                <div
                  key={dest.tempId}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition ${
                    isActive
                      ? "bg-[#232c57] text-white shadow-sm"
                      : "bg-[#F3F6FD] text-[#1E293B] hover:bg-gray-200"
                  }`}
                  onClick={() => setActiveTabIdx(idx)}
                >
                  <MapPin
                    className={`w-3.5 h-3.5 ${
                      isActive ? "text-[#F79837]" : "text-[#232c57]"
                    }`}
                  />
                  <span>{label}</span>
                  {dest.saved && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-green-400" />
                  )}
                  {destinations.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeDestTab(idx);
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
              onClick={handleAddDestTab}
              className="px-3 py-2 rounded-lg text-xs font-semibold text-[#232c57] hover:bg-[#F3F6FD] flex items-center gap-1 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" /> Add Destination
            </button>
          </div>

          {/* Active Destination Card */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-xl bg-[#F3F6FD] text-[#232c57]">
                  <Compass className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-heading text-lg font-bold text-[#232c57]">
                    {activeDest.name || `Destination ${activeTabIdx + 1}`}
                  </h2>
                  <p className="text-xs text-[#818090]">
                    Pick a location, click &ldquo;Describe with AI&rdquo; to auto-fill details, and customize any item below.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSaveCurrent}
                disabled={savingCurrent || savingAll || activeDest.saved}
                className={`text-xs py-2 px-4 rounded-lg font-semibold flex items-center gap-1.5 transition self-start ${
                  activeDest.saved
                    ? "bg-green-100 text-green-700 cursor-default"
                    : "btn-theme-accent"
                }`}
              >
                {savingCurrent ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : activeDest.saved ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                {activeDest.saved ? "Saved" : "Save This Destination"}
              </button>
            </div>

            {/* Location Picker + Name + AI Describe Bar */}
            <div className="bg-[#F3F6FD] p-4 rounded-xl border border-gray-100 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs items-end">
                <div>
                  <label className="block font-semibold text-[#232c57] mb-1">
                    Quick Location Picker
                  </label>
                  <select
                    value={
                      KERALA_LOCATION_PRESETS.includes(activeDest.location)
                        ? activeDest.location
                        : ""
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!val) return;
                      const shortName = val.split(",")[0].split("(")[0].trim();
                      updateActiveDest({
                        location: val,
                        name: activeDest.name.trim() ? activeDest.name : shortName,
                      });
                    }}
                    className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                  >
                    <option value="">-- Choose Kerala Location --</option>
                    {KERALA_LOCATION_PRESETS.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#232c57] mb-1">
                    Location / Region *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Munnar, Idukki"
                    value={activeDest.location}
                    onChange={(e) =>
                      updateActiveDest({ location: e.target.value })
                    }
                    className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#232c57] mb-1">
                    Destination Name *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Munnar"
                    value={activeDest.name}
                    onChange={(e) =>
                      updateActiveDest({ name: e.target.value })
                    }
                    className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                  />
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => handleGenerateAi()}
                    disabled={generatingAi}
                    className="btn-theme w-full text-xs py-2.5 px-4 flex items-center justify-center gap-1.5"
                  >
                    {generatingAi ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-[#F79837]" />
                    )}
                    {generatingAi
                      ? "AI Describing..."
                      : "Describe & List with AI"}
                  </button>
                </div>
              </div>
            </div>

            {/* Description, Best Time, Cover Image */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="md:col-span-2">
                <label className="block font-semibold text-[#1E293B] mb-1">
                  Destination Description * (Editable)
                </label>
                <textarea
                  rows={4}
                  value={activeDest.description}
                  onChange={(e) =>
                    updateActiveDest({ description: e.target.value })
                  }
                  placeholder="Click 'Describe & List with AI' above or write your own description..."
                  className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                />
              </div>
              <div className="space-y-3">
                <div>
                  <label className="block font-semibold text-[#1E293B] mb-1">
                    Best Time to Visit
                  </label>
                  <div className="relative">
                    <Calendar className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      value={activeDest.bestTimeToVisit}
                      onChange={(e) =>
                        updateActiveDest({ bestTimeToVisit: e.target.value })
                      }
                      className="w-full pl-8 pr-2.5 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-[#1E293B] mb-1">
                    Cover Image (Cloudinary / URL)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={activeDest.coverImage}
                      onChange={(e) =>
                        updateActiveDest({ coverImage: e.target.value })
                      }
                      className="w-full p-2 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                    />
                    <label className="cursor-pointer px-3 py-2 bg-[#F3F6FD] border border-gray-200 rounded-lg font-semibold text-[#232c57] hover:bg-gray-200 shrink-0 flex items-center gap-1">
                      {uploadingImg ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5 text-[#F79837]" />
                      )}
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        disabled={uploadingImg}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
                <label className="flex items-center gap-2 font-medium cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={activeDest.featured}
                    onChange={(e) =>
                      updateActiveDest({ featured: e.target.checked })
                    }
                    className="w-4 h-4 text-[#232c57] rounded"
                  />
                  <span>Show as Featured Destination</span>
                </label>
              </div>
            </div>
          </div>

          {/* Editable Tourist Attractions & Features List */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-heading text-lg font-bold text-[#232c57] flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#F79837]" />
                  Tourist Attractions & Highlights ({validAttractionCount})
                </h3>
                <p className="text-xs text-[#818090]">
                  AI lists each attraction/feature below — edit, reorder, remove, or add your own items freely.
                </p>
              </div>
              <button
                type="button"
                onClick={addAttractionItem}
                className="btn-theme-outline text-xs py-1.5 px-3 flex items-center gap-1 self-start"
              >
                <Plus className="w-3.5 h-3.5" /> Add Attraction
              </button>
            </div>

            <div className="p-5 space-y-2.5">
              {attractionList.length === 0 ? (
                <div className="text-center py-6 text-xs text-[#818090]">
                  No attractions added yet. Click &ldquo;Describe &amp; List with AI&rdquo; or &ldquo;Add Attraction&rdquo; to populate.
                </div>
              ) : (
                attractionList.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-lg bg-[#F3F6FD] text-[#232c57] text-xs font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <input
                      type="text"
                      value={item}
                      onChange={(e) =>
                        updateAttractionItem(idx, e.target.value)
                      }
                      placeholder="e.g. Eravikulam National Park"
                      className="w-full p-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                    />
                    <button
                      type="button"
                      onClick={() => removeAttractionItem(idx)}
                      className="p-1.5 text-gray-400 hover:text-red-500 rounded hover:bg-red-50 transition"
                      title="Remove attraction"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Summary Bar */}
            <div className="bg-[#F3F6FD] px-6 py-4 border-t border-gray-200 grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <span className="text-[#818090] block">Location</span>
                <span className="font-heading text-base font-bold text-[#232c57]">
                  {activeDest.location || "Kerala"}
                </span>
              </div>
              <div>
                <span className="text-[#818090] block">Best Season</span>
                <span className="font-heading text-base font-bold text-[#232c57]">
                  {activeDest.bestTimeToVisit || "Year-round"}
                </span>
              </div>
              <div>
                <span className="text-[#818090] block">
                  Listed Attractions
                </span>
                <span className="font-heading text-base font-bold text-[#F79837]">
                  {validAttractionCount} Places / Features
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
                  You have unsaved destination(s) in this editor. If you leave now, your unsaved changes will be discarded.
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
