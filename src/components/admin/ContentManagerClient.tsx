"use client";

import React, { useState } from "react";
import { Save, CheckCircle, Loader2, Star, Plus, Trash2 } from "lucide-react";
import { CustomerReview, parseReviewsJson } from "@/lib/reviews";

export default function ContentManagerClient({
  initialSettings,
}: {
  initialSettings: Record<string, string>;
}) {
  const [settings, setSettings] = useState(initialSettings);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [reviews, setReviews] = useState<CustomerReview[]>(() =>
    parseReviewsJson(initialSettings.customer_reviews)
  );
  const [revName, setRevName] = useState("");
  const [revLocation, setRevLocation] = useState("");
  const [revRating, setRevRating] = useState(5);
  const [revQuoteEn, setRevQuoteEn] = useState("");
  const [revQuoteAr, setRevQuoteAr] = useState("");
  const [savingReview, setSavingReview] = useState(false);

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revName.trim() || !revQuoteEn.trim()) return;
    setSavingReview(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: revName,
          location: revLocation,
          rating: revRating,
          quoteEn: revQuoteEn,
          quoteAr: revQuoteAr,
        }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.reviews)) {
        setReviews(data.reviews);
        setRevName("");
        setRevLocation("");
        setRevRating(5);
        setRevQuoteEn("");
        setRevQuoteAr("");
      } else {
        setErrorMsg(data.error || "Failed to add review");
      }
    } catch {
      setErrorMsg("Network error while adding review.");
    } finally {
      setSavingReview(false);
    }
  };

  const handleDeleteReview = async (id: string) => {
    try {
      const res = await fetch(`/api/reviews?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.reviews)) {
        setReviews(data.reviews);
      }
    } catch {
      // Ignore
    }
  };

  const handleChange = (key: string, value: string) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccess(false);
    setErrorMsg("");

    try {
      // Exclude fixed platform settings from admin edits
      const { whatsapp, google_review, google_map_embed, ...editableSettings } = settings;
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editableSettings),
      });

      if (res.ok) {
        setSuccess(true);
        setTimeout(() => setSuccess(false), 4000);
      } else {
        const data = await res.json();
        setErrorMsg(data.error || "Failed to update settings");
      }
    } catch (e) {
      setErrorMsg("Network error.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#232c57]">
          Website Content & Agency Information
        </h1>
        <p className="text-xs text-[#818090] mt-1">
          Update phone numbers, WhatsApp, office address, About Us copy, vision, mission, and social media handles without touching the code.
        </p>
      </div>

      {success && (
        <div className="p-4 bg-green-50 border border-green-200 text-green-700 rounded-xl text-xs flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-green-600" />
          <span>Website content updated successfully! Public pages are automatically updated.</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Contact Information */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 space-y-4">
          <h2 className="font-heading font-bold text-lg text-[#232c57] border-b border-gray-100 pb-2">
            Contact & Office Details
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-[#1E293B] mb-1">
                Display Phone Number
              </label>
              <input
                type="text"
                value={settings.phone || "+91 9605 695 729"}
                onChange={(e) => handleChange("phone", e.target.value)}
                className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#1E293B] mb-1">
                WhatsApp Number (Optional)
              </label>
              <input
                type="text"
                placeholder="+91 9605 695 729 (Default)"
                value={settings.whatsapp_number || ""}
                onChange={(e) => handleChange("whatsapp_number", e.target.value)}
                className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
              />
              <span className="text-[10px] text-[#818090] mt-1 block">
                Leave empty to use default (+91 9605 695 729).
              </span>
            </div>

            <div>
              <label className="block font-semibold text-[#1E293B] mb-1">
                Official Agency Email
              </label>
              <input
                type="email"
                value={settings.email || "info@layalikerala.com"}
                onChange={(e) => handleChange("email", e.target.value)}
                className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
              />
            </div>
          </div>

          <div className="text-xs">
            <label className="block font-semibold text-[#1E293B] mb-1">
              Office Physical Address
            </label>
            <input
              type="text"
              value={settings.address || "Al Hazmi Tower, Pattambi Road, Perinthalmanna, Kerala - 679322, India"}
              onChange={(e) => handleChange("address", e.target.value)}
              className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
            />
          </div>
        </div>

        {/* Company About Us & Vision / Mission */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 space-y-4">
          <h2 className="font-heading font-bold text-lg text-[#232c57] border-b border-gray-100 pb-2">
            Company Profile, Vision & Mission
          </h2>

          <div className="text-xs space-y-1">
            <label className="block font-semibold text-[#1E293B] mb-1">
              About Us Introduction Paragraph
            </label>
            <textarea
              rows={4}
              value={settings.about_intro || ""}
              onChange={(e) => handleChange("about_intro", e.target.value)}
              className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-[#1E293B] mb-1">
                Company Vision Statement
              </label>
              <textarea
                rows={4}
                value={settings.vision || ""}
                onChange={(e) => handleChange("vision", e.target.value)}
                className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#1E293B] mb-1">
                Company Mission Statement
              </label>
              <textarea
                rows={4}
                value={settings.mission || ""}
                onChange={(e) => handleChange("mission", e.target.value)}
                className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
              />
            </div>
          </div>
        </div>

        {/* Social Media Links */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 space-y-4">
          <h2 className="font-heading font-bold text-lg text-[#232c57] border-b border-gray-100 pb-2">
            Social Media Channels
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-[#1E293B] mb-1">
                Facebook Page URL
              </label>
              <input
                type="text"
                value={settings.facebook || "https://www.facebook.com/layalikerala/"}
                onChange={(e) => handleChange("facebook", e.target.value)}
                className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#1E293B] mb-1">
                Instagram Profile URL
              </label>
              <input
                type="text"
                value={settings.instagram || "https://www.instagram.com/layali_kerala_official/"}
                onChange={(e) => handleChange("instagram", e.target.value)}
                className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#1E293B] mb-1">
                YouTube Channel URL
              </label>
              <input
                type="text"
                value={settings.youtube || "https://www.youtube.com/channel/UCL7s3lsYUWdUbpd5HgSP_-Q"}
                onChange={(e) => handleChange("youtube", e.target.value)}
                className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
              />
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="btn-theme text-xs py-2.5 px-6 flex items-center gap-2"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Saving Changes...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" /> Save Website Content
              </>
            )}
          </button>
        </div>
      </form>

      {/* Customer Reviews Manager */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 space-y-5">
        <div className="border-b border-gray-100 pb-3">
          <h2 className="font-heading font-bold text-lg text-[#232c57] flex items-center gap-2">
            <Star className="w-5 h-5 text-[#F79837]" />
            Guest Reviews & Testimonials ({reviews.length})
          </h2>
          <p className="text-xs text-[#818090] mt-0.5">
            Add verified customer reviews to display on the homepage.
          </p>
        </div>

        <form onSubmit={handleAddReview} className="bg-[#F3F6FD] p-4 rounded-xl space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              placeholder="Guest Name * (e.g. Ahmed Al-Harthi)"
              value={revName}
              onChange={(e) => setRevName(e.target.value)}
              className="p-2.5 bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
            />
            <input
              type="text"
              placeholder="City / Country (e.g. Muscat, Oman)"
              value={revLocation}
              onChange={(e) => setRevLocation(e.target.value)}
              className="p-2.5 bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
            />
            <select
              value={revRating}
              onChange={(e) => setRevRating(Number(e.target.value))}
              className="p-2.5 bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
            >
              <option value={5}>★★★★★ (5 Stars)</option>
              <option value={4}>★★★★☆ (4 Stars)</option>
              <option value={3}>★★★☆☆ (3 Stars)</option>
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <textarea
              rows={2}
              required
              placeholder="Review in English *"
              value={revQuoteEn}
              onChange={(e) => setRevQuoteEn(e.target.value)}
              className="p-2.5 bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
            />
            <textarea
              rows={2}
              placeholder="Review in Arabic (optional)"
              value={revQuoteAr}
              onChange={(e) => setRevQuoteAr(e.target.value)}
              className="p-2.5 bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingReview}
              className="btn-theme text-xs py-2 px-4 flex items-center gap-1.5"
            >
              {savingReview ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
              Add Guest Review
            </button>
          </div>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="p-4 rounded-xl border border-gray-100 bg-gray-50/50 flex items-start justify-between gap-3 text-xs"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[#232c57]">{rev.name}</span>
                  <span className="text-[#F79837]">
                    {"★".repeat(rev.rating || 5)}
                  </span>
                </div>
                <div className="text-[11px] text-[#818090]">{rev.location}</div>
                <p className="text-[#1E293B] italic">&ldquo;{rev.quoteEn}&rdquo;</p>
              </div>
              <button
                type="button"
                onClick={() => handleDeleteReview(rev.id)}
                className="p-1.5 text-gray-400 hover:text-red-500 rounded hover:bg-red-50 transition shrink-0"
                title="Delete review"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
