"use client";

import React, { useState } from "react";
import {
  Sparkles,
  Loader2,
  Calendar,
  Users,
  Wallet,
  Compass,
  MessageCircle,
  MapPin,
} from "lucide-react";
import { getWhatsAppUrl } from "@/lib/whatsapp";

interface DayPlan {
  day: number;
  place: string;
  plan: string;
}

interface TripPlan {
  title: string;
  summary: string;
  estimatedPricePerPerson?: string;
  itinerary: DayPlan[];
}

export default function MiniTripPlanner({
  whatsappNumber,
}: {
  whatsappNumber?: string | null;
}) {
  const [days, setDays] = useState(4);
  const [travellers, setTravellers] = useState(2);
  const [budget, setBudget] = useState("Premium 4-Star");
  const [interest, setInterest] = useState("Family & Nature");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [plan, setPlan] = useState<TripPlan | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/ai/trip-planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ days, travellers, budget, interest }),
      });
      const data = await res.json();
      if (res.ok && data.plan) {
        setPlan(data.plan);
      } else {
        setError(data.error || "Could not generate trip plan.");
      }
    } catch {
      setError("Network error while planning your trip.");
    } finally {
      setLoading(false);
    }
  };

  const whatsappMessage = plan
    ? [
        `Hello Layali Kerala! I generated this custom trip plan on your website:`,
        `*${plan.title}*`,
        `Travellers: ${travellers} | Days: ${days} | Tier: ${budget} | Style: ${interest}`,
        ...plan.itinerary.map((d) => `Day ${d.day} (${d.place}): ${d.plan}`),
        `Please share your best quotation!`,
      ].join("\n")
    : "";

  return (
    <section className="py-16 bg-[#F3F6FD] border-y border-gray-200/70">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="section-tag">Instant AI Itinerary</span>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#232c57] mt-2">
            Plan Your Custom Kerala Trip in Seconds
          </h2>
          <p className="text-xs sm:text-sm text-[#818090] mt-2">
            Choose your days, travellers, and style — our AI builds a personalized Kerala route you can send directly to our team on WhatsApp.
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 sm:p-8">
          <form
            onSubmit={handleGenerate}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end text-xs"
          >
            <div>
              <label className="block font-semibold text-[#232c57] mb-1.5 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-[#F79837]" /> Days
              </label>
              <select
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
                className="w-full p-2.5 border border-gray-200 rounded-lg bg-white text-[#1E293B] focus:outline-none focus:border-[#232c57]"
              >
                {[2, 3, 4, 5, 6, 7, 8, 10].map((d) => (
                  <option key={d} value={d}>
                    {d} Days / {d - 1} Nights
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-[#232c57] mb-1.5 flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-[#F79837]" /> Travellers
              </label>
              <input
                type="number"
                min={1}
                max={25}
                value={travellers}
                onChange={(e) => setTravellers(Number(e.target.value))}
                className="w-full p-2.5 border border-gray-200 rounded-lg text-[#1E293B] focus:outline-none focus:border-[#232c57]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#232c57] mb-1.5 flex items-center gap-1">
                <Wallet className="w-3.5 h-3.5 text-[#F79837]" /> Stay Tier
              </label>
              <select
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="w-full p-2.5 border border-gray-200 rounded-lg bg-white text-[#1E293B] focus:outline-none focus:border-[#232c57]"
              >
                <option value="Comfort 3-Star">Comfort 3-Star</option>
                <option value="Premium 4-Star">Premium 4-Star</option>
                <option value="Luxury 5-Star & Pool Villa">
                  Luxury 5-Star &amp; Pool Villa
                </option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-[#232c57] mb-1.5 flex items-center gap-1">
                <Compass className="w-3.5 h-3.5 text-[#F79837]" /> Trip Style
              </label>
              <select
                value={interest}
                onChange={(e) => setInterest(e.target.value)}
                className="w-full p-2.5 border border-gray-200 rounded-lg bg-white text-[#1E293B] focus:outline-none focus:border-[#232c57]"
              >
                <option value="Family & Nature">Family &amp; Nature</option>
                <option value="Honeymoon & Romantic">Honeymoon &amp; Romantic</option>
                <option value="Backwaters & Houseboat">
                  Backwaters &amp; Houseboat
                </option>
                <option value="Luxury & Hill Stations">
                  Luxury &amp; Hill Stations
                </option>
                <option value="Ayurveda & Medical Wellness">
                  Ayurveda &amp; Medical
                </option>
              </select>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-theme w-full py-2.5 px-4 flex items-center justify-center gap-1.5"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Planning...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-[#F79837]" /> Plan My Trip
                </>
              )}
            </button>
          </form>

          {error && (
            <div className="mt-4 p-3 bg-red-50 text-red-600 rounded-lg text-xs">
              {error}
            </div>
          )}

          {plan && (
            <div className="mt-6 pt-6 border-t border-gray-100 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-heading text-xl font-bold text-[#232c57]">
                    {plan.title}
                  </h3>
                  <p className="text-xs text-[#818090] mt-1">{plan.summary}</p>
                </div>
                {plan.estimatedPricePerPerson && (
                  <div className="bg-[#F3F6FD] px-4 py-2 rounded-xl text-right shrink-0">
                    <span className="text-[10px] text-[#818090] uppercase font-bold block">
                      Est. Per Person
                    </span>
                    <span className="font-heading text-base font-bold text-[#F79837]">
                      {plan.estimatedPricePerPerson}
                    </span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {plan.itinerary.map((d) => (
                  <div
                    key={d.day}
                    className="p-3.5 rounded-xl bg-[#F8FAFC] border border-gray-100 text-xs space-y-1"
                  >
                    <div className="font-bold text-[#232c57] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#F79837]" />
                      Day {d.day}: {d.place}
                    </div>
                    <p className="text-[#475569] leading-relaxed">{d.plan}</p>
                  </div>
                ))}
              </div>

              <div className="flex justify-end pt-2">
                <a
                  href={getWhatsAppUrl(whatsappNumber, whatsappMessage)}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-theme-accent text-xs py-2.5 px-5 inline-flex items-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  Send This Plan on WhatsApp
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
