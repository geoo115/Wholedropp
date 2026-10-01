"use client";

import { useEffect, useState } from "react";
import { Tag, Star, Plus, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { apiUrl } from "@/lib/api-url";

interface Coupon {
    id: number;
    code: string;
    description: string;
    discount_type: string;
    discount_value: number;
    min_order_value: number;
    max_uses: number;
    used_count: number;
    valid_from: string;
    valid_until: string;
    is_active: boolean;
}

export default function MarketingPage() {
    const [coupons, setCoupons] = useState<Coupon[]>([]);
    const [loading, setLoading] = useState(true);
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [formData, setFormData] = useState({
        code: "",
        description: "",
        discount_type: "percentage",
        discount_value: "",
        min_order_value: "",
        max_uses: "",
        valid_from: "",
        valid_until: "",
    });

    useEffect(() => {
        loadCoupons();
    }, []);

    const loadCoupons = async () => {
        try {
            const response = await fetch(apiUrl("/api/v1/seller/coupons"), {
                credentials: "include",
            });
            if (response.ok) {
                const json = await response.json();
                setCoupons(json.data || json);
            }
        } catch (error) {
            console.error("Failed to load coupons:", error);
        } finally {
            setLoading(false);
        }
    };

    const createCoupon = async () => {
        try {
            const response = await fetch(apiUrl("/api/v1/seller/coupons"), {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({
                    ...formData,
                    discount_value: parseFloat(formData.discount_value),
                    min_order_value: parseFloat(formData.min_order_value),
                    max_uses: parseInt(formData.max_uses),
                    is_active: true,
                }),
            });

            if (response.ok) {
                toast.success("Coupon created successfully");
                setShowCreateForm(false);
                loadCoupons();
            }
        } catch (error) {
            toast.error("Failed to create coupon");
        }
    };

    if (loading) {
        return <div className="flex items-center justify-center min-h-[400px]">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
        </div>;
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">Marketing Tools</h1>
                    <p className="text-slate-500 mt-1">Create coupons and manage promotions</p>
                </div>
                <Button onClick={() => setShowCreateForm(!showCreateForm)} className="flex items-center gap-2">
                    <Plus className="h-4 w-4" />
                    Create Coupon
                </Button>
            </div>

            {/* Create Coupon Form */}
            {showCreateForm && (
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 p-6">
                    <h2 className="text-lg font-semibold text-slate-900 mb-4">Create New Coupon</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Coupon Code</label>
                            <input
                                type="text"
                                value={formData.code}
                                onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                                placeholder="SUMMER2024"
                                className="w-full px-3 py-2 border border-slate-300 rounded-md"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                            <input
                                type="text"
                                value={formData.description}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                placeholder="Summer sale discount"
                                className="w-full px-3 py-2 border border-slate-300 rounded-md"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Discount Type</label>
                            <select
                                value={formData.discount_type}
                                onChange={(e) => setFormData({ ...formData, discount_type: e.target.value })}
                                className="w-full px-3 py-2 border border-slate-300 rounded-md"
                            >
                                <option value="percentage">Percentage</option>
                                <option value="fixed">Fixed Amount</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Discount Value</label>
                            <input
                                type="number"
                                value={formData.discount_value}
                                onChange={(e) => setFormData({ ...formData, discount_value: e.target.value })}
                                placeholder={formData.discount_type === "percentage" ? "10" : "5.00"}
                                className="w-full px-3 py-2 border border-slate-300 rounded-md"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Min Order Value (£)</label>
                            <input
                                type="number"
                                value={formData.min_order_value}
                                onChange={(e) => setFormData({ ...formData, min_order_value: e.target.value })}
                                placeholder="50.00"
                                className="w-full px-3 py-2 border border-slate-300 rounded-md"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Max Uses</label>
                            <input
                                type="number"
                                value={formData.max_uses}
                                onChange={(e) => setFormData({ ...formData, max_uses: e.target.value })}
                                placeholder="100"
                                className="w-full px-3 py-2 border border-slate-300 rounded-md"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Valid From</label>
                            <input
                                type="date"
                                value={formData.valid_from}
                                onChange={(e) => setFormData({ ...formData, valid_from: e.target.value })}
                                className="w-full px-3 py-2 border border-slate-300 rounded-md"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Valid Until</label>
                            <input
                                type="date"
                                value={formData.valid_until}
                                onChange={(e) => setFormData({ ...formData, valid_until: e.target.value })}
                                className="w-full px-3 py-2 border border-slate-300 rounded-md"
                            />
                        </div>
                    </div>
                    <div className="flex gap-3 mt-4">
                        <Button onClick={createCoupon}>Create Coupon</Button>
                        <Button variant="outline" onClick={() => setShowCreateForm(false)}>Cancel</Button>
                    </div>
                </div>
            )}

            {/* Coupons List */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {coupons.map((coupon) => (
                    <div key={coupon.id} className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 p-6">
                        <div className="flex items-start justify-between mb-3">
                            <div className="flex items-center gap-2">
                                <Tag className="h-5 w-5 text-emerald-600" />
                                <span className="font-mono font-bold text-lg text-slate-900 dark:text-white">{coupon.code}</span>
                            </div>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${coupon.is_active ? "bg-green-100 text-green-800" : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                                }`}>
                                {coupon.is_active ? "Active" : "Inactive"}
                            </span>
                        </div>
                        <p className="text-sm text-slate-600 mb-4">{coupon.description}</p>
                        <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                                <span className="text-slate-500 dark:text-slate-400">Discount:</span>
                                <span className="font-medium text-slate-900 dark:text-white">
                                    {coupon.discount_type === "percentage" ? `${coupon.discount_value}%` : `£${coupon.discount_value}`}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500 dark:text-slate-400">Used:</span>
                                <span className="font-medium text-slate-900 dark:text-white">{coupon.used_count} / {coupon.max_uses}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500 dark:text-slate-400">Valid until:</span>
                                <span className="font-medium text-slate-900 dark:text-white">
                                    {new Date(coupon.valid_until).toLocaleDateString()}
                                </span>
                            </div>
                        </div>
                    </div>
                ))}
                {coupons.length === 0 && !showCreateForm && (
                    <div className="col-span-full bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 p-12 text-center">
                        <Tag className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                        <h3 className="text-lg font-semibold text-slate-900 mb-2">No coupons yet</h3>
                        <p className="text-slate-500 mb-4">Create your first coupon to start promoting your products</p>
                        <Button onClick={() => setShowCreateForm(true)}>Create Coupon</Button>
                    </div>
                )}
            </div>
        </div>
    );
}
