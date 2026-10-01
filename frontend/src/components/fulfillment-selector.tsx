"use client";

import React from "react";

interface FulfillmentSelectorProps {
    fulfillmentType: "DELIVERY" | "COLLECT";
    onChange: (type: "DELIVERY" | "COLLECT") => void;
    allowPickup: boolean;
    deliveryFee: number;
    className?: string;
}

export default function FulfillmentSelector({
    fulfillmentType,
    onChange,
    allowPickup,
    deliveryFee,
    className = "",
}: FulfillmentSelectorProps) {
    return (
        <div className={`${className}`}>
            <h4 className="font-medium text-gray-900 mb-3">How would you like to receive your order?</h4>

            <div className="grid grid-cols-2 gap-3">
                {/* Delivery Option */}
                <button
                    type="button"
                    onClick={() => onChange("DELIVERY")}
                    className={`p-4 rounded-xl border-2 transition-all ${fulfillmentType === "DELIVERY"
                            ? "border-emerald-500 bg-emerald-50"
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                >
                    <div className="flex flex-col items-center text-center">
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-2 ${fulfillmentType === "DELIVERY" ? "bg-emerald-500" : "bg-gray-100"
                            }`}>
                            <svg
                                className={`w-6 h-6 ${fulfillmentType === "DELIVERY" ? "text-white" : "text-gray-500"}`}
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 14v3m4-3v3m4-3v3M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4V10z" />
                            </svg>
                        </div>
                        <span className={`font-medium ${fulfillmentType === "DELIVERY" ? "text-emerald-700" : "text-gray-700"}`}>
                            Delivery
                        </span>
                        {deliveryFee > 0 ? (
                            <span className="text-sm text-gray-500">+£{deliveryFee.toFixed(2)}</span>
                        ) : (
                            <span className="text-sm text-emerald-600">Free</span>
                        )}
                    </div>
                </button>

                {/* Click & Collect Option */}
                <button
                    type="button"
                    onClick={() => allowPickup && onChange("COLLECT")}
                    disabled={!allowPickup}
                    className={`p-4 rounded-xl border-2 transition-all ${!allowPickup
                            ? "border-gray-100 bg-gray-50 opacity-50 cursor-not-allowed"
                            : fulfillmentType === "COLLECT"
                                ? "border-emerald-500 bg-emerald-50"
                                : "border-gray-200 hover:border-gray-300"
                        }`}
                >
                    <div className="flex flex-col items-center text-center">
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-2 ${!allowPickup
                                ? "bg-gray-100"
                                : fulfillmentType === "COLLECT"
                                    ? "bg-emerald-500"
                                    : "bg-gray-100"
                            }`}>
                            <svg
                                className={`w-6 h-6 ${!allowPickup
                                        ? "text-gray-400"
                                        : fulfillmentType === "COLLECT"
                                            ? "text-white"
                                            : "text-gray-500"
                                    }`}
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                        </div>
                        <span className={`font-medium ${!allowPickup
                                ? "text-gray-400"
                                : fulfillmentType === "COLLECT"
                                    ? "text-emerald-700"
                                    : "text-gray-700"
                            }`}>
                            Click & Collect
                        </span>
                        {allowPickup ? (
                            <span className="text-sm text-emerald-600">Save on delivery!</span>
                        ) : (
                            <span className="text-sm text-gray-400">Not available</span>
                        )}
                    </div>
                </button>
            </div>

            {/* Info Box */}
            {fulfillmentType === "COLLECT" && allowPickup && (
                <div className="mt-3 p-3 bg-blue-50 rounded-lg flex items-start gap-3">
                    <svg className="w-5 h-5 text-blue-500 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <div className="text-sm text-blue-700">
                        <p className="font-medium">Collection Information</p>
                        <p>You'll receive a 4-digit PIN to collect your order. Show this PIN to the vendor when picking up.</p>
                    </div>
                </div>
            )}
        </div>
    );
}
