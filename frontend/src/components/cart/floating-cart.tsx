"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingBag, X, ChevronUp, ArrowRight, Sparkles } from "lucide-react";
import { useCart } from "@/context/cart-context";
import { Button } from "@/components/ui/button";
import { formatGBP } from "@/lib/utils";

export function FloatingCart() {
    const pathname = usePathname();
    const { items, totalItems, subtotal } = useCart();
    const [isExpanded, setIsExpanded] = useState(false);
    const [isVisible, setIsVisible] = useState(false);
    const [animateAdd, setAnimateAdd] = useState(false);

    // Hide on cart/checkout pages
    const hideOnPages = ['/cart', '/checkout'];
    const shouldHide = hideOnPages.some(page => pathname.startsWith(page));

    // Show after first item added
    useEffect(() => {
        if (totalItems > 0 && !shouldHide) {
            setIsVisible(true);
        }
    }, [totalItems, shouldHide]);

    // Animate on item add
    useEffect(() => {
        if (totalItems > 0) {
            setAnimateAdd(true);
            const timer = setTimeout(() => setAnimateAdd(false), 500);
            return () => clearTimeout(timer);
        }
    }, [totalItems]);

    // Calculate savings (mock - 15% avg savings)
    const estimatedSavings = subtotal * 0.15;

    if (shouldHide || !isVisible || totalItems === 0) {
        return null;
    }

    return (
        <div className="fixed bottom-6 right-6 z-50">
            {/* Expanded View */}
            {isExpanded && (
                <div className="absolute bottom-full right-0 mb-3 w-80 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-scale-in">
                    {/* Header */}
                    <div className="bg-gradient-to-r from-primary-600 to-primary-700 text-white p-4">
                        <div className="flex items-center justify-between">
                            <h3 className="font-bold">Your Cart</h3>
                            <button
                                onClick={() => setIsExpanded(false)}
                                className="p-1 hover:bg-white/10 rounded transition-colors"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                        <p className="text-primary-100 text-sm mt-1">
                            {totalItems} {totalItems === 1 ? 'item' : 'items'}
                        </p>
                    </div>

                    {/* Items Preview */}
                    <div className="p-4 max-h-48 overflow-y-auto">
                        {items.slice(0, 3).map((item) => {
                            if (!item.product) return null;
                            return (
                                <div key={item.product.id} className="flex items-center gap-3 mb-3 last:mb-0">
                                    <div className="w-10 h-10 bg-slate-100 rounded-lg flex-shrink-0 flex items-center justify-center">
                                        <ShoppingBag className="h-4 w-4 text-slate-400" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-slate-900 truncate">{item.product.name}</p>
                                        <p className="text-xs text-slate-500">Qty: {item.quantity}</p>
                                    </div>
                                    <p className="text-sm font-bold text-slate-900">
                                        {formatGBP(item.product.our_price * item.quantity)}
                                    </p>
                                </div>
                            );
                        })}
                        {items.length > 3 && (
                            <p className="text-xs text-slate-500 text-center mt-2">
                                +{items.length - 3} more items
                            </p>
                        )}
                    </div>

                    {/* Savings */}
                    {estimatedSavings > 0 && (
                        <div className="mx-4 mb-4 bg-emerald-50 border border-emerald-100 rounded-lg px-3 py-2 flex items-center gap-2">
                            <Sparkles className="h-4 w-4 text-emerald-600" />
                            <span className="text-sm font-medium text-emerald-700">
                                You save: {formatGBP(estimatedSavings)}
                            </span>
                        </div>
                    )}

                    {/* Footer */}
                    <div className="p-4 border-t border-slate-100 bg-slate-50">
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-sm text-slate-600">Subtotal</span>
                            <span className="text-lg font-bold text-slate-900">{formatGBP(subtotal)}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <Link href="/cart">
                                <Button variant="secondary" className="w-full" size="sm">
                                    View Cart
                                </Button>
                            </Link>
                            <Link href="/checkout">
                                <Button className="w-full" size="sm">
                                    Checkout
                                    <ArrowRight className="h-4 w-4 ml-1" />
                                </Button>
                            </Link>
                        </div>
                    </div>
                </div>
            )}

            {/* Collapsed Button */}
            <button
                onClick={() => setIsExpanded(!isExpanded)}
                className={`relative flex items-center gap-3 bg-gradient-to-r from-primary-600 to-primary-700 text-white px-5 py-3 rounded-full shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105 ${animateAdd ? 'animate-bounce' : ''
                    }`}
            >
                {/* Pulse effect on add */}
                {animateAdd && (
                    <span className="absolute inset-0 rounded-full bg-white/30 animate-ping" />
                )}

                <div className="relative">
                    <ShoppingBag className="h-5 w-5" />
                    <span className="absolute -top-2 -right-2 w-5 h-5 bg-white text-primary-600 rounded-full text-xs font-bold flex items-center justify-center">
                        {totalItems}
                    </span>
                </div>

                <span className="font-bold">{formatGBP(subtotal)}</span>

                <ChevronUp className={`h-4 w-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
            </button>
        </div>
    );
}
