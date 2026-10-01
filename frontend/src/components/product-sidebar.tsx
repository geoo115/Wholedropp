"use client";

import { useState } from "react";
import Link from "next/link";
import { Filter, Check, Store, Star, ChevronDown, ChevronUp, Search, X } from "lucide-react";
import { formatGBP } from "@/lib/utils";
import { Vendor, Category } from "@/lib/api";
import { PriceRangeFilter } from "@/components/products/price-range-filter";

interface ProductSidebarProps {
  categories: Category[];
  vendors: Vendor[];
  categoryFilter?: string;
  vendorFilter?: number;
  searchFilter?: string;
}

export function ProductSidebar({ categories, vendors, categoryFilter, vendorFilter, searchFilter }: ProductSidebarProps) {
  const [showAllVendors, setShowAllVendors] = useState(false);
  const [vendorSearch, setVendorSearch] = useState("");

  const filteredVendors = vendors.filter(v =>
    v.name.toLowerCase().includes(vendorSearch.toLowerCase())
  );

  const displayedVendors = showAllVendors ? filteredVendors : filteredVendors.slice(0, 5);

  return (
    <aside className="lg:w-72 flex-shrink-0 space-y-8 lg:sticky lg:top-24 animate-fade-in-up animation-delay-100">

      {/* Categories */}
      <div className="card p-0 overflow-hidden shadow-sm border-slate-200">
        <div className="p-4 bg-slate-50/50 border-b border-slate-100">
          <h3 className="font-bold text-slate-900 flex items-center gap-2">
            <Filter className="h-4 w-4 text-primary-600" />
            Categories
          </h3>
        </div>
        <div className="p-2 space-y-0.5 max-h-[300px] overflow-y-auto custom-scrollbar">
          <Link
            href="/products"
            className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${!categoryFilter ? 'bg-primary-50 text-primary-700 font-bold' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
          >
            All Products
            {!categoryFilter && <Check className="h-4 w-4" />}
          </Link>
          {categories
            .filter(cat => cat.name !== "Drinks" || categories.every(c => c.name !== "Beverages"))
            .map(cat => (
              <Link
                key={cat.id}
                href={`/products?category=${cat.slug}&search=${searchFilter || ''}`}
                className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${categoryFilter === cat.slug ? 'bg-primary-50 text-primary-700 font-bold' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
              >
                {cat.name}
                {categoryFilter === cat.slug && <Check className="h-4 w-4" />}
              </Link>
            ))}
        </div>
      </div>

      {/* Vendors */}
      <div className="card p-0 overflow-hidden shadow-sm border-slate-200">
        <div className="p-4 bg-slate-50/50 border-b border-slate-100">
          <h3 className="font-bold text-slate-900 flex items-center gap-2">
            <Store className="h-4 w-4 text-accent-600" />
            Top Suppliers
          </h3>
        </div>

        {/* Vendor Search */}
        <div className="p-3 border-b border-slate-50">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Find supplier..."
              value={vendorSearch}
              onChange={(e) => setVendorSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-primary-300 focus:ring-2 focus:ring-primary-50/50"
            />
            {vendorSearch && (
              <button
                onClick={() => setVendorSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>

        <div className="p-2 space-y-1">
          {displayedVendors.length === 0 ? (
            <div className="p-4 text-center text-sm text-slate-500">
              No suppliers found
            </div>
          ) : (
            displayedVendors.map(vendor => (
              <Link
                key={vendor.id}
                href={`/products?vendor=${vendor.id}`}
                className={`group block p-3 rounded-lg border transition-all ${vendorFilter === vendor.id ? 'bg-accent-50 border-accent-200 shadow-sm' : 'border-transparent hover:bg-slate-50'}`}
              >
                <div className="font-semibold text-sm text-slate-900 group-hover:text-primary-600 transition-colors flex items-center justify-between">
                  {vendor.name}
                  {vendorFilter === vendor.id && <Check className="h-3.5 w-3.5 text-accent-600" />}
                </div>
                <div className="flex items-center justify-between mt-1.5">
                  <span className="text-xs text-slate-500 font-medium">MOQ: {formatGBP(vendor.min_order_value)}</span>
                  <div className="flex items-center gap-0.5 text-xs font-bold text-slate-700">
                    <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" /> {vendor.rating}
                  </div>
                </div>
              </Link>
            ))
          )}

          {filteredVendors.length > 5 && (
            <button
              onClick={() => setShowAllVendors(!showAllVendors)}
              className="w-full flex items-center justify-center gap-1 text-xs font-bold text-primary-600 hover:text-primary-700 py-2 mt-1"
            >
              {showAllVendors ? (
                <>Show Less <ChevronUp className="h-3 w-3" /></>
              ) : (
                <>View All ({filteredVendors.length}) <ChevronDown className="h-3 w-3" /></>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Price Range Filter */}
      <div className="card p-0 overflow-hidden shadow-sm border-slate-200">
        <div className="p-4 bg-slate-50/50 border-b border-slate-100">
          <h3 className="font-bold text-slate-900">Price Range</h3>
        </div>
        <div className="p-4">
          <PriceRangeFilter
            onApply={(min, max) => {
              const params = new URLSearchParams(window.location.search);
              params.set('min_price', min.toString());
              params.set('max_price', max.toString());
              window.location.href = `/products?${params.toString()}`;
            }}
            initialMin={0}
            initialMax={1000}
            min={0}
            max={1000}
          />
        </div>
      </div>
    </aside>
  );
}
