"use client";

import { useState, useEffect } from "react";
import { MapPin, ChevronDown, Plus } from "lucide-react";

interface Address {
    id: number;
    user_id: number;
    label: string;
    line1: string;
    line2?: string;
    city: string;
    postcode: string;
    is_default: boolean;
}

interface LocationSelectorProps {
    selectedAddress: Address | null;
    onSelect: (address: Address) => void;
    onAddNew?: () => void;
}

export function LocationSelector({ selectedAddress, onSelect, onAddNew }: LocationSelectorProps) {
    const [addresses, setAddresses] = useState<Address[]>([]);
    const [isOpen, setIsOpen] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchAddresses();
    }, []);

    const fetchAddresses = async () => {
        try {
            const res = await fetch("/api/addresses");
            const data = await res.json();
            const addressList = data.addresses || [];
            setAddresses(addressList);

            // Auto-select default address if none selected
            if (!selectedAddress && addressList.length > 0) {
                const defaultAddr = addressList.find((a: Address) => a.is_default) || addressList[0];
                onSelect(defaultAddr);
            }
        } catch (error) {
            console.error("Failed to fetch addresses:", error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="bg-slate-50 dark:bg-slate-900 rounded-xl p-4 border border-slate-200 dark:border-slate-700 animate-pulse">
                <div className="h-6 bg-slate-200 dark:bg-slate-700 rounded w-1/3 mb-2"></div>
                <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-2/3"></div>
            </div>
        );
    }

    if (addresses.length === 0) {
        return (
            <div className="bg-slate-50 dark:bg-slate-900 rounded-xl p-6 border border-slate-200 dark:border-slate-700 text-center">
                <MapPin className="w-12 h-12 mx-auto text-slate-400 mb-3" />
                <p className="text-slate-600 dark:text-slate-400 mb-3">
                    No delivery locations saved
                </p>
                {onAddNew && (
                    <button onClick={onAddNew} className="btn-primary">
                        <Plus className="w-4 h-4 mr-2" />
                        Add Delivery Location
                    </button>
                )}
            </div>
        );
    }

    return (
        <div className="relative">
            {/* Header */}
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Delivery Location
            </label>

            {/* Selected Address Display */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full bg-white dark:bg-slate-800 rounded-xl p-4 border-2 border-slate-200 dark:border-slate-700 hover:border-primary-400 dark:hover:border-primary-600 transition-all text-left"
            >
                <div className="flex items-start justify-between">
                    <div className="flex-1">
                        {selectedAddress ? (
                            <>
                                <div className="flex items-center gap-2 mb-1">
                                    <MapPin className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                                    <span className="font-semibold text-slate-900 dark:text-white">
                                        {selectedAddress.label || "Delivery Address"}
                                    </span>
                                    {selectedAddress.is_default && (
                                        <span className="px-2 py-0.5 text-xs font-medium bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded-full">
                                            Default
                                        </span>
                                    )}
                                </div>
                                <div className="text-sm text-slate-600 dark:text-slate-400 ml-6">
                                    <p>{selectedAddress.line1}</p>
                                    {selectedAddress.line2 && <p>{selectedAddress.line2}</p>}
                                    <p>
                                        {selectedAddress.city}, {selectedAddress.postcode}
                                    </p>
                                </div>
                            </>
                        ) : (
                            <span className="text-slate-500">Select delivery location</span>
                        )}
                    </div>
                    <ChevronDown
                        className={`w-5 h-5 text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""
                            }`}
                    />
                </div>
            </button>

            {/* Dropdown */}
            {isOpen && (
                <>
                    {/* Backdrop */}
                    <div
                        className="fixed inset-0 z-10"
                        onClick={() => setIsOpen(false)}
                    />

                    {/* Dropdown Menu */}
                    <div className="absolute z-20 w-full mt-2 bg-white dark:bg-slate-800 rounded-xl shadow-premium-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                        <div className="max-h-80 overflow-y-auto">
                            {addresses.map((address) => (
                                <button
                                    key={address.id}
                                    onClick={() => {
                                        onSelect(address);
                                        setIsOpen(false);
                                    }}
                                    className={`w-full p-4 text-left hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors border-b border-slate-100 dark:border-slate-700 last:border-0 ${selectedAddress?.id === address.id
                                            ? "bg-primary-50 dark:bg-primary-900/20"
                                            : ""
                                        }`}
                                >
                                    <div className="flex items-start gap-3">
                                        <div
                                            className={`w-5 h-5 rounded-full border-2 flex items-center justify-center mt-0.5 ${selectedAddress?.id === address.id
                                                    ? "border-primary-500 bg-primary-500"
                                                    : "border-slate-300 dark:border-slate-600"
                                                }`}
                                        >
                                            {selectedAddress?.id === address.id && (
                                                <div className="w-2 h-2 bg-white rounded-full" />
                                            )}
                                        </div>
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className="font-semibold text-slate-900 dark:text-white">
                                                    {address.label || "Unnamed Location"}
                                                </span>
                                                {address.is_default && (
                                                    <span className="px-2 py-0.5 text-xs font-medium bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded-full">
                                                        Default
                                                    </span>
                                                )}
                                            </div>
                                            <div className="text-sm text-slate-600 dark:text-slate-400">
                                                <p>{address.line1}</p>
                                                {address.line2 && <p>{address.line2}</p>}
                                                <p>
                                                    {address.city}, {address.postcode}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </button>
                            ))}
                        </div>

                        {/* Add New Button */}
                        {onAddNew && (
                            <button
                                onClick={() => {
                                    onAddNew();
                                    setIsOpen(false);
                                }}
                                className="w-full p-4 text-left border-t border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
                            >
                                <div className="flex items-center gap-3 text-primary-600 dark:text-primary-400 font-medium">
                                    <Plus className="w-5 h-5" />
                                    <span>Add new location</span>
                                </div>
                            </button>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}
