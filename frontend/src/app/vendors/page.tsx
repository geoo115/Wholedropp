"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Store,
  Star,
  MapPin,
  Package,
  CheckCircle2,
  ArrowRight,
  Search,
  Clock,
  Award,
  Zap,
  Heart,
  Share2,
  TrendingUp,
  Shield
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

// Enhanced vendor data with badges
const vendors = [
  {
    id: 1,
    name: "Fresh Farm Foods",
    slug: "fresh-farm-foods",
    description: "Premium organic produce and dairy products sourced directly from UK farms.",
    logo: null,
    rating: 4.9,
    reviews: 234,
    location: "Manchester, UK",
    categories: ["Dairy", "Produce", "Organic"],
    productsCount: 156,
    minOrder: 100,
    verified: true,
    featured: true,
    deliveryTime: "2-3 days",
    joinedDate: "2023",
    badges: ["topRated", "organic"],
    growth: "+15%"
  },
  {
    id: 2,
    name: "Metro Wholesale",
    slug: "metro-wholesale",
    description: "Your one-stop shop for beverages, snacks, and household essentials at wholesale prices.",
    logo: null,
    rating: 4.7,
    reviews: 189,
    location: "London, UK",
    categories: ["Beverages", "Snacks", "Household"],
    productsCount: 342,
    minOrder: 150,
    verified: true,
    featured: true,
    deliveryTime: "1-2 days",
    joinedDate: "2022",
    badges: ["fastShipping", "topRated"],
    growth: "+22%"
  },
  {
    id: 3,
    name: "Ocean Catch Seafood",
    slug: "ocean-catch-seafood",
    description: "Fresh and frozen seafood delivered directly from sustainable fisheries.",
    logo: null,
    rating: 4.8,
    reviews: 127,
    location: "Bristol, UK",
    categories: ["Seafood", "Frozen"],
    productsCount: 89,
    minOrder: 200,
    verified: true,
    featured: false,
    deliveryTime: "Next day",
    joinedDate: "2024",
    badges: ["fastShipping", "new"],
    growth: "+45%"
  },
  {
    id: 4,
    name: "Baker's Best Supplies",
    slug: "bakers-best",
    description: "Professional baking ingredients, equipment, and packaging for bakeries and cafes.",
    logo: null,
    rating: 4.6,
    reviews: 98,
    location: "Birmingham, UK",
    categories: ["Bakery", "Equipment"],
    productsCount: 267,
    minOrder: 75,
    verified: true,
    featured: false,
    deliveryTime: "2-4 days",
    joinedDate: "2023",
    badges: [],
    growth: "+8%"
  },
  {
    id: 5,
    name: "Green Valley Organics",
    slug: "green-valley-organics",
    description: "Certified organic fruits, vegetables, and plant-based products.",
    logo: null,
    rating: 4.9,
    reviews: 156,
    location: "Devon, UK",
    categories: ["Organic", "Produce", "Vegan"],
    productsCount: 134,
    minOrder: 120,
    verified: true,
    featured: true,
    deliveryTime: "2-3 days",
    joinedDate: "2022",
    badges: ["topRated", "organic"],
    growth: "+18%"
  },
  {
    id: 6,
    name: "Quick Freeze Distribution",
    slug: "quick-freeze",
    description: "Frozen foods, ice cream, and cold storage solutions for hospitality businesses.",
    logo: null,
    rating: 4.5,
    reviews: 87,
    location: "Leeds, UK",
    categories: ["Frozen", "Ice Cream", "Storage"],
    productsCount: 198,
    minOrder: 250,
    verified: true,
    featured: false,
    deliveryTime: "1-2 days",
    joinedDate: "2023",
    badges: ["fastShipping"],
    growth: "+12%"
  },
];

const categories = ["All", "Dairy", "Produce", "Beverages", "Frozen", "Bakery", "Organic", "Seafood"];

