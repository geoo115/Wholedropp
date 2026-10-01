"use client";

import { useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface AdvancedSearchProps {
    onSearch: (filters: SearchFilters) => void;
}

export interface SearchFilters {
    query: string;
    category?: string;
    vendor?: string;
    min_price?: number;
    max_price?: number;
    in_stock_only?: boolean;
    sort_by?: "price_asc" | "price_desc" | "name" | "newest";
}

export function AdvancedSearch({ onSearch }: AdvancedSearchProps) {
    const [showFilters, setShowFilters] = useState(false);
    const [filters, setFilters] = useState<SearchFilters>({
        query: "",
        in_stock_only: false,
        sort_by: "name",
    });

    const handleSearch = () => {
        onSearch(filters);
    };

    const clearFilters = () => {
        const clearedFilters: SearchFilters = {
            query: filters.query,
            in_stock_only: false,
            sort_by: "name",
        };
        setFilters(clearedFilters);
        onSearch(clearedFilters);
    };

    const activeFilterCount = Object.entries(filters).filter(
        ([key, value]) => key !== "query" && key !== "sort_by" && value !== undefined && value !== false && value !== ""
    ).length;

    return (
        <div className="space-y-4">
            {/* Search Bar */}
            <div className="flex gap-2">
                <div className="flex-1 relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                    <input
                        type="text"
                        value={filters.query}
                        onChange={(e) => setFilters({ ...filters, query: e.target.value })}
                        onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                        placeholder="Search products..."
                        className="w-full h-12 pl-12 pr-4 rounded-xl border-2 border-slate-200 focus:border-primary-500 focus:outline-none"
                    />
                </div>
                <Button
                    onClick={() => setShowFilters(!showFilters)}
                    variant="outline"
                    className="relative"
                >
                    <SlidersHorizontal className="h-4 w-4 mr-2" />
                    Filters
                    {activeFilterCount > 0 && (
                        <span className="absolute -top-1 -right-1 w-5 h-5 bg-primary-600 text-white text-xs font-bold rounded-full flex items-center justify-center">
                            {activeFilterCount}
                        </span>
                    )}
                </Button>
                <Button onClick={handleSearch} shine>
                    Search
                </Button>
            </div>

            {/* Advanced Filters */}
            {showFilters && (
                <div className="card p-6 animate-fade-in">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="font-bold text-slate-900">Advanced Filters</h3>
                        {activeFilterCount > 0 && (
                            <button
                                onClick={clearFilters}
                                className="text-sm text-primary-600 font-semibold hover:text-primary-700 flex items-center gap-1"
                            >
                                <X className="h-4 w-4" />
                                Clear All
                            </button>
                        )}
                    </div>

                    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {/* Category */}
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-2">Category</label>
                            <select
                                value={filters.category || ""}
                                onChange={(e) => setFilters({ ...filters, category: e.target.value || undefined })}
                                className="w-full h-10 px-3 rounded-lg border-2 border-slate-200 focus:border-primary-500 focus:outline-none"
                            >
                                <option value="">All Categories</option>
                                <option value="food">Food & Beverage</option>
                                <option value="home">Home & Garden</option>
                                <option value="health">Health & Beauty</option>
                                <option value="office">Office Supplies</option>
                            </select>
                        </div>

                        {/* Vendor */}
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-2">Vendor</label>
                            <select
                                value={filters.vendor || ""}
                                onChange={(e) => setFilters({ ...filters, vendor: e.target.value || undefined })}
                                className="w-full h-10 px-3 rounded-lg border-2 border-slate-200 focus:border-primary-500 focus:outline-none"
                            >
                                <option value="">All Vendors</option>
                                <option value="1">London Coffee Co</option>
                                <option value="2">Fresh Market Ltd</option>
                                <option value="3">Urban Eats</option>
                            </select>
                        </div>

                        {/* Min Price */}
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-2">Min Price (£)</label>
                            <input
                                type="number"
                                value={filters.min_price || ""}
                                onChange={(e) =>
                                    setFilters({ ...filters, min_price: e.target.value ? parseFloat(e.target.value) : undefined })
                                }
                                placeholder="0.00"
                                className="w-full h-10 px-3 rounded-lg border-2 border-slate-200 focus:border-primary-500 focus:outline-none"
                            />
                        </div>

                        {/* Max Price */}
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-2">Max Price (£)</label>
                            <input
                                type="number"
                                value={filters.max_price || ""}
                                onChange={(e) =>
                                    setFilters({ ...filters, max_price: e.target.value ? parseFloat(e.target.value) : undefined })
                                }
                                placeholder="999.99"
                                className="w-full h-10 px-3 rounded-lg border-2 border-slate-200 focus:border-primary-500 focus:outline-none"
                            />
                        </div>

                        {/* In Stock Only */}
                        <div className="flex items-center">
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={filters.in_stock_only}
                                    onChange={(e) => setFilters({ ...filters, in_stock_only: e.target.checked })}
                                    className="w-5 h-5 rounded border-2 border-slate-300 text-primary-600 focus:ring-primary-500"
                                />
                                <span className="text-sm font-medium text-slate-700">In Stock Only</span>
                            </label>
                        </div>

                        {/* Sort By */}
                        <div className="sm:col-span-2 lg:col-span-3">
                            <label className="block text-sm font-bold text-slate-700 mb-2">Sort By</label>
                            <div className="flex gap-2">
                                {[
                                    { value: "name", label: "Name (A-Z)" },
                                    { value: "price_asc", label: "Price (Low to High)" },
                                    { value: "price_desc", label: "Price (High to Low)" },
                                    { value: "newest", label: "Newest First" },
                                ].map((option) => (
                                    <button
                                        key={option.value}
                                        onClick={() => setFilters({ ...filters, sort_by: option.value as any })}
                                        className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${filters.sort_by === option.value
                                                ? "bg-primary-600 text-white"
                                                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                            }`}
                                    >
                                        {option.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
