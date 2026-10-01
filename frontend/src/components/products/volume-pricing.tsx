"use client";

import { Check } from "lucide-react";
import { formatGBP } from "@/lib/utils";

interface PricingTier {
    minQty: number;
    maxQty: number | null;
    price: number;
    discount: number;
}

interface VolumePricingProps {
    basePrice: number;
    currentQuantity: number;
    onTierSelect?: (qty: number) => void;
}

// Generate pricing tiers based on base price
function generateTiers(basePrice: number): PricingTier[] {
    return [
        { minQty: 1, maxQty: 9, price: basePrice, discount: 0 },
        { minQty: 10, maxQty: 24, price: basePrice * 0.89, discount: 11 },
        { minQty: 25, maxQty: 49, price: basePrice * 0.81, discount: 19 },
        { minQty: 50, maxQty: null, price: basePrice * 0.73, discount: 27 },
    ];
}

export function VolumePricing({ basePrice, currentQuantity, onTierSelect }: VolumePricingProps) {
    const tiers = generateTiers(basePrice);

    // Find current tier
    const currentTier = tiers.find(tier =>
        currentQuantity >= tier.minQty && (tier.maxQty === null || currentQuantity <= tier.maxQty)
    ) || tiers[0];

    return (
        <div className="bg-gradient-to-br from-slate-50 to-white rounded-xl border border-slate-200 overflow-hidden">
            {/* Header */}
            <div className="bg-slate-900 text-white px-4 py-3">
                <h3 className="font-bold text-sm uppercase tracking-wide flex items-center gap-2">
                    <span className="text-amber-400">💰</span>
                    Volume Pricing
                </h3>
                <p className="text-slate-300 text-xs mt-0.5">Buy more, save more</p>
            </div>

            {/* Tiers */}
            <div className="divide-y divide-slate-100">
                {tiers.map((tier, index) => {
                    const isActive = tier.minQty === currentTier.minQty;
                    const isClickable = tier.minQty > currentQuantity;

                    return (
                        <button
                            key={index}
                            onClick={() => isClickable && onTierSelect?.(tier.minQty)}
                            disabled={!isClickable && !isActive}
                            className={`w-full px-4 py-3 flex items-center justify-between transition-all ${isActive
                                    ? 'bg-primary-50 border-l-4 border-primary-500'
                                    : isClickable
                                        ? 'hover:bg-slate-50 cursor-pointer'
                                        : 'opacity-60'
                                }`}
                        >
                            <div className="flex items-center gap-3">
                                {isActive && (
                                    <div className="w-5 h-5 bg-primary-500 rounded-full flex items-center justify-center">
                                        <Check className="h-3 w-3 text-white" />
                                    </div>
                                )}
                                <div className={!isActive ? 'ml-8' : ''}>
                                    <p className={`text-sm font-semibold ${isActive ? 'text-primary-700' : 'text-slate-700'}`}>
                                        {tier.maxQty
                                            ? `${tier.minQty}-${tier.maxQty} units`
                                            : `${tier.minQty}+ units`
                                        }
                                    </p>
                                </div>
                            </div>

                            <div className="text-right">
                                <p className={`font-bold ${isActive ? 'text-primary-600' : 'text-slate-900'}`}>
                                    {formatGBP(tier.price)}/unit
                                </p>
                                {tier.discount > 0 && (
                                    <span className={`text-xs font-semibold px-1.5 py-0.5 rounded ${isActive
                                            ? 'bg-primary-100 text-primary-700'
                                            : 'bg-emerald-100 text-emerald-700'
                                        }`}>
                                        {tier.discount}% OFF
                                    </span>
                                )}
                            </div>
                        </button>
                    );
                })}
            </div>

            {/* Current Tier Indicator */}
            <div className="px-4 py-3 bg-gradient-to-r from-primary-600 to-primary-700 text-white">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <span className="text-primary-200 text-sm">Your tier:</span>
                        <span className="font-bold">
                            {currentTier.maxQty
                                ? `${currentTier.minQty}-${currentTier.maxQty} units`
                                : `${currentTier.minQty}+ units`
                            }
                        </span>
                    </div>
                    {currentTier.discount > 0 && (
                        <span className="bg-white/20 px-2 py-0.5 rounded-full text-xs font-bold">
                            Saving {currentTier.discount}%
                        </span>
                    )}
                </div>
            </div>
        </div>
    );
}