const badgeConfig = {
  fastShipping: { label: "⚡ Fast Shipping", variant: "warning" as const },
  topRated: { label: "⭐ Top Rated", variant: "default" as const },
  new: { label: "🆕 New", variant: "success" as const },
  organic: { label: "🌱 Organic", variant: "success" as const },
};

export default function VendorsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [sortBy, setSortBy] = useState("recommended");

  let filteredVendors = vendors.filter(v => {
    const matchesSearch = v.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = activeCategory === "All" || v.categories.includes(activeCategory);
    return matchesSearch && matchesCategory;
  });

  // Apply sorting
  if (sortBy === "rating") {
    filteredVendors = [...filteredVendors].sort((a, b) => b.rating - a.rating);
  } else if (sortBy === "products") {
    filteredVendors = [...filteredVendors].sort((a, b) => b.productsCount - a.productsCount);
  } else if (sortBy === "newest") {
    filteredVendors = [...filteredVendors].sort((a, b) => parseInt(b.joinedDate) - parseInt(a.joinedDate));
  }

  const featuredVendors = filteredVendors.filter(v => v.featured);
  const regularVendors = filteredVendors.filter(v => !v.featured);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 py-20 lg:py-28 relative overflow-hidden">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-gradient-to-br from-primary-100/40 to-indigo-100/30 rounded-full mix-blend-multiply filter blur-3xl animate-blob"></div>
            <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-gradient-to-tr from-cyan-100/40 to-blue-100/30 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-2000"></div>
            <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-[0.02]"></div>
          </div>

          <div className="container-width relative z-10">
            <div className="max-w-3xl">
              <Badge variant="success" className="mb-6 px-4 py-2 text-sm shadow-lg bg-gradient-to-r from-green-600 to-emerald-600 border-0 text-white font-semibold">
                <Shield className="h-4 w-4 mr-2" />
                100% Verified Suppliers
              </Badge>

              <h1 className="text-5xl lg:text-7xl font-bold text-slate-900 dark:text-white mb-6 tracking-tight leading-[1.1]">
                Trusted Vendors
                <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 via-indigo-600 to-cyan-500">
                  For Your Business
                </span>
              </h1>

              <p className="text-xl lg:text-2xl text-slate-600 dark:text-slate-300 mb-10 max-w-2xl leading-relaxed">
                Connect with the UK's top wholesale suppliers. Direct access to manufacturers, local farms, and premium distributors.
              </p>

              {/* Enhanced Search Bar */}
              <div className="flex flex-col sm:flex-row gap-3 max-w-2xl">
                <div className="flex-1 relative bg-white dark:bg-slate-900 p-2 rounded-2xl border-2 border-slate-200 dark:border-slate-800 shadow-xl dark:shadow-black/50 hover:border-primary-300 dark:hover:border-primary-700 transition-colors">
                  <Search className="absolute left-5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search vendors by name or keywords..."
                    className="w-full pl-12 pr-4 py-4 rounded-xl bg-transparent text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:bg-slate-50 dark:focus:bg-slate-800 transition-colors font-medium"
                  />
                </div>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="px-6 py-4 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-semibold shadow-xl dark:shadow-black/50 hover:border-primary-300 dark:hover:border-primary-700 transition-colors focus:outline-none focus:border-primary-500"
                >
                  <option value="recommended">Recommended</option>
                  <option value="rating">Highest Rated</option>
                  <option value="products">Most Products</option>
                  <option value="newest">Newest</option>
                </select>
              </div>
            </div>

            {/* Enhanced Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-16 pt-12 border-t-2 border-slate-200 dark:border-slate-800">
              {[
                { value: `${vendors.length}+`, label: "Verified Vendors", icon: Shield },
                { value: "1.2k+", label: "Products", icon: Package },
                { value: "4.8", label: "Avg Rating", icon: Star },
                { value: "24h", label: "Avg Dispatch", icon: Clock },
              ].map((stat, i) => (
                <div key={i} className="text-center animate-fade-in-up" style={{ animationDelay: `${i * 100}ms` }}>
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <stat.icon className="h-5 w-5 text-primary-600" />
                    <p className="text-4xl font-black text-slate-900 dark:text-white">{stat.value}</p>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400 font-semibold">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Categories */}
        <section className="bg-white dark:bg-slate-900 border-b-2 border-slate-200 dark:border-slate-800 sticky top-16 z-30 shadow-md">
          <div className="container-width">
            <div className="flex gap-3 py-5 overflow-x-auto scrollbar-hide">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-5 py-3 rounded-xl text-sm font-bold whitespace-nowrap transition-all ${activeCategory === cat
                    ? "bg-gradient-to-r from-slate-900 to-slate-800 dark:from-primary-600 dark:to-primary-500 text-white shadow-lg shadow-slate-900/30 scale-105"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white hover:scale-102"
                    }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Content Area */}
        <div className="container-width py-12">
          <p className="text-slate-600 dark:text-slate-400 font-medium mb-8">
            Showing <span className="font-bold text-slate-900 dark:text-white">{filteredVendors.length}</span> result{filteredVendors.length !== 1 ? 's' : ''} for <span className="font-bold text-primary-600 dark:text-primary-400">{activeCategory}</span>
          </p>

          {filteredVendors.length === 0 ? (
            <div className="text-center py-20">
              <div className="w-24 h-24 bg-gradient-to-br from-slate-100 to-slate-200 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-inner">
                <Search className="h-12 w-12 text-slate-400" />
              </div>
              <h3 className="text-2xl font-bold text-slate-900 mb-3">No vendors found</h3>
              <p className="text-slate-500 mb-8 max-w-md mx-auto">Try adjusting your filters or search terms.</p>
              <div className="flex flex-wrap gap-3 justify-center">
                <Button variant="outline" onClick={() => { setSearchQuery(""); setActiveCategory("All"); }}>
                  Clear all filters
                </Button>
                {categories.slice(1, 4).map(cat => (
                  <Button key={cat} variant="ghost" onClick={() => setActiveCategory(cat)}>
                    {cat}
                  </Button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {/* Featured Vendors */}
              {featuredVendors.length > 0 && (
                <section className="mb-16">
                  <div className="flex items-center gap-3 mb-8">
                    <div className="p-3 bg-gradient-to-br from-amber-500 to-orange-500 rounded-xl text-white shadow-lg">
                      <Award className="h-7 w-7" />
                    </div>
                    <div>
                      <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Featured Partners</h2>
                      <p className="text-slate-600 dark:text-slate-400 font-medium">Top-rated suppliers with priority shipping</p>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {featuredVendors.map((vendor) => (
                      <VendorCard key={vendor.id} vendor={vendor} featured />
                    ))}
                  </div>
                </section>
              )}

              {/* All Vendors */}
              {regularVendors.length > 0 && (
                <section>
                  <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-8">All Suppliers</h2>
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {regularVendors.map((vendor) => (
                      <VendorCard key={vendor.id} vendor={vendor} />
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>

        {/* CTA Section */}
        <section className="py-20 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white relative overflow-hidden">
          <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-5"></div>
          <div className="absolute right-0 top-0 w-1/3 h-full bg-slate-800 skew-x-12 translate-x-32 opacity-30"></div>

          <div className="container-width text-center relative z-10">
            <h2 className="text-4xl lg:text-5xl font-bold mb-6">Become a Vendor</h2>
            <p className="text-slate-300 text-lg lg:text-xl max-w-2xl mx-auto mb-10 leading-relaxed">
              Join our marketplace and reach thousands of businesses looking for quality wholesale products.
              <span className="font-bold text-white"> Zero listing fees</span> for the first month.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <Link href="/seller">
                <Button size="lg" className="bg-white text-slate-900 hover:bg-slate-100 h-14 px-8 text-lg font-bold shadow-2xl hover:scale-105 transition-transform">
                  Start Selling
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <Link href="/contact">
                <Button size="lg" variant="outline" className="border-2 border-slate-700 text-white hover:bg-slate-800 h-14 px-8 text-lg font-semibold">
                  Contact Sales
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

function VendorCard({ vendor, featured = false }: { vendor: typeof vendors[0]; featured?: boolean }) {
  return (
    <Link
      href={`/products?vendor=${vendor.id}`}
      className={`group card relative p-6 hover:shadow-2xl transition-all duration-300 hover:-translate-y-2 h-full flex flex-col ${featured ? "bg-gradient-to-br from-amber-50 to-orange-50 dark:from-slate-800 dark:to-slate-800 border-2 border-amber-200 dark:border-amber-500/50 ring-4 ring-amber-100 dark:ring-amber-500/20" : "bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800"
        }`}
    >
      {/* Badges */}
      <div className="absolute top-4 right-4 flex flex-col gap-2">
        {featured && (
          <Badge className="shadow-lg bg-gradient-to-r from-amber-500 to-orange-500 border-0 text-white font-bold">
            <Star className="h-3 w-3 mr-1 fill-current" />
            Featured
          </Badge>
        )}
        {vendor.badges.map((badge) => {
          const config = badgeConfig[badge as keyof typeof badgeConfig];
          return config ? (
            <Badge key={badge} variant={config.variant} className="shadow-md font-semibold text-xs">
              {config.label}
            </Badge>
          ) : null;
        })}
      </div>

      {/* Header */}
      <div className="flex items-start gap-5 mb-5">
        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-black shadow-lg ${featured
          ? "bg-gradient-to-br from-amber-400 to-orange-500 text-white"
          : "bg-gradient-to-br from-primary-500 to-indigo-500 text-white"
          }`}>
          {vendor.name.charAt(0)}
        </div>
        <div className="flex-1 pt-1 min-w-0">
          <h3 className="font-bold text-xl text-slate-900 dark:text-white truncate group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
            {vendor.name}
          </h3>
          <div className="flex items-center gap-1.5 text-sm text-slate-500 mt-1">
            <MapPin className="h-4 w-4" />
            <span className="truncate">{vendor.location}</span>
          </div>
        </div>
      </div>

      {/* Description */}
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-6 line-clamp-2 leading-relaxed">
        {vendor.description}
      </p>

      {/* Categories */}
      <div className="flex flex-wrap gap-2 mb-6">
        {vendor.categories.slice(0, 3).map((cat) => (
          <span key={cat} className="px-3 py-1 bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-lg shadow-sm">
            {cat}
          </span>
        ))}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-3 gap-3 mb-6 mt-auto">
        <div className="text-center p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-center gap-1 text-slate-900 dark:text-white font-black text-lg mb-1">
            <Star className="h-4 w-4 text-yellow-400 fill-yellow-400" />
            {vendor.rating}
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">{vendor.reviews} reviews</span>
        </div>
        <div className="text-center p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-center gap-1 text-slate-900 dark:text-white font-black text-lg mb-1">
            <Package className="h-4 w-4 text-primary-500" />
            {vendor.productsCount}
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Products</span>
        </div>
        <div className="text-center p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-center gap-1 text-green-600 dark:text-green-400 font-black text-lg mb-1">
            <TrendingUp className="h-4 w-4" />
            {vendor.growth}
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Growth</span>
        </div>
      </div>

      {/* Footer */}
      <div className={`pt-4 border-t-2 border-dashed ${featured ? "border-amber-200 dark:border-amber-500/30" : "border-slate-200 dark:border-slate-700"}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-green-600 font-bold">
            <Clock className="h-4 w-4" />
            {vendor.deliveryTime}
          </div>
          <span className="flex items-center text-primary-600 dark:text-primary-400 font-bold group-hover:translate-x-1 transition-transform">
            Visit Store
            <ArrowRight className="h-4 w-4 ml-1" />
          </span>
        </div>
      </div>
    </Link>
  );
}
