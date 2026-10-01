"use client";

import { formatGBP } from "@/lib/utils";

interface VATBreakdownProps {
    subtotalExVAT: number;
    vatBreakdown: {
        "20": number;
        "5": number;
        "0": number;
        exempt: number;
    };
    total: number;
    deliveryFee: number;
}

export function VATBreakdown({ subtotalExVAT, vatBreakdown, total, deliveryFee }: VATBreakdownProps) {
    const totalVAT = vatBreakdown["20"] + vatBreakdown["5"];

    return (
        <div className="bg-slate-50 dark:bg-slate-900 rounded-xl p-5 space-y-3 border border-slate-200/60 dark:border-slate-700">
            <h3 className="font-semibold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                <span className="text-lg">Order Summary</span>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-normal">(VAT Breakdown)</span>
            </h3>

            {/* Subtotal */}
            <div className="flex justify-between text-sm">
                <span className="text-slate-600 dark:text-slate-400">
                    Subtotal (excl. VAT)
                </span>
                <span className="font-semibold tabular-nums text-slate-900 dark:text-white">{formatGBP(subtotalExVAT)}</span>
            </div>

            {/* VAT Breakdown */}
            <div className="space-y-2 py-2 border-y border-slate-200 dark:border-slate-700">
                {vatBreakdown["20"] > 0 && (
                    <div className="flex justify-between text-sm">
                        <span className="text-slate-600 dark:text-slate-400 flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-primary-500"></span>
                            VAT @ 20% (standard)
                        </span>
                        <span className="font-medium tabular-nums text-slate-900 dark:text-white">{formatGBP(vatBreakdown["20"])}</span>
                    </div>
                )}

                {vatBreakdown["5"] > 0 && (
                    <div className="flex justify-between text-sm">
                        <span className="text-slate-600 dark:text-slate-400 flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-accent-500"></span>
                            VAT @ 5% (reduced rate)
                        </span>
                        <span className="font-medium tabular-nums text-slate-900 dark:text-white">{formatGBP(vatBreakdown["5"])}</span>
                    </div>
                )}

                {vatBreakdown["0"] > 0 && (
                    <div className="flex justify-between text-sm text-slate-500 dark:text-slate-500">
                        <span className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
                            Zero-rated items
                        </span>
                        <span className="tabular-nums">{formatGBP(0)}</span>
                    </div>
                )}

                {vatBreakdown.exempt > 0 && (
                    <div className="flex justify-between text-sm text-slate-500 dark:text-slate-500">
                        <span className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
                            VAT exempt items
                        </span>
                        <span className="tabular-nums">{formatGBP(0)}</span>
                    </div>
                )}
            </div>

            {/* Total VAT */}
            {totalVAT > 0 && (
                <div className="flex justify-between text-sm font-medium">
                    <span className="text-slate-700 dark:text-slate-300">Total VAT</span>
                    <span className="text-slate-900 dark:text-white tabular-nums">{formatGBP(totalVAT)}</span>
                </div>
            )}

            {/* Delivery Fee */}
            <div className="flex justify-between text-sm">
                <span className="text-slate-600 dark:text-slate-400">Delivery</span>
                <span className={deliveryFee === 0 ? "text-accent-600 font-medium" : "font-medium tabular-nums text-slate-900 dark:text-slate-200"}>
                    {deliveryFee === 0 ? "Free" : formatGBP(deliveryFee)}
                </span>
            </div>

            {/* Total */}
            <div className="border-t border-slate-200 dark:border-slate-700 pt-3 mt-2">
                <div className="flex justify-between items-baseline">
                    <span className="font-bold text-lg text-slate-900 dark:text-white">
                        Total (incl. VAT)
                    </span>
                    <span className="font-black text-2xl text-primary-600 dark:text-primary-400 tabular-nums">
                        {formatGBP(total)}
                    </span>
                </div>
            </div>

            {/* VAT Notice */}
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    MTD-compliant VAT invoice will be available after order completion
                </p>
            </div>
        </div>
    );
}
