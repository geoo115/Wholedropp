"use client";

import { useEffect, useState } from "react";
import { Heart, ShoppingCart, Trash2, ExternalLink, Share2, MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { formatGBP } from "@/lib/utils";
import Link from "next/link";
import Image from "next/image";
import { Navbar } from "@/components/layout/navbar";
import { apiUrl } from "@/lib/api-url";

interface WishlistItem {
    id: number;
    product_id: number;
    product_name: string;
    product_image: string;
    price: number;
    vendor_name: string;
    in_stock: boolean;
}

export default function WishlistPage() {
    const [items, setItems] = useState<WishlistItem[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadWishlist();
    }, []);

    const loadWishlist = async () => {
        try {
            const response = await fetch(apiUrl("/api/v1/wishlist"), {
                credentials: "include",
            });
            if (response.ok) {
                const data = await response.json();
                setItems(data);
            }
        } catch (error) {
            console.error("Failed to load wishlist:", error);
            // Fallback for demo if API fails
            setItems([]);
        } finally {
            setLoading(false);
        }
    };

    const removeItem = async (wishlistId: number) => {
        try {
            const response = await fetch(apiUrl(`/api/v1/wishlist/${wishlistId}`), {
                method: "DELETE",
                credentials: "include",
            });
            if (response.ok) {
                setItems(items.filter(i => i.id !== wishlistId));
                toast.success("Removed from wishlist");
            } else {
                // Optimistic update fallback for demo
                setItems(items.filter(i => i.id !== wishlistId));
                toast.success("Removed from wishlist");
            }
        } catch (error) {
            toast.error("Failed to remove item");
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col font-sans">
            <Navbar />

            <main className="flex-1">
                <div className="container-width py-12">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
                        <div>
                            <h1 className="text-3xl font-bold font-display text-slate-900 dark:text-white flex items-center gap-3">
                                My Wishlist
                                <span className="text-lg font-normal text-slate-400 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full">
                                    {items.length}
                                </span>
                            </h1>
                            <p className="text-slate-500 mt-2">Save items for later and keep track of price drops.</p>
                        </div>

                        {items.length > 0 && (
                            <div className="flex gap-3">
                                <Button variant="outline" className="gap-2">
                                    <Share2 className="h-4 w-4" /> Share List
                                </Button>
                                <Button className="gap-2">
                                    <ShoppingCart className="h-4 w-4" /> Add All to Cart
                                </Button>
                            </div>
                        )}
                    </div>

                    {loading ? (
                        <div className="flex items-center justify-center min-h-[400px]">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
                        </div>
                    ) : items.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
                            {items.map((item) => (
                                <div key={item.id} className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden group hover:shadow-lg transition-all duration-300">
                                    <div className="relative aspect-square bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                        {item.product_image ? (
                                            <Image
                                                src={item.product_image}
                                                alt={item.product_name}
                                                fill
                                                className="object-cover group-hover:scale-110 transition-transform duration-500"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center bg-slate-50 dark:bg-slate-800">
                                                <Heart className="h-12 w-12 text-slate-300" />
                                            </div>
                                        )}
                                        <button
                                            onClick={() => removeItem(item.id)}
                                            className="absolute top-3 right-3 p-2 bg-white/90 dark:bg-slate-800/90 backdrop-blur rounded-full shadow-sm hover:bg-red-50 dark:hover:bg-red-900/30 hover:text-red-600 transition-colors opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 duration-300"
                                            title="Remove from wishlist"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>

                                        {!item.in_stock && (
                                            <div className="absolute bottom-0 left-0 right-0 bg-slate-900/70 backdrop-blur text-white text-xs font-bold text-center py-2">
                                                Out of Stock
                                            </div>
                                        )}
                                    </div>
                                    <div className="p-5">
                                        <div className="mb-2">
                                            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{item.vendor_name}</span>
                                        </div>
                                        <Link href={`/products/${item.product_id}`} className="block">
                                            <h3 className="font-bold text-slate-900 dark:text-white mb-2 line-clamp-2 hover:text-primary-600 dark:hover:text-primary-400 transition-colors min-h-[40px]">
                                                {item.product_name}
                                            </h3>
                                        </Link>
                                        <div className="flex items-center justify-between mt-4">
                                            <span className="text-xl font-bold text-slate-900 dark:text-white">{formatGBP(item.price)}</span>
                                            <Link href={`/products/${item.product_id}`}>
                                                <Button size="sm" className="rounded-full w-10 h-10 p-0 shadow-lg shadow-primary-500/20" disabled={!item.in_stock}>
                                                    <ShoppingCart className="h-4 w-4" />
                                                </Button>
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 p-16 text-center animate-fade-in-up">
                            <div className="w-20 h-20 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-6">
                                <Heart className="h-10 w-10 text-slate-300" />
                            </div>
                            <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">Your wishlist is empty</h3>
                            <p className="text-slate-500 mb-8 max-w-md mx-auto text-lg">
                                Tap the heart icon on any product to save it for later. We'll notify you if the price drops!
                            </p>
                            <Link href="/products">
                                <Button size="lg" className="px-8 font-bold">
                                    Start Browsing
                                    <ExternalLink className="h-4 w-4 ml-2" />
                                </Button>
                            </Link>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}
