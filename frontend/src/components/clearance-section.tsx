"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ImageWithFallback } from "@/components/ui/image-with-fallback";
import { API_URL } from "@/lib/constants";
import { Flame, Clock, ArrowRight, Sparkles, TrendingDown, Package } from "lucide-react";

interface ClearanceProduct {
    id: number;
    name: string;
    our_price: number;
    original_price?: number;
    image_url?: string;
    vendor_name: string;
    is_clearance: boolean;
    expiry_date?: string;
    discount_percentage: number;
    days_until_expiry?: number;
}

interface ClearanceSectionProps {
    limit?: number;
    className?: string;
}

export default function ClearanceSection({ limit = 10, className = "" }: ClearanceSectionProps) {
    const [products, setProducts] = useState<ClearanceProduct[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        fetchClearanceProducts();
    }, [limit]);

    const fetchClearanceProducts = async () => {
        try {
            const response = await fetch(`${API_URL}/products/clearance?limit=${limit}`);
            if (!response.ok) {
                throw new Error("Failed to fetch clearance products");
            }
            const json = await response.json();
            const rawProducts = json.products || json.data?.products || [];
            const normalizedProducts = rawProducts.map((p: any) => ({
                ...p,
                our_price: p.our_price ?? p.unit_price ?? p.price ?? 0,
                original_price: p.original_price ?? p.benchmark_price,
                vendor_name: p.vendor_name ?? p.category_name ?? '',
            }));
            setProducts(normalizedProducts);
        } catch (err) {
            setError("Could not load clearance products");
            console.error("Failed to fetch clearance products:", err);
        } finally {
            setLoading(false);
        }
    };

    const getExpiryBadge = (daysUntilExpiry?: number) => {
        if (!daysUntilExpiry) return null;

        if (daysUntilExpiry <= 7) {
            return (
                <span className="absolute top-2 right-2 bg-gradient-to-r from-red-500 to-rose-600 text-white text-xs px-3 py-1.5 rounded-full font-bold shadow-lg flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {daysUntilExpiry}d left
                </span>
            );
        }

        if (daysUntilExpiry <= 30) {
            return (
                <span className="absolute top-2 right-2 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs px-3 py-1.5 rounded-full font-bold shadow-lg flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {daysUntilExpiry}d left
                </span>
            );
        }

        return null;
    };

    if (loading) {
        return (
            <div className={`${className}`}>
                {/* Header Skeleton */}
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-12 h-12 bg-gradient-to-br from-orange-400 to-red-500 rounded-2xl flex items-center justify-center animate-pulse">
                        <Flame className="h-6 w-6 text-white" />
                    </div>
                    <div>
                        <div className="h-6 w-32 bg-slate-200 rounded-lg animate-pulse mb-1" />
                        <div className="h-4 w-48 bg-slate-200 rounded-lg animate-pulse" />
                    </div>
                </div>
                {/* Product Skeletons */}
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {[1, 2, 3, 4, 5].map((i) => (
                        <div key={i} className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-100">
                            <div className="aspect-square bg-gradient-to-br from-slate-100 to-slate-200 animate-pulse" />
                            <div className="p-4">
                                <div className="h-3 bg-slate-200 rounded w-1/2 mb-2 animate-pulse" />
                                <div className="h-4 bg-slate-200 rounded w-full mb-3 animate-pulse" />
                                <div className="h-5 bg-slate-200 rounded w-1/3 animate-pulse" />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    if (error || products.length === 0) {
        return null;
    }

    return (
        <div className={`${className}`}>
            {/* Header - Enhanced */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-gradient-to-br from-orange-400 via-red-500 to-rose-600 rounded-2xl flex items-center justify-center shadow-lg shadow-red-500/25">
                        <Flame className="h-6 w-6 text-white" />
                    </div>
                    <div>
                        <h2 className="text-2xl font-black text-slate-900 flex items-center gap-2">
                            Flash Sales
                            <Sparkles className="h-5 w-5 text-amber-500" />
                        </h2>
                        <p className="text-slate-500 text-sm font-medium">Short-dated stock at huge discounts</p>
                    </div>
                </div>
                <Link
                    href="/products?clearance=true"
                    className="group inline-flex items-center gap-2 text-primary-600 hover:text-primary-700 font-bold text-sm bg-primary-50 hover:bg-primary-100 px-4 py-2 rounded-full transition-all"
                >
                    View All
                    <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Link>
            </div>

            {/* Products Grid - Enhanced */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-5">
                {products.map((product, index) => (
                    <Link
                        key={product.id}
                        href={`/products/${product.id}`}
                        className="group bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-500 border border-slate-100 hover:border-red-200 transform hover:-translate-y-1"
                        style={{ animationDelay: `${index * 50}ms` }}
                    >
                        {/* Image */}
                        <div className="relative aspect-square bg-gradient-to-br from-slate-50 to-slate-100 overflow-hidden">
                            {/* Gradient Overlay */}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-[1]" />

                            <ImageWithFallback
                                src={product.image_url || ""}
                                alt={product.name}
                                fill
                                className="object-cover group-hover:scale-110 transition-transform duration-700"
                                fallbackType="product"
                                fallbackText={product.name}
                            />

                            {/* Discount Badge - Top Left */}
                            {product.discount_percentage > 0 && (
                                <span className="absolute top-3 left-3 z-10 bg-gradient-to-r from-red-500 to-rose-600 text-white text-xs px-3 py-1.5 rounded-full font-bold shadow-lg flex items-center gap-1">
                                    <TrendingDown className="h-3 w-3" />
                                    {product.discount_percentage}% OFF
                                </span>
                            )}

                            {/* Expiry Badge - Top Right */}
                            {getExpiryBadge(product.days_until_expiry)}
                        </div>

                        {/* Details - Enhanced */}
                        <div className="p-4">
                            <p className="text-xs text-primary-600 font-bold uppercase tracking-wider mb-1 truncate">
                                {product.vendor_name}
                            </p>
                            <h3 className="font-bold text-slate-900 text-sm line-clamp-2 mb-3 group-hover:text-primary-600 transition-colors min-h-[2.5rem]">
                                {product.name}
                            </h3>

                            <div className="flex items-baseline gap-2">
                                <span className="text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-rose-600">
                                    £{(product.our_price ?? 0).toFixed(2)}
                                </span>
                                {product.original_price && product.original_price > (product.our_price ?? 0) && (
                                    <span className="text-sm text-slate-400 line-through font-medium">
                                        £{(product.original_price ?? 0).toFixed(2)}
                                    </span>
                                )}
                            </div>
                        </div>
                    </Link>
                ))}
            </div>
        </div>
    );
}
