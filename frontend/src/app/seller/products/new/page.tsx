"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { ChevronLeft, Save, Loader2, AlertCircle } from "lucide-react";

export default function NewProductPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [formData, setFormData] = useState({
        name: "",
        sku: "",
        description: "",
        unit: "Case",
        units_per_case: 1,
        our_price: 0,
        benchmark_price: 0,
        wholesale_cost: 0,
        stock_quantity: 0,
        min_group_qty: 1,
        category_name: "General",
        image_url: "",
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'number' ? parseFloat(value) || 0 : value
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            // API expects certain fields. Ensure numbers are numbers.
            // Map form fields to backend-friendly names to avoid schema mismatch & 500s
            const payload = {
                sku: formData.sku,
                name: formData.name,
                description: formData.description,
                // Backend expects unit_type / unit_price / stock_qty naming
                unit_type: formData.unit,
                units_per_case: Number(formData.units_per_case) || 1,
                benchmark_price: Number(formData.benchmark_price) || 0,
                unit_price: Number(formData.our_price) || 0,
                wholesale_cost: Number(formData.wholesale_cost) || 0,
                min_order_qty: Number(formData.min_group_qty) || 1,
                stock_qty: Number(formData.stock_quantity) || 0,
                category_name: formData.category_name,
                image_url: formData.image_url,
            };

            const response = await api.seller.createProduct(payload);

            if (response.success) {
                router.push("/seller/products");
            } else {
                setError(response.error || "Failed to create product");
            }
        } catch (err) {
            console.error(err);
            setError("An error occurred while creating the product");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-3xl mx-auto space-y-6">
            <div className="flex items-center gap-4">
                <Link
                    href="/seller/products"
                    className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 dark:bg-slate-800 rounded-lg text-slate-500 hover:text-slate-900 transition-colors"
                >
                    <ChevronLeft className="h-5 w-5" />
                </Link>
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Add New Product</h1>
                    <p className="text-slate-500 dark:text-slate-400">Create a new listing for your store</p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                {error && (
                    <div className="p-4 bg-red-50 text-red-700 rounded-xl flex items-center gap-2 border border-red-100">
                        <AlertCircle className="h-5 w-5" />
                        {error}
                    </div>
                )}

                {/* Basic Info */}
                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 space-y-4">
                    <h2 className="font-semibold text-slate-900 border-b border-slate-100 dark:border-slate-800 pb-2">Basic Information</h2>

                    <div className="grid md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Product Name</label>
                            <input
                                type="text"
                                name="name"
                                required
                                value={formData.name}
                                onChange={handleChange}
                                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                                placeholder="e.g. Diet Coke 330ml"
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">SKU</label>
                            <input
                                type="text"
                                name="sku"
                                required
                                value={formData.sku}
                                onChange={handleChange}
                                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                                placeholder="Unique Identifier"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Description</label>
                        <textarea
                            name="description"
                            rows={3}
                            value={formData.description}
                            onChange={handleChange}
                            className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                            placeholder="Product details..."
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Image URL</label>
                        <input
                            type="url"
                            name="image_url"
                            value={formData.image_url}
                            onChange={handleChange}
                            className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                            placeholder="https://..."
                        />
                    </div>
                </div>

                {/* Pricing & Inventory */}
                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 space-y-4">
                    <h2 className="font-semibold text-slate-900 border-b border-slate-100 dark:border-slate-800 pb-2">Pricing & Inventory</h2>

                    <div className="grid md:grid-cols-3 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Our Price (£)</label>
                            <input
                                type="number"
                                name="our_price"
                                required
                                min="0"
                                step="0.01"
                                value={formData.our_price}
                                onChange={handleChange}
                                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Wholesale Cost (£)</label>
                            <input
                                type="number"
                                name="wholesale_cost"
                                min="0"
                                step="0.01"
                                value={formData.wholesale_cost}
                                onChange={handleChange}
                                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Benchmark Price (£)</label>
                            <input
                                type="number"
                                name="benchmark_price"
                                min="0"
                                step="0.01"
                                value={formData.benchmark_price}
                                onChange={handleChange}
                                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                                placeholder="RRP"
                            />
                        </div>
                    </div>

                    <div className="grid md:grid-cols-3 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Stock Quantity</label>
                            <input
                                type="number"
                                name="stock_quantity"
                                required
                                min="0"
                                value={formData.stock_quantity}
                                onChange={handleChange}
                                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Unit Type</label>
                            <input
                                type="text"
                                name="unit"
                                value={formData.unit}
                                onChange={handleChange}
                                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                                placeholder="e.g. Case"
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Units Per Case</label>
                            <input
                                type="number"
                                name="units_per_case"
                                min="1"
                                value={formData.units_per_case}
                                onChange={handleChange}
                                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                            />
                        </div>
                    </div>

                    <div className="grid md:grid-cols-3 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Minimum order qty</label>
                            <input
                                type="number"
                                name="min_group_qty"
                                min="1"
                                value={formData.min_group_qty}
                                onChange={handleChange}
                                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                            />
                            <p className="text-xs text-slate-400 mt-1">The minimum quantity a buyer must order of this product.</p>
                        </div>
                    </div>
                </div>

                <div className="flex justify-end gap-3 pt-4">
                    <Link
                        href="/seller/products"
                        className="px-6 py-2 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-600 font-medium hover:bg-slate-50 dark:hover:bg-slate-800 dark:bg-slate-800 transition-colors"
                    >
                        Cancel
                    </Link>
                    <button
                        type="submit"
                        disabled={loading}
                        className="flex items-center gap-2 px-6 py-2 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                        Create Product
                    </button>
                </div>
            </form>
        </div>
    );
}
