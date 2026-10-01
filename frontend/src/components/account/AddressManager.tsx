"use client";

import { useState, useEffect } from "react";
import { Plus, Edit2, Trash2, MapPin, Check } from "lucide-react";

interface Address {
    id: number;
    user_id: number;
    label: string;
    line1: string;
    line2?: string;
    city: string;
    postcode: string;
    is_default: boolean;
    created_at: string;
    updated_at: string;
}

export function AddressManager() {
    const [addresses, setAddresses] = useState<Address[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editingAddress, setEditingAddress] = useState<Address | null>(null);

    useEffect(() => {
        fetchAddresses();
    }, []);

    const fetchAddresses = async () => {
        try {
            const res = await fetch("/api/addresses");
            const data = await res.json();
            setAddresses(data.addresses || []);
        } catch (error) {
            console.error("Failed to fetch addresses:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleSetDefault = async (addressId: number) => {
        try {
            await fetch(`/api/addresses/${addressId}/set-default`, {
                method: "POST",
            });
            fetchAddresses();
        } catch (error) {
            console.error("Failed to set default:", error);
        }
    };

    const handleDelete = async (addressId: number) => {
        if (!confirm("Are you sure you want to delete this address?")) return;

        try {
            await fetch(`/api/addresses/${addressId}`, {
                method: "DELETE",
            });
            fetchAddresses();
        } catch (error) {
            console.error("Failed to delete address:", error);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center p-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {/* Header */}
            <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                    Delivery Locations
                </h2>
                <button
                    onClick={() => {
                        setEditingAddress(null);
                        setShowModal(true);
                    }}
                    className="btn-primary flex items-center gap-2"
                >
                    <Plus className="w-4 h-4" />
                    Add New Location
                </button>
            </div>

            {/* Address List */}
            {addresses.length === 0 ? (
                <div className="text-center py-12 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
                    <MapPin className="w-12 h-12 mx-auto text-slate-400 mb-4" />
                    <p className="text-slate-600 dark:text-slate-400 mb-4">
                        No delivery locations saved yet
                    </p>
                    <button
                        onClick={() => setShowModal(true)}
                        className="btn-primary"
                    >
                        Add Your First Location
                    </button>
                </div>
            ) : (
                <div className="grid gap-4">
                    {addresses.map((address) => (
                        <div
                            key={address.id}
                            className={`
                bg-white dark:bg-slate-800 rounded-xl p-5 border-2 transition-all
                ${address.is_default
                                    ? "border-primary-500 shadow-premium"
                                    : "border-slate-200 dark:border-slate-700 hover:border-primary-300"
                                }
              `}
                        >
                            <div className="flex items-start justify-between">
                                {/* Address Info */}
                                <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-2">
                                        <button
                                            onClick={() => handleSetDefault(address.id)}
                                            className={`
                        w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all
                        ${address.is_default
                                                    ? "border-primary-500 bg-primary-500"
                                                    : "border-slate-300 dark:border-slate-600 hover:border-primary-400"
                                                }
                      `}
                                        >
                                            {address.is_default && (
                                                <Check className="w-3 h-3 text-white" />
                                            )}
                                        </button>
                                        <h3 className="font-semibold text-lg text-slate-900 dark:text-white">
                                            {address.label || "Unnamed Location"}
                                        </h3>
                                        {address.is_default && (
                                            <span className="px-2 py-0.5 text-xs font-medium bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded-full">
                                                Default
                                            </span>
                                        )}
                                    </div>

                                    <div className="text-slate-600 dark:text-slate-400 space-y-0.5 ml-8">
                                        <p>{address.line1}</p>
                                        {address.line2 && <p>{address.line2}</p>}
                                        <p>
                                            {address.city}, {address.postcode}
                                        </p>
                                    </div>
                                </div>

                                {/* Actions */}
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={() => {
                                            setEditingAddress(address);
                                            setShowModal(true);
                                        }}
                                        className="p-2 text-slate-600 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
                                        title="Edit address"
                                    >
                                        <Edit2 className="w-4 h-4" />
                                    </button>
                                    {!address.is_default && (
                                        <button
                                            onClick={() => handleDelete(address.id)}
                                            className="p-2 text-slate-600 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                                            title="Delete address"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Add/Edit Modal */}
            {showModal && (
                <AddressModal
                    address={editingAddress}
                    onClose={() => {
                        setShowModal(false);
                        setEditingAddress(null);
                    }}
                    onSave={() => {
                        setShowModal(false);
                        setEditingAddress(null);
                        fetchAddresses();
                    }}
                />
            )}
        </div>
    );
}

// Address Modal Component
function AddressModal({
    address,
    onClose,
    onSave,
}: {
    address: Address | null;
    onClose: () => void;
    onSave: () => void;
}) {
    const [formData, setFormData] = useState({
        label: address?.label || "",
        line1: address?.line1 || "",
        line2: address?.line2 || "",
        city: address?.city || "",
        postcode: address?.postcode || "",
        is_default: address?.is_default || false,
    });
    const [saving, setSaving] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);

        try {
            const url = address
                ? `/api/addresses/${address.id}`
                : "/api/addresses";
            const method = address ? "PUT" : "POST";

            await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(formData),
            });

            onSave();
        } catch (error) {
            console.error("Failed to save address:", error);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-md w-full p-6 shadow-premium-xl">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4">
                    {address ? "Edit Location" : "Add New Location"}
                </h3>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                            Location Name
                        </label>
                        <input
                            type="text"
                            value={formData.label}
                            onChange={(e) =>
                                setFormData({ ...formData, label: e.target.value })
                            }
                            placeholder="e.g., Main Shop, Branch 2"
                            className="input-premium w-full"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                            Address Line 1 *
                        </label>
                        <input
                            type="text"
                            value={formData.line1}
                            onChange={(e) =>
                                setFormData({ ...formData, line1: e.target.value })
                            }
                            placeholder="123 High Street"
                            required
                            className="input-premium w-full"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                            Address Line 2
                        </label>
                        <input
                            type="text"
                            value={formData.line2}
                            onChange={(e) =>
                                setFormData({ ...formData, line2: e.target.value })
                            }
                            placeholder="Optional"
                            className="input-premium w-full"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                City *
                            </label>
                            <input
                                type="text"
                                value={formData.city}
                                onChange={(e) =>
                                    setFormData({ ...formData, city: e.target.value })
                                }
                                placeholder="London"
                                required
                                className="input-premium w-full"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                Postcode *
                            </label>
                            <input
                                type="text"
                                value={formData.postcode}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        postcode: e.target.value.toUpperCase(),
                                    })
                                }
                                placeholder="E1 4AA"
                                required
                                className="input-premium w-full"
                            />
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            id="is_default"
                            checked={formData.is_default}
                            onChange={(e) =>
                                setFormData({ ...formData, is_default: e.target.checked })
                            }
                            className="w-4 h-4 text-primary-600 rounded"
                        />
                        <label
                            htmlFor="is_default"
                            className="text-sm text-slate-700 dark:text-slate-300"
                        >
                            Set as default delivery location
                        </label>
                    </div>

                    <div className="flex gap-3 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 px-4 py-2 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={saving}
                            className="flex-1 btn-primary"
                        >
                            {saving ? "Saving..." : address ? "Update" : "Add Location"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
