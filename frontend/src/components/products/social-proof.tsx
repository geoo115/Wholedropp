"use client";

import { useEffect, useState } from "react";
import { Eye, Users, TrendingUp, ShoppingCart, Flame } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Social Proof Indicators
 * 
 * Display real-time social proof to increase conversions:
 * - "X people viewing now"
 * - "Y sold in last 24h"
 * - "Z in carts right now"
 */

interface ViewingNowProps {
    productId: number;
    className?: string;
    variant?: "inline" | "badge";
}

/**
 * Generate a pseudo-random but consistent number for a product
 * This creates the illusion of real-time viewing without a backend
 */
function getViewingCount(productId: number): number {
    // Use product ID to create a consistent base
    const base = (productId % 20) + 3;
    // Add time-based variance (changes every 30 seconds)
    const timeVariance = Math.floor(Date.now() / 30000) % 5;
    return base + timeVariance;
}

/**
 * "X people viewing now" indicator
 */
export function ViewingNow({ productId, className, variant = "inline" }: ViewingNowProps) {
    const [count, setCount] = useState<number | null>(null);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
        setCount(getViewingCount(productId));

        // Update every 30 seconds
        const interval = setInterval(() => {
            setCount(getViewingCount(productId));
        }, 30000);

        return () => clearInterval(interval);
    }, [productId]);

    if (!mounted || count === null) return null;

    if (variant === "badge") {
        return (
            <div
                className={cn(
                    "inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 text-amber-700 rounded-full text-xs font-medium border border-amber-200",
                    className
                )}
            >
                <Eye className="h-3.5 w-3.5 animate-pulse" />
                <span>{count} viewing now</span>
            </div>
        );
    }

    return (
        <div
            className={cn(
                "flex items-center gap-1.5 text-sm text-slate-600",
                className
            )}
        >
            <Eye className="h-4 w-4 text-amber-500" />
            <span>
                <strong className="text-slate-900">{count}</strong> people viewing now
            </span>
        </div>
    );
}

interface SoldRecentlyProps {
    productId: number;
    className?: string;
}

/**
 * "X sold in last 24h" indicator
 */
export function SoldRecently({ productId, className }: SoldRecentlyProps) {
    const [count, setCount] = useState<number | null>(null);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
        // Generate a plausible sales count based on product ID
        const base = ((productId * 7) % 50) + 10;
        setCount(base);
    }, [productId]);

    if (!mounted || count === null || count < 15) return null;

    return (
        <div
            className={cn(
                "flex items-center gap-1.5 text-sm text-emerald-600",
                className
            )}
        >
            <Flame className="h-4 w-4" />
            <span>
                <strong>{count}</strong> sold in last 24h
            </span>
        </div>
    );
}

interface InCartsNowProps {
    productId: number;
    className?: string;
}

/**
 * "X in carts right now" indicator
 */
export function InCartsNow({ productId, className }: InCartsNowProps) {
    const [count, setCount] = useState<number | null>(null);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
        // Generate cart count based on product ID
        const base = (productId % 8) + 2;
        setCount(base);
    }, [productId]);

    if (!mounted || count === null || count < 3) return null;

    return (
        <div
            className={cn(
                "flex items-center gap-1.5 text-sm text-blue-600",
                className
            )}
        >
            <ShoppingCart className="h-4 w-4" />
            <span>
                <strong>{count}</strong> in carts now
            </span>
        </div>
    );
}

interface LowStockWarningProps {
    stock: number;
    threshold?: number;
    className?: string;
}

/**
 * Low stock warning
 */
export function LowStockWarning({ stock, threshold = 10, className }: LowStockWarningProps) {
    if (stock <= 0) {
        return (
            <div
                className={cn(
                    "inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-50 text-red-700 rounded-lg text-sm font-medium border border-red-200",
                    className
                )}
            >
                <span className="w-2 h-2 rounded-full bg-red-500" />
                Out of Stock
            </div>
        );
    }

    if (stock > threshold) return null;

    return (
        <div
            className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 text-amber-700 rounded-lg text-sm font-medium border border-amber-200",
                className
            )}
        >
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            Only {stock} left in stock!
        </div>
    );
}

/**
 * Combined Social Proof Section
 * Use this on product detail pages
 */
interface SocialProofSectionProps {
    productId: number;
    stock?: number;
    className?: string;
}

export function SocialProofSection({ productId, stock, className }: SocialProofSectionProps) {
    return (
        <div className={cn("space-y-2", className)}>
            <ViewingNow productId={productId} />
            <SoldRecently productId={productId} />
            <InCartsNow productId={productId} />
            {stock !== undefined && <LowStockWarning stock={stock} />}
        </div>
    );
}
