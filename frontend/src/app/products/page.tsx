import { formatGBP } from "@/lib/utils";
import { api, Product, Vendor, Category } from "@/lib/api";
import Link from "next/link";
import { Store, Star, Package, X, Truck, Shield, CreditCard, Sparkles, TrendingUp, Zap, Users, SlidersHorizontal, ChevronDown } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { VendorBadge } from "@/components/ui/badge";
import ClearanceSection from "@/components/clearance-section";
import { ImageWithFallback } from "@/components/ui/image-with-fallback";
import { ProductsClient } from "@/components/products/products-client";

interface ProductsPageProps {
  searchParams: Promise<{ category?: string; vendor?: string; search?: string; page?: string }>;
}

export const metadata = {
  title: "Wholesale Catalog | Wholedropp",
  description: "Browse 10,000+ wholesale products from top UK suppliers. Best prices on coffee, dairy, bakery, and pantry essentials.",
};

// Quick category data for chips
const quickCategories = [
  { name: "All", slug: "", icon: Package },
  { name: "Coffee", slug: "coffee", icon: Zap },
  { name: "Dairy", slug: "dairy", icon: Package },
  { name: "Bakery", slug: "bakery", icon: Package },
  { name: "Beverages", slug: "beverages", icon: Package },
  { name: "Pantry", slug: "pantry", icon: Package },
];

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const params = await searchParams;
  const categoryFilter = params.category;
  const vendorFilter = params.vendor ? parseInt(params.vendor) : undefined;
  const searchFilter = params.search;
  const currentPage = params.page ? parseInt(params.page) : 1;
  const limit = 12;

  // Fetch data
  let products: Product[] = [];
  let categories: Category[] = [];
  let vendors: Vendor[] = [];
  let selectedVendor: Vendor | undefined | null = null;
  const totalProducts = 0;

  try {
    const [productsRes, categoriesRes, vendorsRes] = await Promise.all([
      api.getProducts({
        category: categoryFilter,
        vendor_id: vendorFilter,
        search: searchFilter,
        page: currentPage,
        page_size: limit
      }),
      api.getCategories(),
      api.getVendors()
    ]);

    products = productsRes.success && productsRes.data ? productsRes.data : [];
    categories = categoriesRes.success && categoriesRes.data ? categoriesRes.data : [];
    vendors = vendorsRes.success && vendorsRes.data ? vendorsRes.data : [];

    if (vendorFilter) {
      selectedVendor = vendors.find(v => v.id === vendorFilter);
    }
  } catch (error) {
    console.error("Failed to fetch products data", error);
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* Compact Premium Hero */}
        <section className="relative overflow-hidden bg-gradient-to-br from-primary-900 via-primary-800 to-slate-900 dark:from-slate-900 dark:via-primary-950 dark:to-slate-950 text-white">
          {/* Background pattern */}
          <div className="absolute inset-0 opacity-10">
            <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
              <defs>
                <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
                  <path d="M 10 0 L 0 0 0 10" fill="none" stroke="white" strokeWidth="0.5" />
                </pattern>
              </defs>
              <rect width="100" height="100" fill="url(#grid)" />
            </svg>
          </div>

          {/* Gradient orbs */}
          <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-cyan-400/20 rounded-full blur-[100px]" />
          <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-primary-400/20 rounded-full blur-[80px]" />

          <div className="container-width py-8 sm:py-10 relative z-10">
            <div className="flex flex-col md:flex-row gap-6 items-center justify-between">
              {/* Left Content */}
              <div className="text-center md:text-left">
                {/* Pre-launch Badge */}
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur border border-white/20 text-xs font-semibold mb-3">
                  <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                  <span>Launching Soon</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                </div>

                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight leading-tight mb-2">
                  Wholesale Catalog
                </h1>
                <p className="text-sm sm:text-base text-primary-100 max-w-lg leading-relaxed">
                  Access 1,000+ products from 50+ verified UK suppliers. <span className="font-semibold text-white">NET30 terms</span> on every order.
                </p>
              </div>

              {/* Stats Row */}
              <div className="flex gap-6 sm:gap-8">
                <div className="text-center">
                  <div className="flex items-center justify-center gap-2 mb-1">
                    <Package className="h-4 w-4 text-cyan-300" />
                    <p className="text-xl sm:text-2xl font-bold">1,000+</p>
                  </div>
                  <p className="text-xs text-primary-200">Products</p>
                </div>
                <div className="text-center">
                  <div className="flex items-center justify-center gap-2 mb-1">
                    <Store className="h-4 w-4 text-emerald-300" />
                    <p className="text-xl sm:text-2xl font-bold">50+</p>
                  </div>
                  <p className="text-xs text-primary-200">Suppliers</p>
                </div>
                <div className="text-center">
                  <div className="flex items-center justify-center gap-2 mb-1">
                    <TrendingUp className="h-4 w-4 text-amber-300" />
                    <p className="text-xl sm:text-2xl font-bold">30%</p>
                  </div>
                  <p className="text-xs text-primary-200">Avg Savings</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Category Filters Bar - Top Horizontal */}
        <section className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-16 z-40 shadow-sm dark:shadow-none">
          <div className="container-width">
            <div className="flex items-center gap-4 py-3.5 overflow-x-auto scrollbar-hide">
              {/* Category Chips */}
              <div className="flex items-center gap-2 flex-shrink-0">
                <SlidersHorizontal className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                <span className="text-sm font-medium text-slate-500 dark:text-slate-400">Filter:</span>
              </div>

              <div className="flex gap-2">
                {quickCategories.map((cat) => {
                  const isActive = categoryFilter === cat.slug || (!categoryFilter && cat.slug === "");
                  return (
                    <Link
                      key={cat.slug}
                      href={cat.slug ? `/products?category=${cat.slug}` : '/products'}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-all duration-300 ${isActive
                        ? 'bg-gradient-to-r from-primary-600 to-primary-500 text-white shadow-lg shadow-primary-500/30 scale-105'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 hover:scale-102'
                        }`}
                    >
                      <cat.icon className="h-3.5 w-3.5" />
                      {cat.name}
                    </Link>
                  );
                })}
              </div>

              {/* Divider */}
              <div className="w-px h-6 bg-slate-200 flex-shrink-0" />

              {/* Vendor Dropdown (if vendors exist) */}
              {vendors.length > 0 && (
                <div className="relative group flex-shrink-0">
                  <button className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all">
                    <Store className="h-3.5 w-3.5" />
                    {selectedVendor ? selectedVendor.name : "All Suppliers"}
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                  <div className="absolute top-full left-0 mt-2 w-56 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-200 dark:border-slate-800 py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
                    <Link href="/products" className="block px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800">
                      All Suppliers
                    </Link>
                    {vendors.slice(0, 8).map(vendor => (
                      <Link
                        key={vendor.id}
                        href={`/products?vendor=${vendor.id}`}
                        className={`block px-4 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-800 ${vendorFilter === vendor.id ? 'text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/30' : 'text-slate-600 dark:text-slate-400'}`}
                      >
                        {vendor.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Trust Badges - Right Side */}
              <div className="ml-auto hidden lg:flex items-center gap-5 text-xs text-slate-500 dark:text-slate-400 font-medium">
                <div className="flex items-center gap-1.5 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-default">
                  <Shield className="h-4 w-4 text-emerald-500" />
                  <span>Verified Suppliers</span>
                </div>
                <div className="flex items-center gap-1.5 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-default">
                  <CreditCard className="h-4 w-4 text-blue-500" />
                  <span>NET30</span>
                </div>
                <div className="flex items-center gap-1.5 hover:text-purple-600 dark:hover:text-purple-400 transition-colors cursor-default">
                  <Truck className="h-4 w-4 text-purple-500" />
                  <span>Next-Day</span>
                </div>
                <div className="flex items-center gap-1.5 hover:text-amber-600 dark:hover:text-amber-400 transition-colors cursor-default">
                  <Users className="h-4 w-4 text-amber-500" />
                  <span>Group Buying</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="container-width py-8">
          {/* Vendor Banner (if filtered) */}
          {selectedVendor && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 mb-6 animate-scale-in border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div className="w-16 h-16 relative rounded-xl overflow-hidden bg-slate-50 dark:bg-slate-800 shadow-sm border border-slate-100 dark:border-slate-800 flex-shrink-0">
                  <ImageWithFallback
                    src={selectedVendor.logo_url}
                    alt={selectedVendor.name}
                    fill
                    sizes="64px"
                    className="object-cover"
                    fallbackType="vendor"
                    fallbackText={selectedVendor.name}
                  />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white">{selectedVendor.name}</h2>
                    <VendorBadge type="verified" />
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-1">{selectedVendor.description}</p>
                  <div className="flex flex-wrap items-center gap-3 mt-2">
                    <span className="flex items-center gap-1 text-xs font-medium text-slate-700 dark:text-slate-300">
                      <Star className="h-3.5 w-3.5 text-yellow-400 fill-current" />
                      {selectedVendor.rating}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 px-2 py-0.5 bg-slate-100 dark:bg-slate-800 rounded-full">
                      {selectedVendor.total_orders} Orders
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 px-2 py-0.5 bg-slate-100 dark:bg-slate-800 rounded-full">
                      Min: {formatGBP(selectedVendor.min_order_value)}
                    </span>
                  </div>
                </div>
                <Link href="/products">
                  <Button variant="secondary" size="sm" leftIcon={<X className="h-3.5 w-3.5" />}>
                    Clear
                  </Button>
                </Link>
              </div>
            </div>
          )}

          {/* Search Result Info */}
          {searchFilter && (
            <div className="bg-white dark:bg-slate-900 rounded-xl px-4 py-3 mb-6 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Showing results for: <span className="font-semibold text-slate-900 dark:text-white">"{searchFilter}"</span>
              </p>
              <Link href="/products">
                <Button variant="ghost" size="sm" leftIcon={<X className="h-3.5 w-3.5" />}>
                  Clear
                </Button>
              </Link>
            </div>
          )}

          {/* Flash Sales Banner */}
          {!searchFilter && !categoryFilter && !vendorFilter && (
            <ClearanceSection className="mb-8 animate-fade-in-up" />
          )}

          {/* Product Grid - Full Width (No Sidebar) */}
          <ProductsClient
            initialProducts={products}
            initialTotalProducts={totalProducts}
            categories={categories}
            vendors={vendors}
            currentPage={currentPage}
            limit={limit}
          />

          {/* Pre-Launch CTA */}
          {products.length === 0 && (
            <div className="mt-10 bg-gradient-to-r from-primary-600 to-primary-700 rounded-2xl p-8 text-center text-white">
              <h3 className="text-2xl font-bold mb-3">Catalog Coming Soon!</h3>
              <p className="text-primary-100 max-w-lg mx-auto mb-6">
                We're onboarding 50+ verified UK suppliers. Be the first to access exclusive wholesale prices.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Link href="/join-buyer">
                  <Button size="lg" className="bg-white text-primary-700 hover:bg-primary-50 font-bold">
                    Join as Buyer
                  </Button>
                </Link>
                <Link href="/become-seller">
                  <Button size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10">
                    Become a Supplier
                  </Button>
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}