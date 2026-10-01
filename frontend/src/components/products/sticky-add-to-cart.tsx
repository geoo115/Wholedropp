"use client";

import { useState, useEffect } from "react";
import { ShoppingCart, Minus, Plus, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatGBP } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface StickyAddToCartProps {
    productName: string;
    price: number;
    comparePrice?: number;
    isInStock: boolean;
    onAddToCart: (quantity: number) => void;
    isAdding?: boolean;
    minQuantity?: number;
    maxQuantity?: number;
    className?: string;
}

/**
 * Sticky Add-to-Cart Bar for Mobile
 * 
 * Fixed bottom bar that appears on scroll with:
 * - Product name + price
 * - Quantity selector
 * - Add to Cart button
 * - Shows only on mobile
 */
export function StickyAddToCart({
    productName,
    price,
    comparePrice,
    isInStock,
    onAddToCart,
    isAdding = false,
    minQuantity = 1,
    maxQuantity = 100,
    className,
}: StickyAddToCartProps) {
    const [quantity, setQuantity] = useState(minQuantity);
    const [isVisible, setIsVisible] = useState(false);
    const [justAdded, setJustAdded] = useState(false);

    useEffect(() => {
        const handleScroll = () => {
            // Show sticky bar after scrolling past 300px
            setIsVisible(window.scrollY > 300);
        };

        window.addEventListener("scroll", handleScroll);
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    const handleAdd = () => {
        onAddToCart(quantity);
        setJustAdded(true);
        setTimeout(() => setJustAdded(false), 2000);
    };

    const increment = () => setQuantity((q) => Math.min(q + 1, maxQuantity));
    const decrement = () => setQuantity((q) => Math.max(q - 1, minQuantity));

    if (!isInStock) return null;

    return (
        <div
            className={cn(
                "fixed bottom-0 left-0 right-0 z-50 transform transition-transform duration-300 md:hidden",
                isVisible ? "translate-y-0" : "translate-y-full",
                className
            )}
        >
            <div className="bg-white border-t border-slate-200 shadow-lg px-4 py-3 safe-area-pb">
                <div className="flex items-center gap-3">
                    {/* Price & Name */}
                    <div className="flex-1 min-w-0">
                        <p className="text-xs text-slate-500 truncate">{productName}</p>
                        <div className="flex items-baseline gap-2">
                            <span className="text-lg font-bold text-slate-900">
                                {formatGBP(price)}
                            </span>
                            {comparePrice && comparePrice > price && (
                                <span className="text-sm text-slate-400 line-through">
                                    {formatGBP(comparePrice)}
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Quantity Selector */}
                    <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden">
                        <button
                            onClick={decrement}
                            disabled={quantity <= minQuantity}
                            className="p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                        >
                            <Minus className="h-4 w-4" />
                        </button>
                        <span className="px-3 text-sm font-semibold text-slate-900 min-w-[2.5rem] text-center">
                            {quantity}
                        </span>
                        <button
                            onClick={increment}
                            disabled={quantity >= maxQuantity}
                            className="p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                        >
                            <Plus className="h-4 w-4" />
                        </button>
                    </div>

                    {/* Add to Cart Button */}
                    <Button
                        onClick={handleAdd}
                        disabled={isAdding}
                        className={cn(
                            "shrink-0 px-6",
                            justAdded && "bg-emerald-600 hover:bg-emerald-600"
                        )}
                    >
                        {justAdded ? (
                            <>
                                <Check className="h-4 w-4 mr-1" />
                                Added
                            </>
                        ) : isAdding ? (
                            <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                        ) : (
                            <>
                                <ShoppingCart className="h-4 w-4 mr-1" />
                                Add
                            </>
                        )}
                    </Button>
                </div>
            </div>
        </div>
    );
}

/**
 * Desktop Sticky Add-to-Cart (appears in sidebar on scroll)
 */
interface DesktopStickyCartProps {
    productName: string;
    price: number;
    imageUrl?: string;
    isInStock: boolean;
    onAddToCart: () => void;
    isAdding?: boolean;
    className?: string;
}

export function DesktopStickyCart({
    productName,
    price,
    imageUrl,
    isInStock,
    onAddToCart,
    isAdding = false,
    className,
}: DesktopStickyCartProps) {
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const handleScroll = () => {
            setIsVisible(window.scrollY > 500);
        };

        window.addEventListener("scroll", handleScroll);
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    if (!isInStock) return null;

    return (
        <div
            className={cn(
                "fixed top-24 right-6 w-72 bg-white rounded-xl shadow-lg border border-slate-200 p-4 transition-all duration-300 hidden lg:block z-40",
                isVisible
                    ? "opacity-100 translate-x-0"
                    : "opacity-0 translate-x-10 pointer-events-none",
                className
            )}
        >
            <div className="flex items-center gap-3 mb-3">
                {imageUrl && (
                    <div className="w-12 h-12 rounded-lg bg-slate-100 overflow-hidden shrink-0">
                        <img
                            src={imageUrl}
                            alt={productName}
                            className="w-full h-full object-cover"
                        />
                    </div>
                )}
                <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                        {productName}
                    </p>
                    <p className="text-lg font-bold text-slate-900">{formatGBP(price)}</p>
                </div>
            </div>
            <Button onClick={onAddToCart} disabled={isAdding} className="w-full">
                {isAdding ? (
                    <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                ) : (
                    <>
                        <ShoppingCart className="h-4 w-4 mr-2" />
                        Add to Cart
                    </>
                )}
            </Button>
        </div>
    );
}
