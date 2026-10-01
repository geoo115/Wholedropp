"use client";

import React from "react";

interface VATSummary {
    rate: number;
    net_amount: number;
    vat_amount: number;
}

interface VATBreakdownProps {
    vatBreakdown: VATSummary[];
    netTotal: number;
    grossTotal: number;
    className?: string;
}

export default function VATBreakdown({
    vatBreakdown,
    netTotal,
    grossTotal,
    className = "",
}: VATBreakdownProps) {
    const totalVAT = vatBreakdown.reduce((sum, item) => sum + item.vat_amount, 0);

    const getRateDescription = (rate: number) => {
        switch (rate) {
            case 0:
                return "Zero rated";
            case 5:
                return "Reduced rate";
            case 20:
                return "Standard rate";
            default:
                return `${rate}%`;
        }
    };

    return (
        <div className={`bg-gray-50 rounded-lg p-4 ${className}`}>
            <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z" />
                </svg>
                UK VAT Breakdown
            </h4>

            {/* Net Amount */}
            <div className="flex justify-between text-sm text-gray-600 mb-2">
                <span>Net (excl. VAT)</span>
                <span>£{netTotal.toFixed(2)}</span>
            </div>

            {/* VAT by Rate */}
            {vatBreakdown.map((item, index) => (
                <div key={index} className="flex justify-between text-sm text-gray-600 mb-1">
                    <span className="flex items-center gap-2">
                        <span className="text-xs bg-gray-200 px-2 py-0.5 rounded">
                            {item.rate}%
                        </span>
                        {getRateDescription(item.rate)}
                    </span>
                    <span>£{item.vat_amount.toFixed(2)}</span>
                </div>
            ))}

            {/* Total VAT */}
            <div className="flex justify-between text-sm font-medium text-gray-700 pt-2 border-t mt-2">
                <span>Total VAT</span>
                <span>£{totalVAT.toFixed(2)}</span>
            </div>

            {/* Gross Total */}
            <div className="flex justify-between text-base font-bold text-gray-900 pt-2 mt-2 border-t border-gray-300">
                <span>Total (incl. VAT)</span>
                <span>£{grossTotal.toFixed(2)}</span>
            </div>

            {/* Info text */}
            <p className="text-xs text-gray-400 mt-3">
                Prices shown include UK VAT where applicable
            </p>
        </div>
    );
}
