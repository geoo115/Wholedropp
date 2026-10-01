"use client";

import { TrendingDown, Check, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";

interface PriceComparisonProps {
    ourPrice: number;
    bookerPrice: number | null;
    variant?: "badge" | "inline" | "detailed" | "compact";
    className?: string;
}

export function PriceComparison({
    ourPrice,
    bookerPrice,
    variant = "badge",
    className,
}: PriceComparisonProps) {
    // No comparison if no benchmark price
    if (!bookerPrice || bookerPrice <= ourPrice) {
        return null;
    }

    const savings = bookerPrice - ourPrice;
    const savingsPercent = ((savings / bookerPrice) * 100).toFixed(0);

    if (variant === "compact") {
        return (
            <span className={cn(
                "inline-flex items-center gap-1 text-xs font-semibold text-emerald-600",
                className
            )}>
                <TrendingDown className="h-3 w-3" />
                {savingsPercent}% cheaper
            </span>
        );
    }

    if (variant === "badge") {
        return (
            <TooltipProvider>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <span className={cn(
                            "inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700 cursor-help",
                            className
                        )}>
                            <TrendingDown className="h-3 w-3" />
                            Save {savingsPercent}% vs Booker
                        </span>
                    </TooltipTrigger>
                    <TooltipContent className="bg-slate-900 text-white p-3 max-w-xs">
                        <p className="font-semibold mb-1">Price Comparison</p>
                        <div className="text-sm space-y-1">
                            <div className="flex justify-between gap-4">
                                <span className="text-slate-400">Booker price:</span>
                                <span className="line-through">£{bookerPrice.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between gap-4">
                                <span className="text-emerald-400">Our price:</span>
                                <span className="font-bold">£{ourPrice.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between gap-4 pt-1 border-t border-slate-700">
                                <span className="text-emerald-400">You save:</span>
                                <span className="font-bold text-emerald-400">£{savings.toFixed(2)}</span>
                            </div>
                        </div>
                    </TooltipContent>
                </Tooltip>
            </TooltipProvider>
        );
    }

    if (variant === "inline") {
        return (
            <div className={cn(
                "flex items-center gap-2 text-sm",
                className
            )}>
                <span className="text-slate-400 line-through">£{bookerPrice.toFixed(2)}</span>
                <span className="font-bold text-emerald-600">-{savingsPercent}%</span>
            </div>
        );
    }

    // detailed variant
    return (
        <div className={cn(
            "p-4 bg-emerald-50 border border-emerald-200 rounded-xl",
            className
        )}>
            <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center">
                    <Check className="h-4 w-4 text-white" />
                </div>
                <div>
                    <p className="font-semibold text-emerald-900">You're saving money!</p>
                    <p className="text-xs text-emerald-700">Compared to Booker wholesale</p>
                </div>
            </div>

            <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                    <p className="text-xs text-slate-500 mb-1">Booker</p>
                    <p className="text-lg font-semibold text-slate-400 line-through">
                        £{bookerPrice.toFixed(2)}
                    </p>
                </div>
                <div>
                    <p className="text-xs text-emerald-600 mb-1">Our Price</p>
                    <p className="text-lg font-bold text-emerald-600">
                        £{ourPrice.toFixed(2)}
                    </p>
                </div>
                <div>
                    <p className="text-xs text-emerald-600 mb-1">You Save</p>
                    <p className="text-lg font-bold text-emerald-600">
                        £{savings.toFixed(2)}
                    </p>
                </div>
            </div>
        </div>
    );
}

interface CartSavingsProps {
    items: Array<{
        quantity: number;
        product?: {
            our_price?: number;
            unit_price?: number;
            benchmark_price?: number | null;
        };
    }>;
    className?: string;
}

export function CartSavingsSummary({ items, className }: CartSavingsProps) {
    let totalBooker = 0;
    let totalOurs = 0;
    let comparableItems = 0;

    items.forEach((item) => {
        if (!item.product) return;

        const price = item.product.our_price || item.product.unit_price || 0;
        const benchmark = item.product.benchmark_price;

        if (benchmark && benchmark > price) {
            totalBooker += benchmark * item.quantity;
            totalOurs += price * item.quantity;
            comparableItems++;
        }
    });

    const totalSavings = totalBooker - totalOurs;
    const savingsPercent = totalBooker > 0
        ? ((totalSavings / totalBooker) * 100).toFixed(0)
        : "0";

    if (comparableItems === 0 || totalSavings <= 0) {
        return null;
    }

    return (
        <div className={cn(
            "p-4 bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-xl",
            className
        )}>
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center">
                        <TrendingDown className="h-5 w-5 text-white" />
                    </div>
                    <div>
                        <p className="font-semibold text-slate-900">
                            Saving <span className="text-emerald-600">£{totalSavings.toFixed(2)}</span> vs Booker
                        </p>
                        <p className="text-sm text-slate-500">
                            {savingsPercent}% off on {comparableItems} item{comparableItems > 1 ? "s" : ""}
                        </p>
                    </div>
                </div>
                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger>
                            <Info className="h-4 w-4 text-slate-400" />
                        </TooltipTrigger>
                        <TooltipContent>
                            <p className="text-sm">Compared to current Booker wholesale prices</p>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
            </div>
        </div>
    );
}
