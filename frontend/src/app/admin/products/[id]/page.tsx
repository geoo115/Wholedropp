"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Save, Loader2, Trash2 } from "lucide-react";
import { api, Product } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function ProductDetailPage() {
    const params = useParams();
    const router = useRouter();
    const productId = parseInt(params.id as string);

    const [product, setProduct] = useState<Product | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [formData, setFormData] = useState({
        name: "",
        sku: "",
        description: "",
        our_price: 0,
        stock_quantity: 0,
        min_order_quantity: 1,
    });

    useEffect(() => {
        loadProduct();
    }, [productId]);

    const loadProduct = async () => {
        try {
            setLoading(true);
            const res = await api.seller.getProduct(productId);
            if (res.success && res.data) {
                setProduct(res.data);
                setFormData({
                    name: res.data.name,
                    sku: res.data.sku,
                    description: res.data.description || "",
                    our_price: res.data.our_price,
                    stock_quantity: res.data.stock_quantity || 0,
                    min_order_quantity: res.data.min_order_quantity || 1,
                });
            } else {
                toast.error("Product not found");
                router.push("/admin/products");
            }
        } catch (err) {
            console.error("Failed to load product:", err);
            toast.error("Failed to load product");
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        try {
            setSaving(true);
            const res = await api.seller.updateProduct(productId, formData);
            if (res.success) {
                toast.success("Product updated successfully");
                loadProduct();
            } else {
                toast.error("Failed to update product");
            }
        } catch (err) {
            console.error("Failed to save product:", err);
            toast.error("Failed to save product");
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!confirm("Are you sure you want to delete this product?")) return;

        try {
            const res = await api.seller.deleteProduct(productId);
            if (res.success) {
                toast.success("Product deleted successfully");
                router.push("/admin/products");
            } else {
                toast.error("Failed to delete product");
            }
        } catch (err) {
            console.error("Failed to delete product:", err);
            toast.error("Failed to delete product");
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
            </div>
        );
    }

    if (!product) {
        return (
            <div className="text-center py-12">
                <p className="text-slate-500">Product not found</p>
            </div>
        );
    }

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header */}
            <div className="flex items-center gap-4 mb-6">
                <Link
                    href="/admin/products"
                    className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-700 transition-colors"
                >
                    <ArrowLeft className="h-4 w-4" />
                    <span className="text-sm font-medium">Back to Products</span>
                </Link>
            </div>

            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold font-display text-slate-900">Edit Product</h1>
                    <p className="text-slate-500 mt-1">Product ID: {product.id}</p>
                </div>
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        onClick={handleDelete}
                        leftIcon={<Trash2 className="h-4 w-4" />}
                    >
                        Delete
                    </Button>
                    <Button
                        onClick={handleSave}
                        loading={saving}
                        leftIcon={<Save className="h-4 w-4" />}
                    >
                        Save Changes
                    </Button>
                </div>
            </div>

            {/* Form */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                            Product Name
                        </label>
                        <input
                            type="text"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                            SKU
                        </label>
                        <input
                            type="text"
                            value={formData.sku}
                            onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                        />
                    </div>

                    <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                            Description
                        </label>
                        <textarea
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            rows={4}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                            Price (£)
                        </label>
                        <input
                            type="number"
                            step="0.01"
                            value={formData.our_price}
                            onChange={(e) => setFormData({ ...formData, our_price: parseFloat(e.target.value) })}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                            Stock Quantity
                        </label>
                        <input
                            type="number"
                            value={formData.stock_quantity}
                            onChange={(e) => setFormData({ ...formData, stock_quantity: parseInt(e.target.value) })}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                            Minimum Order Quantity
                        </label>
                        <input
                            type="number"
                            value={formData.min_order_quantity}
                            onChange={(e) => setFormData({ ...formData, min_order_quantity: parseInt(e.target.value) })}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                        />
                    </div>
                </div>
            </div>

            {/* Product Info */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <h3 className="font-semibold text-slate-900 mb-4">Product Information</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                        <p className="text-slate-500">Vendor ID</p>
                        <p className="font-medium text-slate-900">{product.vendor_id}</p>
                    </div>
                    <div>
                        <p className="text-slate-500">Category</p>
                        <p className="font-medium text-slate-900">{product.category_name || "N/A"}</p>
                    </div>
                    <div>
                        <p className="text-slate-500">Created</p>
                        <p className="font-medium text-slate-900">
                            {new Date(product.created_at).toLocaleDateString()}
                        </p>
                    </div>
                    <div>
                        <p className="text-slate-500">Updated</p>
                        <p className="font-medium text-slate-900">
                            {new Date(product.updated_at).toLocaleDateString()}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
