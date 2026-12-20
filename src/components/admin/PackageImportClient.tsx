"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  FileSpreadsheet,
  Loader2,
  Package,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import {
  ImportedItinerary,
  ImportedPackage,
  PACKAGE_IMPORT_STORAGE_KEY,
  createBlankPackage,
  makePackageSlug,
} from "@/lib/packageImport";

export default function PackageImportClient() {
  const router = useRouter();
  const [packages, setPackages] = useState<ImportedPackage[]>([]);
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
        setPackages([createBlankPackage(0)]);
        setActiveTabIdx(0);
        setLoaded(true);
        return;
      }

      const raw = sessionStorage.getItem(PACKAGE_IMPORT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setPackages(parsed);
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
        PACKAGE_IMPORT_STORAGE_KEY,
        JSON.stringify(packages)
      );
    } catch {
      // Ignore quota errors
    }
  }, [packages, loaded]);

  const hasUnsavedChanges = packages.some((p) => !p.saved);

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
        { packageImportGuard: true },
        "",
        window.location.href
      );
      guardPushedRef.current = true;
    }
    const handlePopState = () => {
      if (hasUnsavedChanges) {
        window.history.pushState(
          { packageImportGuard: true },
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
    router.push("/admin/packages");
  };

  const confirmLeaveAndDiscard = () => {
    try {
      sessionStorage.removeItem(PACKAGE_IMPORT_STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
    setConfirmLeaveOpen(false);
    router.push("/admin/packages");
  };

  const activePkg = packages[activeTabIdx] || null;

  const updateActivePkg = (patch: Partial<ImportedPackage>) => {
    setPackages((prev) =>
      prev.map((p, idx) => (idx === activeTabIdx ? { ...p, ...patch } : p))
    );
  };

  const updateItineraryRow = (
    dayIdx: number,
    patch: Partial<ImportedItinerary>
  ) => {
    if (!activePkg) return;
    const updated = activePkg.itineraries.map((d, i) =>
      i === dayIdx ? { ...d, ...patch } : d
    );
    updateActivePkg({ itineraries: updated });
  };

  const addItineraryRow = () => {
    if (!activePkg) return;
    const nextDay = activePkg.itineraries.length + 1;
    const newRow: ImportedItinerary = {
      tempId: `day_${Date.now()}_${nextDay}`,
      dayNumber: nextDay,
      title: `Day ${nextDay} Sightseeing`,
      description: "",
      meals: "Breakfast",
    };
    updateActivePkg({ itineraries: [...activePkg.itineraries, newRow] });
  };

  const removeItineraryRow = (dayIdx: number) => {
    if (!activePkg) return;
    const filtered = activePkg.itineraries
      .filter((_, i) => i !== dayIdx)
      .map((d, idx) => ({ ...d, dayNumber: idx + 1 }));
    updateActivePkg({ itineraries: filtered });
  };

  const handleAddPackageTab = () => {
    const nextIdx = packages.length;
    setPackages((prev) => [...prev, createBlankPackage(nextIdx)]);
    setActiveTabIdx(nextIdx);
    setErrorMsg(null);
    setStatusMsg(null);
  };

  const removePackageTab = (idx: number) => {
    setPackages((prev) => {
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

      const res = await fetch("/api/packages/analyze", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.packages) && data.packages.length > 0) {
        setPackages(data.packages);
        setActiveTabIdx(0);
        setIsManualMode(false);
        setStatusMsg(
          `Extracted ${data.packages.length} ${
            data.packages.length === 1 ? "package" : "packages"
          } from "${data.fileName}". Review and edit in tabs before saving.`
        );
      } else {
        setErrorMsg(
          data.error ||
            "Unmatched document: Could not extract tour package details from this file."
        );
      }
    } catch {
      setErrorMsg("Network error while analyzing document.");
    } finally {
      setAnalyzing(false);
      e.target.value = "";
    }
  };

  const handleGenerateAi = async () => {
    if (!activePkg?.title.trim()) {
      setErrorMsg("Please enter a Package Title before generating with AI.");
      return;
    }
    setGeneratingAi(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "package",
          title: activePkg.title,
          destinationName: activePkg.destinationName,
          category: activePkg.category,
          durationDays: activePkg.durationDays,
          durationNights: activePkg.durationNights,
        }),
      });
      const json = await res.json();
      if (res.ok && json.data) {
        updateActivePkg({
          overview: json.data.overview || activePkg.overview,
          inclusions: json.data.inclusions || activePkg.inclusions,
          exclusions: json.data.exclusions || activePkg.exclusions,
          accommodation: json.data.accommodation || activePkg.accommodation,
        });
      } else {
        setErrorMsg(json.error || "Failed to generate content with AI.");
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
        updateActivePkg({ coverImage: data.url });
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

  const saveOnePackage = async (pkg: ImportedPackage): Promise<boolean> => {
    if (!pkg.title.trim()) {
      setErrorMsg("Please enter a Package Title before saving.");
      return false;
    }
    const overviewText =
      pkg.overview.trim() ||
      `${pkg.durationDays} Days / ${pkg.durationNights} Nights tour package covering ${pkg.destinationName}.`;

    const res = await fetch("/api/packages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: pkg.title.trim(),
        slug: makePackageSlug(pkg.title),
        overview: overviewText,
        price: Number(pkg.price) || 0,
        durationDays: Number(pkg.durationDays) || 1,
        durationNights: Number(pkg.durationNights) || 0,
        destinationName: pkg.destinationName.trim() || "Kerala",
        category: pkg.category || "Popular",
        inclusions: pkg.inclusions,
        exclusions: pkg.exclusions,
        accommodation: pkg.accommodation,
        coverImage: pkg.coverImage || "/assets/img/1.jpg",
        featured: pkg.featured,
        active: pkg.active,
        itineraries: pkg.itineraries,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || `Failed to save ${pkg.title}`);
    }
    return true;
  };

  const handleSaveCurrent = async () => {
    if (!activePkg) return;
    setSavingCurrent(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const ok = await saveOnePackage(activePkg);
      if (ok) {
        updateActivePkg({ saved: true });
        setStatusMsg(`"${activePkg.title}" saved to database successfully!`);
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to save package.");
    } finally {
      setSavingCurrent(false);
    }
  };

  const handleSaveAll = async () => {
    if (packages.length === 0) return;
    setSavingAll(true);
    setErrorMsg(null);
    setStatusMsg(null);
    let savedCount = 0;

    try {
      const updated = [...packages];
      for (let i = 0; i < updated.length; i++) {
        if (updated[i].saved) {
          savedCount++;
          continue;
        }
        const ok = await saveOnePackage(updated[i]);
        if (ok) {
          updated[i] = { ...updated[i], saved: true };
          savedCount++;
        }
      }
      setPackages(updated);
      setStatusMsg(
        `Saved ${savedCount} of ${updated.length} packages to database!`
      );
      setTimeout(() => {
        try {
          sessionStorage.removeItem(PACKAGE_IMPORT_STORAGE_KEY);
        } catch {
          // Ignore
        }
        router.push("/admin/packages");
      }, 1200);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed while saving packages.");
    } finally {
      setSavingAll(false);
    }
  };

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
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Tour Packages
          </button>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#232c57]">
            {isManualMode
              ? "Add Tour Packages & Itineraries"
              : "Import Tour Packages from Document"}
          </h1>
          <p className="text-xs text-[#818090] mt-1">
            Add multiple packages in tabs manually or extract them automatically from PDF / Excel using AI.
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

          {packages.length > 0 && (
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
              Save All Packages ({packages.length})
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

      {loaded && packages.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-gray-100 space-y-4">
          <FileSpreadsheet className="w-12 h-12 text-gray-300 mx-auto" />
          <h2 className="font-heading text-xl font-bold text-[#232c57]">
            Upload a Tour Brochure or Add Manually
          </h2>
          <p className="text-xs text-[#818090] max-w-md mx-auto">
            Upload a PDF, Excel (.xlsx / .xls), or CSV file containing tour packages & itineraries for AI extraction, or start adding packages manually in tabs.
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
              onClick={handleAddPackageTab}
              className="btn-theme-outline text-xs inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4 text-[#F79837]" /> Add Package Manually
            </button>
          </div>
        </div>
      ) : activePkg ? (
        <>
          {/* Top Package Tabs */}
          <div className="bg-white rounded-xl p-2 shadow-sm border border-gray-100 flex items-center gap-2 overflow-x-auto">
            {packages.map((pkg, idx) => {
              const isActive = idx === activeTabIdx;
              return (
                <div
                  key={pkg.tempId}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition ${
                    isActive
                      ? "bg-[#232c57] text-white shadow-sm"
                      : "bg-[#F3F6FD] text-[#1E293B] hover:bg-gray-200"
                  }`}
                  onClick={() => setActiveTabIdx(idx)}
                >
                  <Package
                    className={`w-3.5 h-3.5 ${
                      isActive ? "text-[#F79837]" : "text-[#232c57]"
                    }`}
                  />
                  <span>{pkg.title || `Package ${idx + 1}`}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-white text-[#232c57]"
                    }`}
                  >
                    {pkg.durationDays}D/{pkg.durationNights}N
                  </span>
                  {pkg.saved && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-green-400" />
                  )}
                  {packages.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removePackageTab(idx);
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
              onClick={handleAddPackageTab}
              className="px-3 py-2 rounded-lg text-xs font-semibold text-[#232c57] hover:bg-[#F3F6FD] flex items-center gap-1 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" /> Add Package
            </button>
          </div>

          {/* Active Package Details Card */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-xl bg-[#F3F6FD] text-[#232c57]">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-heading text-lg font-bold text-[#232c57]">
                    {activePkg.title || `Package ${activeTabIdx + 1}`}
                  </h2>
                  <p className="text-xs text-[#818090]">
                    Configure package details, pricing, cover image & day-by-day itinerary
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSaveCurrent}
                disabled={savingCurrent || savingAll || activePkg.saved}
                className={`text-xs py-2 px-4 rounded-lg font-semibold flex items-center gap-1.5 transition self-start ${
                  activePkg.saved
                    ? "bg-green-100 text-green-700 cursor-default"
                    : "btn-theme-accent"
                }`}
              >
                {savingCurrent ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : activePkg.saved ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                {activePkg.saved ? "Saved" : "Save This Package"}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 text-xs">
              <div className="md:col-span-2">
                <label className="block font-semibold text-[#1E293B] mb-1">
                  Package Title *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Magical Munnar & Alleppey"
                  value={activePkg.title}
                  onChange={(e) => updateActivePkg({ title: e.target.value })}
                  className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#1E293B] mb-1">
                  Destination *
                </label>
                <input
                  type="text"
                  value={activePkg.destinationName}
                  onChange={(e) =>
                    updateActivePkg({ destinationName: e.target.value })
                  }
                  className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#1E293B] mb-1">
                  Category
                </label>
                <select
                  value={activePkg.category}
                  onChange={(e) =>
                    updateActivePkg({ category: e.target.value })
                  }
                  className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57] bg-white"
                >
                  <option value="Popular">Popular</option>
                  <option value="Honeymoon">Honeymoon</option>
                  <option value="Family">Family</option>
                  <option value="Luxury">Luxury</option>
                  <option value="Nature">Nature</option>
                  <option value="Medical">Medical</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#1E293B] mb-1">
                  Price (₹) *
                </label>
                <input
                  type="number"
                  min={0}
                  value={activePkg.price}
                  onChange={(e) =>
                    updateActivePkg({ price: Number(e.target.value) })
                  }
                  className="w-full p-2.5 border border-gray-200 rounded-lg font-semibold text-[#232c57] focus:outline-none focus:border-[#232c57]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-[#1E293B] mb-1">
                    Days
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={activePkg.durationDays}
                    onChange={(e) =>
                      updateActivePkg({ durationDays: Number(e.target.value) })
                    }
                    className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#1E293B] mb-1">
                    Nights
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={activePkg.durationNights}
                    onChange={(e) =>
                      updateActivePkg({
                        durationNights: Number(e.target.value),
                      })
                    }
                    className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                  />
                </div>
              </div>
            </div>

            {/* Cover Image + Overview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs bg-[#F3F6FD] p-4 rounded-xl border border-gray-100">
              <div>
                <label className="block font-semibold text-[#232c57] mb-1">
                  Cover Image (Cloudinary / URL)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={activePkg.coverImage}
                    onChange={(e) =>
                      updateActivePkg({ coverImage: e.target.value })
                    }
                    className="w-full p-2 bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                  />
                  <label className="cursor-pointer px-3 py-2 bg-white border border-gray-200 rounded-lg font-semibold text-[#232c57] hover:bg-gray-50 shrink-0 flex items-center gap-1">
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
              <div className="md:col-span-2">
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-[#232c57]">
                    Package Overview *
                  </label>
                  <button
                    type="button"
                    onClick={handleGenerateAi}
                    disabled={generatingAi}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-white hover:bg-gray-50 text-[#232c57] text-[10px] font-semibold border border-[#232c57]/20 transition disabled:opacity-50"
                  >
                    {generatingAi ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Sparkles className="w-3 h-3 text-[#F79837]" />
                    )}
                    {generatingAi ? "Writing..." : "Generate with AI"}
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={activePkg.overview}
                  onChange={(e) =>
                    updateActivePkg({ overview: e.target.value })
                  }
                  placeholder="Write a brief overview or click Generate with AI..."
                  className="w-full p-2 bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                />
              </div>
            </div>

            {/* Inclusions, Exclusions, Accommodation */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-green-700 mb-1">
                  Inclusions (one per line)
                </label>
                <textarea
                  rows={3}
                  value={activePkg.inclusions}
                  onChange={(e) =>
                    updateActivePkg({ inclusions: e.target.value })
                  }
                  className="w-full p-2 border border-gray-200 rounded-lg focus:outline-none focus:border-green-600"
                />
              </div>
              <div>
                <label className="block font-semibold text-red-600 mb-1">
                  Exclusions (one per line)
                </label>
                <textarea
                  rows={3}
                  value={activePkg.exclusions}
                  onChange={(e) =>
                    updateActivePkg({ exclusions: e.target.value })
                  }
                  className="w-full p-2 border border-gray-200 rounded-lg focus:outline-none focus:border-red-600"
                />
              </div>
              <div className="space-y-3">
                <div>
                  <label className="block font-semibold text-[#1E293B] mb-1">
                    Accommodation Summary
                  </label>
                  <input
                    type="text"
                    value={activePkg.accommodation}
                    onChange={(e) =>
                      updateActivePkg({ accommodation: e.target.value })
                    }
                    className="w-full p-2 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                  />
                </div>
                <div className="flex items-center gap-5 pt-1">
                  <label className="flex items-center gap-1.5 font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activePkg.featured}
                      onChange={(e) =>
                        updateActivePkg({ featured: e.target.checked })
                      }
                      className="w-4 h-4 text-[#232c57] rounded"
                    />
                    <span>Featured</span>
                  </label>
                  <label className="flex items-center gap-1.5 font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activePkg.active}
                      onChange={(e) =>
                        updateActivePkg({ active: e.target.checked })
                      }
                      className="w-4 h-4 text-[#232c57] rounded"
                    />
                    <span>Active (Published)</span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Editable Day-by-Day Itinerary Table */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-heading text-lg font-bold text-[#232c57] flex items-center gap-2">
                  <CalendarDays className="w-5 h-5 text-[#F79837]" />
                  Day-by-Day Itinerary ({activePkg.itineraries.length} Days)
                </h3>
                <p className="text-xs text-[#818090]">
                  Add or edit daily itinerary stops, descriptions, and meals.
                </p>
              </div>
              <button
                type="button"
                onClick={addItineraryRow}
                className="btn-theme-outline text-xs py-1.5 px-3 flex items-center gap-1 self-start"
              >
                <Plus className="w-3.5 h-3.5" /> Add Day Row
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F3F6FD] text-[#232c57] border-b border-gray-200">
                    <th className="py-3 px-4 font-bold w-20">Day</th>
                    <th className="py-3 px-4 font-bold min-w-[200px]">
                      Day Title
                    </th>
                    <th className="py-3 px-4 font-bold min-w-[280px]">
                      Description / Activities
                    </th>
                    <th className="py-3 px-4 font-bold min-w-[140px]">Meals</th>
                    <th className="py-3 px-4 font-bold text-right w-16">
                      Del
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {activePkg.itineraries.map((day, dIdx) => (
                    <tr key={day.tempId} className="hover:bg-gray-50/60">
                      <td className="py-2.5 px-4 font-bold text-[#232c57]">
                        Day {day.dayNumber}
                      </td>
                      <td className="py-2.5 px-4">
                        <input
                          type="text"
                          value={day.title}
                          onChange={(e) =>
                            updateItineraryRow(dIdx, { title: e.target.value })
                          }
                          className="w-full p-2 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                        />
                      </td>
                      <td className="py-2.5 px-4">
                        <input
                          type="text"
                          value={day.description}
                          onChange={(e) =>
                            updateItineraryRow(dIdx, {
                              description: e.target.value,
                            })
                          }
                          placeholder="Sightseeing & transfer details"
                          className="w-full p-2 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                        />
                      </td>
                      <td className="py-2.5 px-4">
                        <input
                          type="text"
                          value={day.meals}
                          onChange={(e) =>
                            updateItineraryRow(dIdx, { meals: e.target.value })
                          }
                          placeholder="Breakfast, Dinner"
                          className="w-full p-2 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                        />
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => removeItineraryRow(dIdx)}
                          className="p-1.5 text-gray-400 hover:text-red-500 rounded hover:bg-red-50 transition"
                          title="Delete day"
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
                <span className="text-[#818090] block">Duration</span>
                <span className="font-heading text-lg font-bold text-[#232c57]">
                  {activePkg.durationDays}D / {activePkg.durationNights}N
                </span>
              </div>
              <div>
                <span className="text-[#818090] block">Itinerary Days</span>
                <span className="font-heading text-lg font-bold text-[#232c57]">
                  {activePkg.itineraries.length}
                </span>
              </div>
              <div>
                <span className="text-[#818090] block">Category</span>
                <span className="font-heading text-lg font-bold text-[#232c57]">
                  {activePkg.category}
                </span>
              </div>
              <div>
                <span className="text-[#818090] block">Package Price</span>
                <span className="font-heading text-lg font-bold text-[#F79837]">
                  ₹{(Number(activePkg.price) || 0).toLocaleString("en-IN")}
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
                  You have unsaved tour package(s) in this editor. If you leave now, your unsaved changes will be discarded.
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
