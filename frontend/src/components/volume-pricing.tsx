"use client";

import React from "react";

interface ProductTier {
    min_qty: number;
    unit_price: number;
}

interface VolumePricingProps {
    tiers: ProductTier[];
    currentQty: number;
    basePrice: number;
    className?: string;
}

export default function VolumePricing({
    tiers,
    currentQty,
    basePrice,
    className = "",
}: VolumePricingProps) {
    if (!tiers || tiers.length === 0) {
        return null;
    }

    // Sort tiers by min_qty
    const sortedTiers = [...tiers].sort((a, b) => a.min_qty - b.min_qty);

    // Find current tier
    const getCurrentTier = () => {
        for (let i = sortedTiers.length - 1; i >= 0; i--) {
            if (currentQty >= sortedTiers[i].min_qty) {
                return sortedTiers[i];
            }
        }
        return null;
    };

    // Find next tier
    const getNextTier = () => {
        for (const tier of sortedTiers) {
            if (currentQty < tier.min_qty) {
                return tier;
            }
        }
        return null;
    };

    const currentTier = getCurrentTier();
    const nextTier = getNextTier();
    const qtyToNextTier = nextTier ? nextTier.min_qty - currentQty : 0;

    const getSavingsPercent = (tierPrice: number) => {
        return Math.round(((basePrice - tierPrice) / basePrice) * 100);
    };

    return (
        <div className={`bg-amber-50 rounded-lg p-4 border border-amber-200 ${className}`}>
            <div className="flex items-center gap-2 mb-3">
                <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <h4 className="font-medium text-amber-800">Buy More, Save More!</h4>
            </div>

            {/* Tiers */}
            <div className="space-y-2">
                {/* Base price */}
                <div className={`flex justify-between items-center text-sm ${!currentTier ? "font-medium text-amber-900" : "text-amber-700"
                    }`}>
                    <span className="flex items-center gap-2">
                        {!currentTier && <span className="w-2 h-2 bg-amber-500 rounded-full" />}
                        1-{sortedTiers[0].min_qty - 1} units
                    </span>
                    <span>£{basePrice.toFixed(2)} each</span>
                </div>

                {sortedTiers.map((tier, index) => {
                    const isCurrentTier = currentTier?.min_qty === tier.min_qty;
                    const nextTierQty = sortedTiers[index + 1]?.min_qty;
                    const rangeEnd = nextTierQty ? nextTierQty - 1 : "+";

                    return (
                        <div
                            key={tier.min_qty}
                            className={`flex justify-between items-center text-sm ${isCurrentTier ? "font-medium text-amber-900" : "text-amber-700"
                                }`}
                        >
                            <span className="flex items-center gap-2">
                                {isCurrentTier && <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />}
                                {tier.min_qty}{rangeEnd && rangeEnd !== "+" ? `-${rangeEnd}` : "+"} units
                            </span>
                            <span className="flex items-center gap-2">
                                £{tier.unit_price.toFixed(2)} each
                                <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">
                                    Save {getSavingsPercent(tier.unit_price)}%
                                </span>
                            </span>
                        </div>
                    );
                })}
            </div>

            {/* Next tier prompt */}
            {nextTier && qtyToNextTier > 0 && (
                <div className="mt-3 pt-3 border-t border-amber-200">
                    <p className="text-sm text-amber-800">
                        <span className="font-semibold">Add {qtyToNextTier} more</span> to get{" "}
                        <span className="font-semibold text-emerald-600">
                            {getSavingsPercent(nextTier.unit_price)}% off
                        </span>
                        !
                    </p>
                </div>
            )}
        </div>
    );
}
