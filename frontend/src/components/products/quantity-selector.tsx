"use client";

import { Minus, Plus, Package } from "lucide-react";
import { formatGBP } from "@/lib/utils";

interface QuantitySelectorProps {
    quantity: number;
    onChange: (qty: number) => void;
    unitPrice: number;
    unitsPerCase?: number;
    minQuantity?: number;
    maxQuantity?: number;
}

export function QuantitySelector({
    quantity,
    onChange,
    unitPrice,
    unitsPerCase = 12,
    minQuantity = 1,
    maxQuantity = 999,
}: QuantitySelectorProps) {
    const subtotal = quantity * unitPrice;

    // Calculate savings based on tier (simplified)
    const getSavingsPercent = (qty: number) => {
        if (qty >= 50) return 27;
        if (qty >= 25) return 19;
        if (qty >= 10) return 11;
        return 0;
    };

    const savingsPercent = getSavingsPercent(quantity);
    const basePrice = unitPrice / (1 - savingsPercent / 100);
    const savings = savingsPercent > 0 ? (basePrice - unitPrice) * quantity : 0;

    const handleChange = (newQty: number) => {
        const clampedQty = Math.max(minQuantity, Math.min(maxQuantity, newQty));
        onChange(clampedQty);
    };

    return (
        <div className="space-y-4">
            {/* Quantity Control */}
            <div className="flex items-center gap-4">
                <label className="text-sm font-medium text-slate-700">Quantity:</label>

                <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm">
                    <button
                        onClick={() => handleChange(quantity - 1)}
                        disabled={quantity <= minQuantity}
                        className="p-3 hover:bg-slate-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <Minus className="h-5 w-5 text-slate-600" />
                    </button>

                    <input
                        type="number"
                        value={quantity}
                        onChange={(e) => handleChange(parseInt(e.target.value) || minQuantity)}
                        className="w-16 text-center font-bold text-slate-900 text-lg border-x border-slate-200 py-2 focus:outline-none"
                        min={minQuantity}
                        max={maxQuantity}
                    />

                    <button
                        onClick={() => handleChange(quantity + 1)}
                        disabled={quantity >= maxQuantity}
                        className="p-3 hover:bg-slate-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <Plus className="h-5 w-5 text-slate-600" />
                    </button>
                </div>
            </div>

            {/* Quick Add Buttons */}
            <div className="flex flex-wrap gap-2">
                <button
                    onClick={() => handleChange(quantity + 1)}
                    className="px-3 py-2 text-sm font-semibold bg-slate-100 hover:bg-primary-100 hover:text-primary-700 rounded-lg transition-colors"
                >
                    +1
                </button>
                <button
                    onClick={() => handleChange(quantity + 5)}
                    className="px-3 py-2 text-sm font-semibold bg-slate-100 hover:bg-primary-100 hover:text-primary-700 rounded-lg transition-colors"
                >
                    +5
                </button>
                <button
                    onClick={() => handleChange(quantity + 10)}
                    className="px-3 py-2 text-sm font-semibold bg-slate-100 hover:bg-primary-100 hover:text-primary-700 rounded-lg transition-colors"
                >
                    +10
                </button>
                <button
                    onClick={() => handleChange(quantity + unitsPerCase)}
                    className="px-3 py-2 text-sm font-semibold bg-slate-100 hover:bg-primary-100 hover:text-primary-700 rounded-lg transition-colors flex items-center gap-1"
                >
                    <Package className="h-4 w-4" />
                    +{unitsPerCase} (Case)
                </button>
            </div>

            {/* Subtotal & Savings */}
            <div className="bg-slate-50 rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-600">Subtotal:</span>
                    <span className="text-2xl font-bold text-slate-900">{formatGBP(subtotal)}</span>
                </div>

                {savings > 0 && (
                    <div className="flex items-center justify-between bg-emerald-50 border border-emerald-100 rounded-lg px-3 py-2">
                        <span className="text-sm font-medium text-emerald-700">You save:</span>
                        <span className="text-lg font-bold text-emerald-600">{formatGBP(savings)} ({savingsPercent}%)</span>
                    </div>
                )}
            </div>
        </div>
    );
}
