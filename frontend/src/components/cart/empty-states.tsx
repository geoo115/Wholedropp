"use client";

import Link from "next/link";
import { ShoppingCart, ArrowRight, Package, Gift, TrendingUp, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface EmptyCartProps {
    className?: string;
}

/**
 * Enhanced Empty Cart State
 * 
 * Shows when cart is empty with:
 * - Engaging illustration/icon
 * - Clear CTA to browse products
 * - Quick links to popular categories
 * - Optional: Recently viewed products
 */
export function EmptyCart({ className }: EmptyCartProps) {
    const categories = [
        { name: "Coffee & Tea", href: "/products?category=coffee", icon: "☕" },
        { name: "Dairy & Eggs", href: "/products?category=dairy", icon: "🥛" },
        { name: "Bakery", href: "/products?category=bakery", icon: "🥐" },
        { name: "Pantry Essentials", href: "/products?category=pantry", icon: "🥫" },
    ];

    return (
        <div className={cn("bg-white rounded-2xl border border-slate-200 p-12", className)}>
            <div className="max-w-md mx-auto text-center">
                {/* Animated Icon */}
                <div className="relative w-32 h-32 mx-auto mb-8">
                    <div className="absolute inset-0 bg-gradient-to-br from-primary-100 to-primary-50 rounded-full animate-pulse" />
                    <div className="absolute inset-4 bg-white rounded-full shadow-sm flex items-center justify-center">
                        <ShoppingCart className="h-12 w-12 text-primary-400" />
                    </div>
                    {/* Floating particles */}
                    <Sparkles className="absolute top-0 right-0 h-5 w-5 text-amber-400 animate-bounce" style={{ animationDelay: "0.5s" }} />
                    <Gift className="absolute bottom-2 left-0 h-4 w-4 text-emerald-400 animate-bounce" style={{ animationDelay: "0.7s" }} />
                </div>

                {/* Title & Description */}
                <h2 className="text-2xl font-bold text-slate-900 mb-3">
                    Your cart is empty
                </h2>
                <p className="text-slate-500 mb-8">
                    Looks like you haven't added anything yet. Browse our wholesale catalog to find great deals for your business.
                </p>

                {/* Primary CTA */}
                <Link href="/products">
                    <Button size="lg" className="px-8 mb-8">
                        Start Shopping
                        <ArrowRight className="h-5 w-5 ml-2" />
                    </Button>
                </Link>

                {/* Quick Category Links */}
                <div className="pt-8 border-t border-slate-100">
                    <p className="text-sm text-slate-400 mb-4">Popular categories</p>
                    <div className="grid grid-cols-2 gap-3">
                        {categories.map((cat) => (
                            <Link
                                key={cat.name}
                                href={cat.href}
                                className="flex items-center gap-3 px-4 py-3 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors group"
                            >
                                <span className="text-xl">{cat.icon}</span>
                                <span className="text-sm font-medium text-slate-700 group-hover:text-slate-900">
                                    {cat.name}
                                </span>
                            </Link>
                        ))}
                    </div>
                </div>

                {/* Browse Deals Link */}
                <Link
                    href="/deals"
                    className="inline-flex items-center gap-2 mt-6 text-sm text-primary-600 hover:underline"
                >
                    <TrendingUp className="h-4 w-4" />
                    Check out today's deals
                </Link>
            </div>
        </div>
    );
}

/**
 * Empty Wishlist State
 */
export function EmptyWishlist({ className }: { className?: string }) {
    return (
        <div className={cn("bg-white rounded-2xl border border-slate-200 p-12 text-center", className)}>
            <div className="relative w-24 h-24 mx-auto mb-6">
                <div className="absolute inset-0 bg-gradient-to-br from-pink-100 to-rose-50 rounded-full" />
                <div className="absolute inset-3 bg-white rounded-full shadow-sm flex items-center justify-center">
                    <Gift className="h-10 w-10 text-rose-400" />
                </div>
            </div>

            <h2 className="text-xl font-bold text-slate-900 mb-2">
                No saved items yet
            </h2>
            <p className="text-slate-500 mb-6 max-w-sm mx-auto">
                Save your favorite products to purchase later. Just click the heart icon on any product.
            </p>

            <Link href="/products">
                <Button>
                    <Package className="h-4 w-4 mr-2" />
                    Browse Products
                </Button>
            </Link>
        </div>
    );
}

/**
 * Empty Orders State
 */
export function EmptyOrders({ className }: { className?: string }) {
    return (
        <div className={cn("bg-white rounded-2xl border border-slate-200 p-12 text-center", className)}>
            <div className="relative w-24 h-24 mx-auto mb-6">
                <div className="absolute inset-0 bg-gradient-to-br from-blue-100 to-indigo-50 rounded-full" />
                <div className="absolute inset-3 bg-white rounded-full shadow-sm flex items-center justify-center">
                    <Package className="h-10 w-10 text-blue-400" />
                </div>
            </div>

            <h2 className="text-xl font-bold text-slate-900 mb-2">
                No orders yet
            </h2>
            <p className="text-slate-500 mb-6 max-w-sm mx-auto">
                Once you place an order, you'll be able to track it here.
            </p>

            <Link href="/products">
                <Button>
                    <ShoppingCart className="h-4 w-4 mr-2" />
                    Start Shopping
                </Button>
            </Link>
        </div>
    );
}
