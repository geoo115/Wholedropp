"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2, Store, Edit2, Save, X, DollarSign, TrendingUp, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { formatGBP } from "@/lib/utils";
import { apiUrl } from "@/lib/api-url";

interface VendorDetail {
    id: number;
    name: string;
    contact_name: string;
    contact_email: string;
    contact_phone: string;
    address: string;
    commission_rate: number;
    min_order_value: number;
    delivery_fee: number;
    status: string;
    rating: number;
    is_active: boolean;
    created_at: string;
    updated_at: string;
    total_orders: number;
    total_revenue: number;
    total_commission: number;
    total_products: number;
    active_products: number;
    average_order_value: number;
}

interface Payout {
    id: number;
    amount: number;
    status: string;
    orders_count: number;
    gross_amount: number;
    commission_amount: number;
    net_amount: number;
    created_at: string;
    paid_at?: string;
}

export default function VendorDetailPage() {
    const params = useParams();
    const router = useRouter();
    const vendorID = parseInt(params.id as string);

    const [vendor, setVendor] = useState<VendorDetail | null>(null);
    const [payouts, setPayouts] = useState<Payout[]>([]);
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);

    const [editForm, setEditForm] = useState({
        name: "",
        contact_name: "",
        contact_email: "",
        contact_phone: "",
        address: "",
        min_order_value: 0,
        delivery_fee: 0,
        status: "",
    });

    useEffect(() => {
        loadVendor();
        loadPayouts();
    }, [vendorID]);

    const loadVendor = async () => {
        try {
            setLoading(true);
            const response = await fetch(apiUrl(`/api/v1/admin/vendors/${vendorID}/detail`), {
                credentials: "include",
            });

            if (response.ok) {
                const data = await response.json();
                setVendor(data);
                setEditForm({
                    name: data.name || "",
                    contact_name: data.contact_name || "",
                    contact_email: data.contact_email || "",
                    contact_phone: data.contact_phone || "",
                    address: data.address || "",
                    min_order_value: data.min_order_value || 0,
                    delivery_fee: data.delivery_fee || 0,
                    status: data.status || "",
                });
            } else {
                toast.error("Vendor not found");
                router.push("/admin/vendors");
            }
        } catch (err) {
            console.error("Failed to load vendor:", err);
            toast.error("Failed to load vendor");
        } finally {
            setLoading(false);
        }
    };

    const loadPayouts = async () => {
        try {
            const response = await fetch(apiUrl(`/api/v1/admin/vendors/${vendorID}/payouts?limit=10`), {
                credentials: "include",
            });
            if (response.ok) {
                const data = await response.json();
                setPayouts(data || []);
            }
        } catch (err) {
            console.error("Failed to load payouts:", err);
        }
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            const response = await fetch(apiUrl(`/api/v1/admin/vendors/${vendorID}/detail`), {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify(editForm),
            });

            if (response.ok) {
                await loadVendor();
                setEditing(false);
                toast.success("Vendor updated successfully");
            } else {
                toast.error("Failed to update vendor");
            }
        } catch (err) {
            console.error("Failed to update vendor:", err);
            toast.error("Failed to update vendor");
        } finally {
            setSaving(false);
        }
    };

    const handleUpdateCommission = async () => {
        const newRate = prompt("Enter new commission rate (%):", vendor?.commission_rate.toString());
        if (!newRate) return;

        try {
            const response = await fetch(apiUrl(`/api/v1/admin/vendors/${vendorID}/commission`), {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ commission_rate: parseFloat(newRate) }),
            });

            if (response.ok) {
                await loadVendor();
                toast.success("Commission rate updated");
            } else {
                toast.error("Failed to update commission rate");
            }
        } catch (err) {
            console.error("Failed to update commission:", err);
            toast.error("Failed to update commission");
        }
    };

    const getStatusBadge = (status: string) => {
        const styles = {
            active: "bg-green-100 text-green-800 border-green-200",
            pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
            suspended: "bg-red-100 text-red-800 border-red-200",
        };
        return styles[status as keyof typeof styles] || styles.pending;
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
            </div>
        );
    }

    if (!vendor) {
        return (
            <div className="text-center py-12">
                <p className="text-slate-500">Vendor not found</p>
            </div>
        );
    }

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                    <Link
                        href="/admin/vendors"
                        className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-700 transition-colors"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        <span className="text-sm font-medium">Back to Vendors</span>
                    </Link>
                </div>
                {!editing ? (
                    <Button onClick={() => setEditing(true)} className="flex items-center gap-2">
                        <Edit2 className="h-4 w-4" />
                        Edit Vendor
                    </Button>
                ) : (
                    <div className="flex gap-2">
                        <Button onClick={handleSave} disabled={saving}>
                            <Save className="h-4 w-4 mr-2" />
                            {saving ? "Saving..." : "Save"}
                        </Button>
                        <Button onClick={() => setEditing(false)} variant="outline">
                            <X className="h-4 w-4 mr-2" />
                            Cancel
                        </Button>
                    </div>
                )}
            </div>

            <div>
                <h1 className="text-2xl font-bold font-display text-slate-900">{vendor.name}</h1>
                <p className="text-slate-500 mt-1">Vendor ID: {vendor.id}</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column - Vendor Info */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Vendor Info Card */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                        <div className="flex items-start gap-6 mb-6">
                            <div className="w-20 h-20 rounded-full bg-blue-100 flex items-center justify-center">
                                <Store className="h-10 w-10 text-blue-600" />
                            </div>
                            <div className="flex-1">
                                <div className="flex items-center gap-3 mb-2">
                                    <h2 className="text-xl font-bold text-slate-900">{vendor.name}</h2>
                                    <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getStatusBadge(vendor.status)}`}>
                                        {vendor.status}
                                    </span>
                                </div>
                                <p className="text-slate-600">{vendor.contact_email}</p>
                                <div className="flex items-center gap-2 mt-2">
                                    <span className="text-yellow-500">★</span>
                                    <span className="font-medium">{vendor.rating.toFixed(1)}</span>
                                </div>
                            </div>
                        </div>

                        {editing ? (
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Business Name</label>
                                    <input
                                        type="text"
                                        value={editForm.name}
                                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Contact Name</label>
                                    <input
                                        type="text"
                                        value={editForm.contact_name}
                                        onChange={(e) => setEditForm({ ...editForm, contact_name: e.target.value })}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                                    <input
                                        type="email"
                                        value={editForm.contact_email}
                                        onChange={(e) => setEditForm({ ...editForm, contact_email: e.target.value })}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
                                    <input
                                        type="text"
                                        value={editForm.contact_phone}
                                        onChange={(e) => setEditForm({ ...editForm, contact_phone: e.target.value })}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                    />
                                </div>
                                <div className="col-span-2">
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Address</label>
                                    <textarea
                                        value={editForm.address}
                                        onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                                        rows={2}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Min Order Value (£)</label>
                                    <input
                                        type="number"
                                        value={editForm.min_order_value}
                                        onChange={(e) => setEditForm({ ...editForm, min_order_value: parseFloat(e.target.value) })}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Delivery Fee (£)</label>
                                    <input
                                        type="number"
                                        value={editForm.delivery_fee}
                                        onChange={(e) => setEditForm({ ...editForm, delivery_fee: parseFloat(e.target.value) })}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                    />
                                </div>
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 gap-4 text-sm">
                                <div>
                                    <p className="text-slate-500">Contact Name</p>
                                    <p className="font-medium text-slate-900">{vendor.contact_name || "N/A"}</p>
                                </div>
                                <div>
                                    <p className="text-slate-500">Phone</p>
                                    <p className="font-medium text-slate-900">{vendor.contact_phone || "N/A"}</p>
                                </div>
                                <div className="col-span-2">
                                    <p className="text-slate-500">Address</p>
                                    <p className="font-medium text-slate-900">{vendor.address || "N/A"}</p>
                                </div>
                                <div>
                                    <p className="text-slate-500">Min Order Value</p>
                                    <p className="font-medium text-slate-900">{formatGBP(vendor.min_order_value)}</p>
                                </div>
                                <div>
                                    <p className="text-slate-500">Delivery Fee</p>
                                    <p className="font-medium text-slate-900">{formatGBP(vendor.delivery_fee)}</p>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Payout History */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                        <div className="flex items-center gap-3 mb-6">
                            <DollarSign className="h-5 w-5 text-emerald-600" />
                            <h3 className="font-semibold text-slate-900">Recent Payouts</h3>
                        </div>

                        {payouts.length > 0 ? (
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead>
                                        <tr className="border-b border-slate-200">
                                            <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Date</th>
                                            <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Orders</th>
                                            <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Gross</th>
                                            <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Commission</th>
                                            <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Net</th>
                                            <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {payouts.map((payout) => (
                                            <tr key={payout.id} className="border-b border-slate-100 hover:bg-slate-50">
                                                <td className="py-3 px-4 text-sm">{new Date(payout.created_at).toLocaleDateString()}</td>
                                                <td className="py-3 px-4">{payout.orders_count}</td>
                                                <td className="py-3 px-4 font-medium">{formatGBP(payout.gross_amount)}</td>
                                                <td className="py-3 px-4 text-orange-600">-{formatGBP(payout.commission_amount)}</td>
                                                <td className="py-3 px-4 font-medium text-green-600">{formatGBP(payout.net_amount)}</td>
                                                <td className="py-3 px-4">
                                                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                                        {payout.status}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <p className="text-slate-500 text-center py-8">No payouts yet</p>
                        )}
                    </div>
                </div>

                {/* Right Column - Stats & Commission */}
                <div className="space-y-6">
                    {/* Statistics */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                        <div className="flex items-center gap-3 mb-4">
                            <TrendingUp className="h-5 w-5 text-emerald-600" />
                            <h3 className="font-semibold text-slate-900">Performance</h3>
                        </div>
                        <div className="space-y-4">
                            <div>
                                <p className="text-sm text-slate-500">Total Orders</p>
                                <p className="text-2xl font-bold text-slate-900">{vendor.total_orders}</p>
                            </div>
                            <div>
                                <p className="text-sm text-slate-500">Total Revenue</p>
                                <p className="text-2xl font-bold text-slate-900">{formatGBP(vendor.total_revenue)}</p>
                            </div>
                            <div>
                                <p className="text-sm text-slate-500">Total Commission</p>
                                <p className="text-2xl font-bold text-orange-600">{formatGBP(vendor.total_commission)}</p>
                            </div>
                            <div>
                                <p className="text-sm text-slate-500">Average Order</p>
                                <p className="text-2xl font-bold text-slate-900">{formatGBP(vendor.average_order_value)}</p>
                            </div>
                        </div>
                    </div>

                    {/* Commission */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                        <div className="flex items-center gap-3 mb-4">
                            <DollarSign className="h-5 w-5 text-emerald-600" />
                            <h3 className="font-semibold text-slate-900">Commission</h3>
                        </div>
                        <div className="space-y-4">
                            <div>
                                <p className="text-sm text-slate-500">Commission Rate</p>
                                <p className="text-3xl font-bold text-slate-900">{vendor.commission_rate}%</p>
                                <button
                                    onClick={handleUpdateCommission}
                                    className="text-sm text-emerald-600 hover:text-emerald-700 mt-1"
                                >
                                    Adjust Rate
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Products */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                        <div className="flex items-center gap-3 mb-4">
                            <Package className="h-5 w-5 text-emerald-600" />
                            <h3 className="font-semibold text-slate-900">Products</h3>
                        </div>
                        <div className="space-y-3">
                            <div>
                                <p className="text-sm text-slate-500">Total Products</p>
                                <p className="text-2xl font-bold text-slate-900">{vendor.total_products}</p>
                            </div>
                            <div>
                                <p className="text-sm text-slate-500">Active Products</p>
                                <p className="text-xl font-semibold text-green-600">{vendor.active_products}</p>
                            </div>
                        </div>
                    </div>

                    {/* Timeline */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                        <h3 className="font-semibold text-slate-900 mb-4">Timeline</h3>
                        <div className="space-y-3 text-sm">
                            <div>
                                <p className="text-slate-500">Created</p>
                                <p className="font-medium text-slate-900">
                                    {new Date(vendor.created_at).toLocaleDateString("en-GB", {
                                        day: "numeric",
                                        month: "short",
                                        year: "numeric",
                                    })}
                                </p>
                            </div>
                            <div>
                                <p className="text-slate-500">Updated</p>
                                <p className="font-medium text-slate-900">
                                    {new Date(vendor.updated_at).toLocaleDateString("en-GB", {
                                        day: "numeric",
                                        month: "short",
                                        year: "numeric",
                                    })}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
