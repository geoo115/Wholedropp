"use client";

import React, { useState, useEffect } from "react";
import { useAuthReady } from "@/context/auth-context";
import { useCart } from "@/context/cart-context";
import { api, type FrequentItem } from "@/lib/api";
import { RefreshCw, Plus, Package } from "lucide-react";
import { cn } from "@/lib/utils";
import { ImageWithFallback } from "@/components/ui/image-with-fallback";

interface QuickReorderProps {
    className?: string;
}

export default function QuickReorder({ className = "" }: QuickReorderProps) {
    const [items, setItems] = useState<FrequentItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [adding, setAdding] = useState(false);
    const { addToCart } = useCart();
    const { isAuthReady, isAuthenticated } = useAuthReady();

    useEffect(() => {
        if (isAuthReady && isAuthenticated) {
            fetchFrequentItems();
        } else if (isAuthReady && !isAuthenticated) {
            setLoading(false);
        }
    }, [isAuthReady, isAuthenticated]);

    const fetchFrequentItems = async () => {
        try {
            const response = await api.getFrequentItems();
            if (response.success && response.data) {
                setItems(response.data);
            } else {
                setItems([]);
            }
        } catch (err) {
            setItems([]);
        } finally {
            setLoading(false);
        }
    };

    const handleAddAllToCart = async () => {
        if (items.length === 0) return;

        setAdding(true);
        try {
            for (const item of items) {
                const response = await fetch(`/api/v1/products/${item.product_id}`);
                if (response.ok) {
                    const productData = await response.json();
                    addToCart(productData.data, item.avg_quantity);
                }
            }
        } catch (err) {
            console.error("Failed to add items to cart:", err);
        } finally {
            setAdding(false);
        }
    };

    if (loading) {
        return (
            <div className={cn("card p-6", className)}>
                <div className="animate-pulse space-y-4">
                    <div className="h-6 bg-slate-100 dark:bg-slate-800 rounded w-1/3" />
                    {[1, 2, 3].map((i) => (
                        <div key={i} className="h-14 bg-slate-50 dark:bg-slate-700 rounded-xl" />
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className={cn("glass-card p-5 h-full flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800", className)}>
            <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <RefreshCw className="h-5 w-5 text-primary-500" />
                    Quick Reorder
                </h3>
                <button
                    onClick={handleAddAllToCart}
                    disabled={adding}
                    className="text-xs font-bold text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 bg-primary-50 dark:bg-primary-900/20 hover:bg-primary-100 dark:hover:bg-primary-900/40 px-3 py-1.5 rounded-lg transition-colors"
                >
                    {adding ? "Adding..." : "Add All"}
                </button>
            </div>

            <div className="grid grid-cols-2 gap-3 flex-1 content-start">
                {(Array.isArray(items) ? items : []).slice(0, 4).map((item) => (
                    <div
                        key={item.product_id}
                        className="group relative flex flex-col p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 hover:border-primary-200 dark:hover:border-primary-600 hover:shadow-md transition-all cursor-pointer"
                        title={item.product_name}
                        onClick={() => addToCart({ id: item.product_id } as any, 1)}
                    >
                        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                            <div className="bg-primary-600 text-white p-1 rounded-full shadow-sm">
                                <Plus className="h-3 w-3" />
                            </div>
                        </div>

                        <div className="w-full aspect-square rounded-lg bg-white dark:bg-slate-700 mb-2 overflow-hidden border border-slate-100 dark:border-slate-600 relative">
                            {item.image_url ? (
                                <ImageWithFallback
                                    src={item.image_url}
                                    alt={item.product_name}
                                    fill
                                    className="object-cover group-hover:scale-110 transition-transform duration-500"
                                    fallbackType="product"
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center bg-slate-50 dark:bg-slate-800">
                                    <Package className="h-6 w-6 text-slate-300 dark:text-slate-600" />
                                </div>
                            )}
                        </div>

                        <div className="mt-auto">
                            <p className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1 mb-0.5">
                                {item.product_name}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-white/60 truncate">
                                {item.vendor_name}
                            </p>
                        </div>
                    </div>
                ))}
            </div>

            <button className="w-full mt-4 py-2 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-white/60 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors border border-transparent hover:border-slate-200 dark:hover:border-slate-700">
                View All Favorites
            </button>
        </div>
    );
}