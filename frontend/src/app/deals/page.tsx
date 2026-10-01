"use client";

import { useState } from "react";
import Link from "next/link";
import {
  TrendingDown,
  Clock,
  Users,
  Zap,
  ArrowRight,
  Package,
  Timer,
  Flame,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Bell,
  Coffee,
  Briefcase,
  Milk,
  Sparkle,
  Fish,
  Wheat,
  Grid3x3
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatGBP } from "@/lib/utils";
import { CountdownTimer } from "@/components/ui/countdown-timer";
import { Confetti } from "@/components/ui/confetti";
import { LiveActivity } from "@/components/deals/live-activity";

// Mock deals data with dynamic dates and real product images
const now = new Date();
const addHours = (h: number) => new Date(now.getTime() + h * 60 * 60 * 1000);

const deals = [
  {
    id: 1,
    name: "Premium Coffee Bundle",
    description: "Arabica beans, filters, and accessories for cafes",
    image: "https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&w=800&q=80",
    originalPrice: 299.99,
    dealPrice: 199.99,
    savingsPercent: 33,
    currentPledged: 45,
    minRequired: 50,
    category: "Beverages",
    vendor: "Metro Wholesale",
    endDate: addHours(8), // Ending soon!
    featured: true,
    hot: true,
    unlocked: false,
  },
  {
    id: 2,
    name: "Office Supplies Mega Pack",
    description: "Paper, pens, folders, and desk essentials",
    image: "https://images.unsplash.com/photo-1456735190827-d1262f71b8a3?auto=format&fit=crop&w=800&q=80",
    originalPrice: 189.99,
    dealPrice: 129.99,
    savingsPercent: 32,
    currentPledged: 38,
    minRequired: 40,
    category: "Office",
    vendor: "Business Essentials",
    endDate: addHours(30),
    featured: true,
    hot: false,
    unlocked: false,
  },
  {
    id: 3,
    name: "Organic Dairy Collection",
    description: "Fresh milk, cheese, and yogurt from local farms",
    image: "https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&w=800&q=80",
    originalPrice: 149.99,
    dealPrice: 109.99,
    savingsPercent: 27,
    currentPledged: 28,
    minRequired: 35,
    category: "Dairy",
    vendor: "Fresh Farm Foods",
    endDate: addHours(80),
    featured: false,
    hot: false,
    unlocked: false,
  },
  {
    id: 4,
    name: "Cleaning Supplies Bundle",
    description: "Professional-grade cleaning products for businesses",
    image: "https://images.unsplash.com/photo-1563453392212-326f5e854473?auto=format&fit=crop&w=800&q=80",
    originalPrice: 219.99,
    dealPrice: 159.99,
    savingsPercent: 27,
    currentPledged: 52,
    minRequired: 50,
    category: "Household",
    vendor: "CleanPro Supplies",
    endDate: addHours(98),
    featured: false,
    hot: false,
    unlocked: true,
  },
  {
    id: 5,
    name: "Frozen Seafood Selection",
    description: "Premium frozen fish and shellfish variety pack",
    image: "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=800&q=80",
    originalPrice: 399.99,
    dealPrice: 279.99,
    savingsPercent: 30,
    currentPledged: 15,
    minRequired: 25,
    category: "Seafood",
    vendor: "Ocean Catch Seafood",
    endDate: addHours(132),
    featured: true,
    hot: false,
    unlocked: false,
  },
  {
    id: 6,
    name: "Bakery Starter Kit",
    description: "Flour, sugar, yeast, and baking essentials",
    image: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=800&q=80",
    originalPrice: 179.99,
    dealPrice: 119.99,
    savingsPercent: 33,
    currentPledged: 42,
    minRequired: 45,
    category: "Bakery",
    vendor: "Baker's Best Supplies",
    endDate: addHours(6), // Ending soon!
    featured: false,
    hot: true,
    unlocked: false,
  },
  {
    id: 7,
    name: "Fresh Produce Box",
    description: "Seasonal fruits and vegetables, locally sourced",
    image: "https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=800&q=80",
    originalPrice: 89.99,
    dealPrice: 59.99,
    savingsPercent: 33,
    currentPledged: 62,
    minRequired: 60,
    category: "Produce",
    vendor: "Green Valley Organics",
    endDate: addHours(48),
    featured: true,
    hot: true,
    unlocked: true,
  },
  {
    id: 8,
    name: "Soft Drinks Mega Case",
    description: "Mixed case of popular soft drinks for retail",
    image: "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=800&q=80",
    originalPrice: 129.99,
    dealPrice: 89.99,
    savingsPercent: 31,
    currentPledged: 35,
    minRequired: 40,
    category: "Beverages",
    vendor: "Metro Wholesale",
    endDate: addHours(72),
    featured: false,
    hot: false,
    unlocked: false,
  },
];

