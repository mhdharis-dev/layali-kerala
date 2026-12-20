"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { MapPin, Clock, CheckCircle2, Search, Filter, Compass } from "lucide-react";
import EnquiryModal from "./EnquiryModal";

interface PackageItem {
  id: string;
  title: string;
  slug: string;
  overview: string;
  price: number;
  durationDays: number;
  durationNights: number;
  destinationName: string;
  category: string;
  coverImage: string | null;
  featured: boolean;
  inclusions: string | null;
}

interface PackagesCatalogProps {
  initialPackages: PackageItem[];
  allDestinations: string[];
  whatsappNumber?: string | null;
}

export default function PackagesCatalog({
  initialPackages,
  allDestinations,
  whatsappNumber,
}: PackagesCatalogProps) {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") || "All";
  const initialDestination = searchParams.get("destination") || "";

  const [category, setCategory] = useState(initialCategory);
  const [selectedDest, setSelectedDest] = useState(initialDestination);
  const [searchQuery, setSearchQuery] = useState("");
  const [budgetRange, setBudgetRange] = useState("all");
  const [durationRange, setDurationRange] = useState("all");
  const [sortBy, setSortBy] = useState("featured");
  const [activeModalPackage, setActiveModalPackage] = useState<{
    id: string;
    title: string;
  } | null>(null);

  const categories = ["All", "Honeymoon", "Family", "Luxury", "Nature", "Medical", "Popular"];

  const filteredPackages = initialPackages
    .filter((pkg) => {
      const matchesCategory =
        category === "All" ||
        pkg.category.toLowerCase() === category.toLowerCase();
      const matchesDest =
        !selectedDest ||
        pkg.destinationName.toLowerCase().includes(selectedDest.toLowerCase());
      const matchesSearch =
        !searchQuery ||
        pkg.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        pkg.overview.toLowerCase().includes(searchQuery.toLowerCase()) ||
        pkg.destinationName.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesBudget =
        budgetRange === "all" ||
        (budgetRange === "under15" && pkg.price < 15000) ||
        (budgetRange === "15to30" && pkg.price >= 15000 && pkg.price <= 30000) ||
        (budgetRange === "30to50" && pkg.price > 30000 && pkg.price <= 50000) ||
        (budgetRange === "above50" && pkg.price > 50000);

      const matchesDuration =
        durationRange === "all" ||
        (durationRange === "1to3" && pkg.durationDays <= 3) ||
        (durationRange === "4to5" &&
          pkg.durationDays >= 4 &&
          pkg.durationDays <= 5) ||
        (durationRange === "6plus" && pkg.durationDays >= 6);

      return (
        matchesCategory &&
        matchesDest &&
        matchesSearch &&
        matchesBudget &&
        matchesDuration
      );
    })
    .sort((a, b) => {
      if (sortBy === "price-asc") return a.price - b.price;
      if (sortBy === "price-desc") return b.price - a.price;
      if (sortBy === "duration-asc") return a.durationDays - b.durationDays;
      return Number(b.featured) - Number(a.featured);
    });

  return (
    <div>
      {/* Search and Filters Bar */}
      <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100 mb-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-3 items-center">
          {/* Keyword Search */}
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              placeholder="Search by package name or place..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57] text-[#1E293B]"
            />
          </div>

          {/* Destination Dropdown */}
          <div>
            <select
              value={selectedDest}
              onChange={(e) => setSelectedDest(e.target.value)}
              className="w-full py-2.5 px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57] text-[#1E293B] bg-white"
            >
              <option value="">All Destinations</option>
              {allDestinations.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          {/* Budget Range */}
          <div>
            <select
              value={budgetRange}
              onChange={(e) => setBudgetRange(e.target.value)}
              className="w-full py-2.5 px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57] text-[#1E293B] bg-white"
            >
              <option value="all">All Budgets</option>
              <option value="under15">Under ₹15,000</option>
              <option value="15to30">₹15,000 – ₹30,000</option>
              <option value="30to50">₹30,000 – ₹50,000</option>
              <option value="above50">Above ₹50,000</option>
            </select>
          </div>

          {/* Duration Range */}
          <div>
            <select
              value={durationRange}
              onChange={(e) => setDurationRange(e.target.value)}
              className="w-full py-2.5 px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57] text-[#1E293B] bg-white"
            >
              <option value="all">Any Duration</option>
              <option value="1to3">1–3 Days</option>
              <option value="4to5">4–5 Days</option>
              <option value="6plus">6+ Days</option>
            </select>
          </div>

          {/* Sort + Reset */}
          <div className="flex items-center gap-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full py-2.5 px-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57] text-[#1E293B] bg-white"
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: Low → High</option>
              <option value="price-desc">Price: High → Low</option>
              <option value="duration-asc">Duration: Short → Long</option>
            </select>
            <button
              onClick={() => {
                setCategory("All");
                setSelectedDest("");
                setSearchQuery("");
                setBudgetRange("all");
                setDurationRange("all");
                setSortBy("featured");
              }}
              className="py-2.5 px-3 text-xs font-semibold uppercase tracking-wider text-[#232c57] bg-gray-100 hover:bg-gray-200 rounded-lg transition shrink-0"
              title="Reset Filters"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Category Pills + Count */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-5 mt-4 border-t border-gray-100">
          <div className="flex items-center gap-2 overflow-x-auto">
            <span className="text-xs font-bold text-[#232c57] uppercase tracking-wider mr-2 shrink-0 flex items-center gap-1">
              <Filter className="w-3.5 h-3.5" /> Categories:
            </span>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                  category.toLowerCase() === cat.toLowerCase()
                    ? "bg-[#232c57] text-white shadow-sm"
                    : "bg-gray-100 text-[#818090] hover:bg-gray-200 hover:text-[#1E293B]"
                }`}
              >
                {cat === "All" ? "All Packages" : cat}
              </button>
            ))}
          </div>
          <span className="text-xs text-[#818090] font-medium">
            Showing {filteredPackages.length} of {initialPackages.length} packages
          </span>
        </div>
      </div>

      {/* Package Grid */}
      {filteredPackages.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border border-gray-100">
          <Compass className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <h3 className="font-heading text-xl font-bold text-[#232c57]">
            No packages match your criteria
          </h3>
          <p className="text-sm text-[#818090] mt-1 mb-6">
            Try adjusting your search terms or filters to explore other Kerala tours.
          </p>
          <button
            onClick={() => {
              setCategory("All");
              setSelectedDest("");
              setSearchQuery("");
            }}
            className="btn-theme text-xs"
          >
            Show All Packages
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredPackages.map((pkg) => (
            <div
              key={pkg.id}
              className="travel-card bg-white rounded-xl overflow-hidden border border-gray-100 shadow-sm flex flex-col justify-between"
            >
              <div>
                {/* Image */}
                <div className="relative h-60 w-full overflow-hidden">
                  <Image
                    src={pkg.coverImage || "/assets/img/1.jpg"}
                    alt={pkg.title}
                    fill
                    className="object-cover group-hover:scale-105 transition duration-500"
                  />
                  <div className="absolute top-4 left-4 bg-[#232c57] text-white text-xs font-semibold px-3 py-1 rounded-full uppercase tracking-wider">
                    {pkg.category}
                  </div>
                  <div className="absolute top-4 right-4 bg-white/95 backdrop-blur-sm text-[#232c57] text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 shadow-sm">
                    <Clock className="w-3.5 h-3.5 text-[#F79837]" />
                    {pkg.durationDays}D / {pkg.durationNights}N
                  </div>
                </div>

                {/* Content */}
                <div className="p-6">
                  <div className="flex items-center gap-1.5 text-xs text-[#818090] mb-2">
                    <MapPin className="w-3.5 h-3.5 text-[#F79837]" />
                    <span>{pkg.destinationName}</span>
                  </div>

                  <h3 className="font-heading text-xl font-bold text-[#232c57] mb-2 line-clamp-1 hover:text-[#F79837] transition">
                    <Link href={`/packages/${pkg.slug}`}>{pkg.title}</Link>
                  </h3>

                  <p className="text-sm text-[#818090] line-clamp-2 mb-4">
                    {pkg.overview}
                  </p>

                  <div className="bg-[#F3F6FD] p-3 rounded-lg text-xs space-y-1 mb-2">
                    <div className="flex items-center gap-2 text-gray-700">
                      <CheckCircle2 className="w-3.5 h-3.5 text-green-600 shrink-0" />
                      <span>Private AC Vehicle with Chauffeur</span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-700">
                      <CheckCircle2 className="w-3.5 h-3.5 text-green-600 shrink-0" />
                      <span>Complimentary Breakfast & Concierge</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Actions */}
              <div className="p-6 pt-0 border-t border-gray-100 mt-2">
                <div className="flex items-baseline justify-between mb-4 pt-4">
                  <div>
                    <span className="text-xs text-[#818090] block">Starting From</span>
                    <span className="text-2xl font-bold text-[#232c57] font-heading">
                      ₹{pkg.price.toLocaleString("en-IN")}
                    </span>
                    <span className="text-xs text-gray-400"> / person</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href={`/packages/${pkg.slug}`}
                    className="btn-theme-outline text-xs text-center py-2.5"
                  >
                    View Details
                  </Link>
                  <button
                    onClick={() =>
                      setActiveModalPackage({ id: pkg.id, title: pkg.title })
                    }
                    className="btn-theme text-xs text-center py-2.5"
                  >
                    Enquire Now
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Enquiry Modal */}
      {activeModalPackage && (
        <EnquiryModal
          isOpen={true}
          onClose={() => setActiveModalPackage(null)}
          packageId={activeModalPackage.id}
          packageName={activeModalPackage.title}
          whatsappNumber={whatsappNumber}
        />
      )}
    </div>
  );
}