const categoryConfig = [
  { name: "All Deals", icon: Grid3x3 },
  { name: "Beverages", icon: Coffee },
  { name: "Office", icon: Briefcase },
  { name: "Dairy", icon: Milk },
  { name: "Household", icon: Sparkle },
  { name: "Seafood", icon: Fish },
  { name: "Bakery", icon: Wheat },
  { name: "Produce", icon: Package },
];

export default function DealsPage() {
  const [activeCategory, setActiveCategory] = useState("All Deals");
  const [liveViewers] = useState(Math.floor(Math.random() * 30) + 15);

  // Filter deals based on activeCategory
  const filteredDeals = deals.filter(deal => {
    if (activeCategory === "All Deals") return true;
    return deal.category === activeCategory;
  });

  const endingSoon = filteredDeals.filter(d => {
    const hoursLeft = (d.endDate.getTime() - now.getTime()) / (1000 * 60 * 60);
    return hoursLeft < 12 && !d.unlocked;
  });

  const featuredDeals = filteredDeals.filter(d => d.featured);
  const hotDeals = filteredDeals.filter(d => d.hot);
  const almostUnlocked = filteredDeals.filter(d => (d.currentPledged / d.minRequired) >= 0.8 && !d.unlocked);
  const unlockedDeals = filteredDeals.filter(d => d.unlocked);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 py-20 lg:py-28 relative overflow-hidden">
          {/* Decorative Background */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-gradient-to-br from-red-100/40 to-orange-100/30 rounded-full mix-blend-multiply filter blur-3xl animate-blob" />
            <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-gradient-to-tr from-primary-100/40 to-indigo-100/30 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-2000" />
            <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-[0.02]"></div>
          </div>

          <div className="container-width relative z-10 text-center max-w-4xl mx-auto">
            <Badge variant="danger" className="mb-6 px-4 py-2 text-sm shadow-lg bg-gradient-to-r from-red-600 to-orange-600 border-0 text-white animate-fade-in-up">
              <Flame className="h-4 w-4 mr-2 fill-current animate-pulse" />
              Limited Time Flash Offers
            </Badge>

            <h1 className="text-5xl lg:text-7xl font-bold text-slate-900 dark:text-white mb-6 tracking-tight animate-fade-in-up animation-delay-100">
              Hot Deals & <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-600 via-orange-500 to-amber-500">Group Savings</span>
            </h1>

            <p className="text-xl text-slate-600 dark:text-slate-300 mb-10 max-w-2xl mx-auto leading-relaxed animate-fade-in-up animation-delay-200">
              Join other businesses to unlock exclusive wholesale prices. The more people join, the bigger the savings!
            </p>

            {/* Enhanced Quick Stats */}
            <div className="flex flex-wrap justify-center gap-4 sm:gap-6 animate-fade-in-up animation-delay-300">
              <div className="flex items-center gap-3 px-6 py-4 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 shadow-lg hover:shadow-xl transition-all hover:scale-105">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center text-white shadow-lg">
                  <Zap className="h-6 w-6" />
                </div>
                <div className="text-left">
                  <p className="font-bold text-2xl text-slate-900 dark:text-white">{deals.length}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Active Deals</p>
                </div>
              </div>

              <div className="flex items-center gap-3 px-6 py-4 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 shadow-lg hover:shadow-xl transition-all hover:scale-105">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-red-500 to-pink-500 flex items-center justify-center text-white shadow-lg">
                  <TrendingDown className="h-6 w-6" />
                </div>
                <div className="text-left">
                  <p className="font-bold text-2xl text-slate-900 dark:text-white">35%</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Max Savings</p>
                </div>
              </div>

              <div className="flex items-center gap-3 px-6 py-4 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 shadow-lg hover:shadow-xl transition-all hover:scale-105">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center text-white shadow-lg relative">
                  <Users className="h-6 w-6" />
                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white animate-pulse"></div>
                </div>
                <div className="text-left">
                  <p className="font-bold text-2xl text-slate-900 dark:text-white">{liveViewers}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Viewing Now</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Enhanced Categories */}
        <section className="bg-white dark:bg-slate-900 border-b-2 border-slate-200 dark:border-slate-800 sticky top-16 z-30 shadow-md">
          <div className="container-width">
            <div className="flex gap-3 py-5 overflow-x-auto scrollbar-hide">
              {categoryConfig.map((cat) => {
                const count = cat.name === "All Deals"
                  ? deals.length
                  : deals.filter(d => d.category === cat.name).length;
                const Icon = cat.icon;
                const isActive = activeCategory === cat.name;

                return (
                  <button
                    key={cat.name}
                    onClick={() => setActiveCategory(cat.name)}
                    className={`flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold whitespace-nowrap transition-all ${isActive
                      ? "bg-gradient-to-r from-slate-900 to-slate-800 dark:from-primary-600 dark:to-primary-500 text-white shadow-lg shadow-slate-900/30 scale-105"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white hover:scale-102"
                      }`}
                  >
                    <Icon className="h-4 w-4" />
                    {cat.name}
                    <Badge variant={isActive ? "secondary" : "outline"} className="ml-1 text-xs">
                      {count}
                    </Badge>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Filtered Results Message */}
        <div className="container-width pt-8 pb-4">
          <p className="text-slate-500 dark:text-slate-400 font-medium">
            Showing <span className="font-bold text-slate-900 dark:text-white">{filteredDeals.length}</span> result{filteredDeals.length !== 1 ? 's' : ''} for <span className="font-bold text-primary-600 dark:text-primary-400">{activeCategory}</span>
          </p>
        </div>

        {filteredDeals.length === 0 ? (
          <div className="container-width py-20 text-center">
            <div className="w-24 h-24 bg-gradient-to-br from-slate-100 to-slate-200 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-inner">
              <Package className="h-12 w-12 text-slate-400" />
            </div>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">No deals found</h3>
            <p className="text-slate-500 dark:text-slate-400 mb-8 max-w-md mx-auto">We don't have any active deals in this category right now. Try browsing other categories!</p>
            <div className="flex flex-wrap gap-3 justify-center">
              {categoryConfig.filter(c => c.name !== activeCategory).slice(0, 3).map(cat => (
                <Button
                  key={cat.name}
                  variant="outline"
                  onClick={() => setActiveCategory(cat.name)}
                  leftIcon={<cat.icon className="h-4 w-4" />}
                >
                  {cat.name}
                </Button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {/* Ending Soon Section */}
            {endingSoon.length > 0 && (
              <section className="py-12 bg-gradient-to-br from-red-50 via-orange-50 to-amber-50 dark:from-red-950/30 dark:via-orange-950/30 dark:to-amber-950/30 border-b-2 border-red-100 dark:border-red-900/30">
                <div className="container-width">
                  <div className="flex items-center gap-3 mb-8">
                    <div className="p-3 bg-red-100 rounded-xl text-red-600 shadow-lg">
                      <AlertCircle className="h-7 w-7 animate-pulse" />
                    </div>
                    <div>
                      <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Ending Today!</h2>
                      <p className="text-red-700 dark:text-red-400 font-semibold">Last chance to join these deals</p>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {endingSoon.map((deal) => (
                      <DealCard key={deal.id} deal={deal} urgent />
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* Unlocked Deals */}
            {unlockedDeals.length > 0 && (
              <section className="py-12 bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/30 dark:to-teal-950/30 border-b-2 border-emerald-100 dark:border-emerald-900/30">
                <div className="container-width">
                  <div className="flex items-center gap-3 mb-8">
                    <div className="p-3 bg-emerald-100 rounded-xl text-emerald-600 shadow-lg">
                      <CheckCircle2 className="h-7 w-7" />
                    </div>
                    <div>
                      <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Deals Unlocked!</h2>
                      <p className="text-emerald-700 dark:text-emerald-400 font-semibold">Minimum quantity met — Ready to order now</p>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {unlockedDeals.map((deal) => (
                      <DealCard key={deal.id} deal={deal} />
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* Almost There */}
            {almostUnlocked.length > 0 && (
              <section className="py-12 border-b-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <div className="container-width">
                  <div className="flex items-center gap-3 mb-8">
                    <div className="p-3 bg-orange-100 rounded-xl text-orange-600 shadow-lg">
                      <Timer className="h-7 w-7" />
                    </div>
                    <div>
                      <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Almost Unlocked!</h2>
                      <p className="text-slate-600 dark:text-slate-400 font-medium">Just a few more pledges needed to trigger the discount</p>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {almostUnlocked.map((deal) => (
                      <DealCard key={deal.id} deal={deal} />
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* Hot Deals */}
            {hotDeals.length > 0 && (
              <section className="py-12 bg-slate-50 dark:bg-slate-950">
                <div className="container-width">
                  <div className="flex items-center gap-3 mb-8">
                    <div className="p-3 bg-red-100 rounded-xl text-red-600 shadow-lg">
                      <Flame className="h-7 w-7" />
                    </div>
                    <div>
                      <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Hot Deals</h2>
                      <p className="text-slate-600 dark:text-slate-400 font-medium">Trending offers ending soon</p>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {hotDeals.map((deal) => (
                      <DealCard key={deal.id} deal={deal} />
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* Featured Deals */}
            {featuredDeals.length > 0 && (
              <section className="py-12 bg-white dark:bg-slate-900">
                <div className="container-width">
                  <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center gap-3">
                      <div className="p-3 bg-blue-100 rounded-xl text-blue-600 shadow-lg">
                        <Sparkles className="h-7 w-7" />
                      </div>
                      <div>
                        <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Featured Deals</h2>
                        <p className="text-slate-600 dark:text-slate-400 font-medium">Curated picks for you</p>
                      </div>
                    </div>
                    <Link href="/products">
                      <Button variant="ghost" className="text-primary-600 hover:text-primary-700 font-semibold" rightIcon={<ArrowRight className="h-4 w-4" />}>
                        View All Products
                      </Button>
                    </Link>
                  </div>

                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {featuredDeals.map((deal) => (
                      <DealCard key={deal.id} deal={deal} />
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* All Deals (Remaining) */}
            <section className="py-12 bg-slate-50 dark:bg-slate-950">
              <div className="container-width">
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-8">All Active Deals</h2>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {filteredDeals.map((deal) => (
                    <DealCard key={deal.id} deal={deal} />
                  ))}
                </div>
              </div>
            </section>
          </>
        )}

        {/* How It Works */}
        <section className="py-20 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white relative overflow-hidden">
          <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-5"></div>
          <div className="container-width relative z-10">
            <h2 className="text-4xl font-bold text-center mb-16">How Group Deals Work</h2>

            <div className="grid md:grid-cols-3 gap-12 relative">
              {/* Connector Line */}
              <div className="hidden md:block absolute top-10 left-[16%] right-[16%] h-1 bg-gradient-to-r from-primary-500 via-indigo-500 to-primary-500 rounded-full -z-10"></div>

              <div className="text-center group">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-600 to-primary-500 flex items-center justify-center mx-auto mb-6 shadow-2xl shadow-primary-900/50 group-hover:scale-110 transition-transform">
                  <span className="text-3xl font-bold">1</span>
                </div>
                <h3 className="text-2xl font-bold mb-3">Choose a Deal</h3>
                <p className="text-slate-300 leading-relaxed">Browse active deals and find products your business needs.</p>
              </div>

              <div className="text-center group">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-600 to-indigo-500 flex items-center justify-center mx-auto mb-6 shadow-2xl shadow-indigo-900/50 group-hover:scale-110 transition-transform">
                  <span className="text-3xl font-bold">2</span>
                </div>
                <h3 className="text-2xl font-bold mb-3">Pledge to Buy</h3>
                <p className="text-slate-300 leading-relaxed">Add your order to the group. Watch the progress bar fill up!</p>
              </div>

              <div className="text-center group">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-500 flex items-center justify-center mx-auto mb-6 shadow-2xl shadow-emerald-900/50 group-hover:scale-110 transition-transform">
                  <span className="text-3xl font-bold">3</span>
                </div>
                <h3 className="text-2xl font-bold mb-3">Unlock Savings</h3>
                <p className="text-slate-300 leading-relaxed">When minimum orders are met, the deal unlocks and everyone saves!</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

function DealCard({ deal, urgent = false }: { deal: typeof deals[0]; urgent?: boolean }) {
  const progress = Math.min((deal.currentPledged / deal.minRequired) * 100, 100);
  const isUnlocked = deal.unlocked || progress >= 100;
  const remaining = deal.minRequired - deal.currentPledged;
  const isAlmostFull = progress >= 90 && !isUnlocked;

  return (
    <div className={`group card relative h-full flex flex-col hover:shadow-2xl transition-all duration-300 hover:-translate-y-2 bg-white dark:bg-slate-900 ${isUnlocked ? "border-emerald-300 dark:border-emerald-700 ring-4 ring-emerald-100 dark:ring-emerald-900/20 shadow-emerald-200/50 dark:shadow-emerald-900/10" : "border-slate-200 dark:border-slate-800"
      } ${urgent ? "ring-4 ring-red-200 dark:ring-red-900/20 border-red-300 dark:border-red-700" : ""}`}>
      {/* Enhanced Image / Placeholder */}
      <div className="aspect-[4/3] relative flex items-center justify-center overflow-hidden rounded-t-3xl bg-gradient-to-br from-slate-100 via-slate-50 to-slate-100 dark:from-slate-800 dark:via-slate-800 dark:to-slate-900">
        <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-5" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent z-10" />

        {deal.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={deal.image} alt={deal.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
        ) : (
          <Package className="h-20 w-20 text-slate-300 relative z-5" />
        )}

        {/* Enhanced Badges */}
        <div className="absolute top-4 left-4 z-20 flex flex-col gap-2">
          <Badge variant="danger" className="shadow-xl backdrop-blur-md bg-gradient-to-r from-red-600 to-orange-600 border-0 text-white font-bold text-sm px-3 py-1.5">
            -{deal.savingsPercent}% OFF
          </Badge>
          {deal.hot && (
            <Badge variant="warning" className="shadow-xl backdrop-blur-md border-0 flex items-center gap-1 font-bold animate-pulse">
              <Flame className="h-3 w-3 fill-current" />
              Hot
            </Badge>
          )}
          {isUnlocked && (
            <Badge variant="success" className="shadow-xl backdrop-blur-md border-0 flex items-center gap-1 font-bold">
              <CheckCircle2 className="h-3 w-3" />
              Unlocked
            </Badge>
          )}
          {isAlmostFull && (
            <Badge className="shadow-xl backdrop-blur-md bg-orange-600 text-white border-0 flex items-center gap-1 font-bold animate-pulse">
              🔥 Almost Full!
            </Badge>
          )}
        </div>

        {/* Timer */}
        <div className="absolute top-4 right-4 z-20 flex items-center gap-1.5 px-3 py-2 bg-black/70 backdrop-blur-md text-white text-xs font-bold rounded-xl border border-white/20 shadow-xl">
          <Clock className="h-3.5 w-3.5" />
          <CountdownTimer targetDate={deal.endDate} />
        </div>

        {/* Quick Info Overlay */}
        <div className="absolute bottom-4 left-4 right-4 z-20 text-white">
          <div className="flex items-center gap-2 text-xs font-medium text-white/90 mb-2">
            <span className="bg-white/25 backdrop-blur-md px-2.5 py-1 rounded-lg">{deal.category}</span>
            <span>•</span>
            <span>{deal.vendor}</span>
          </div>
          <h3 className="font-bold text-xl leading-tight line-clamp-1 group-hover:text-primary-300 transition-colors">{deal.name}</h3>
        </div>
      </div>

      <div className="p-6 flex-1 flex flex-col">
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-6 line-clamp-2 leading-relaxed">{deal.description}</p>

        {/* Social Proof */}
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-4 font-medium">
          <Users className="h-3.5 w-3.5 text-primary-600 dark:text-primary-400" />
          <span><span className="font-bold text-slate-900 dark:text-white">{deal.currentPledged}</span> people joined</span>
        </div>

        {/* Enhanced Price Block */}
        <div className="flex items-center justify-between mb-6 p-4 bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800/50 dark:to-slate-800 rounded-xl border-2 border-slate-200 dark:border-slate-700 shadow-inner">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider mb-1">Deal Price</p>
            <p className="text-3xl font-black text-slate-900 dark:text-white">{formatGBP(deal.dealPrice)}</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-slate-400 line-through font-medium">{formatGBP(deal.originalPrice)}</p>
            <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">Save {formatGBP(deal.originalPrice - deal.dealPrice)}</p>
          </div>
        </div>

        {/* Enhanced Progress with Glow */}
        <div className="mb-6 mt-auto">
          <div className="flex items-center justify-between text-xs font-bold mb-3 uppercase tracking-wide">
            <span className="text-slate-500 dark:text-slate-400">
              <span className="text-slate-900 dark:text-white text-sm">{deal.currentPledged}</span> / {deal.minRequired} Pledged
            </span>
            <span className={`text-sm ${isUnlocked ? "text-emerald-600 dark:text-emerald-400" : "text-primary-600 dark:text-primary-400"}`}>
              {progress.toFixed(0)}%
            </span>
          </div>
          <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden border-2 border-slate-200 dark:border-slate-700 relative">
            <div
              className={`h-full rounded-full transition-all duration-1000 ease-out relative ${isUnlocked
                ? "bg-gradient-to-r from-emerald-500 to-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.6)]"
                : "bg-gradient-to-r from-primary-500 to-primary-400 shadow-[0_0_15px_rgba(59,130,246,0.4)]"
                }`}
              style={{ width: `${progress}%` }}
            >
              {progress > 50 && (
                <div className="absolute inset-0 bg-white/20 animate-pulse"></div>
              )}
            </div>
          </div>
        </div>

        {/* Enhanced Actions */}
        {isUnlocked ? (
          <Link href={`/products`} className="w-full">
            <Button className="w-full justify-center shadow-xl shadow-emerald-500/30 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-700 hover:to-emerald-600 border-0 text-lg font-bold" size="lg" shine>
              Order Now
              <ArrowRight className="h-5 w-5 ml-2" />
            </Button>
          </Link>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="px-4 py-2.5 bg-slate-100 rounded-xl text-sm font-bold text-slate-700 whitespace-nowrap border-2 border-slate-200">
                {remaining} needed
              </div>
              <Link href={`/products`} className="flex-1">
                <Button variant="secondary" className="w-full justify-center border-2 border-primary-200 hover:border-primary-500 hover:bg-primary-50 hover:text-primary-700 font-bold" size="lg">
                  Join Group
                </Button>
              </Link>
            </div>
            <Button variant="ghost" size="sm" className="w-full text-slate-600 hover:text-primary-600">
              <Bell className="h-4 w-4 mr-2" />
              Notify Me When Unlocked
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
