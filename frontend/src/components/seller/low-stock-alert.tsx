"use client";

import { useState, useEffect } from "react";
import {
    AlertTriangle,
    Package,
    TrendingDown,
    Bell,
    RefreshCw,
    ChevronRight,
    AlertCircle,
    Check
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { toast } from "sonner";

interface LowStockProduct {
    id: number;
    name: string;
    sku: string;
    stock_quantity: number;
    low_stock_threshold: number;
    image_url?: string;
}

interface LowStockAlertProps {
    vendorId?: number;
    className?: string;
    limit?: number;
}

export function LowStockAlert({ vendorId, className, limit = 5 }: LowStockAlertProps) {
    const [products, setProducts] = useState<LowStockProduct[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    useEffect(() => {
        if (vendorId) {
            fetchLowStockProducts();
        } else {
            setLoading(false);
        }
    }, [vendorId]);

    const fetchLowStockProducts = async () => {
        if (!vendorId) return;

        try {
            // Use vendor products API with low stock filter
            const res = await api.getVendorProducts(vendorId, {
                page_size: limit,
            });

            if (res.success && res.data) {
                // Filter to only low stock items
                const lowStock = (res.data as any[]).filter(
                    p => p.stock_quantity <= (p.low_stock_threshold || 5)
                );
                setProducts(lowStock.slice(0, limit));
            }
        } catch (err) {
            console.error("Failed to fetch low stock products:", err);
        } finally {
            setLoading(false);
        }
    };

    const handleRefresh = async () => {
        setRefreshing(true);
        await fetchLowStockProducts();
        setRefreshing(false);
        toast.success("Stock levels refreshed");
    };

    const getStockStatus = (qty: number, threshold: number) => {
        if (qty === 0) return { label: "Out of Stock", color: "bg-red-100 text-red-700" };
        if (qty <= threshold / 2) return { label: "Critical", color: "bg-red-100 text-red-700" };
        return { label: "Low Stock", color: "bg-amber-100 text-amber-700" };
    };

    if (loading) {
        return (
            <Card className={className}>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <AlertTriangle className="h-5 w-5 text-amber-500" />
                        Low Stock Alert
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                        {[1, 2, 3].map(i => (
                            <div key={i} className="animate-pulse flex items-center gap-3">
                                <div className="w-10 h-10 rounded-lg bg-slate-100" />
                                <div className="flex-1 space-y-2">
                                    <div className="h-4 bg-slate-100 rounded w-3/4" />
                                    <div className="h-3 bg-slate-100 rounded w-1/2" />
                                </div>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
        );
    }

    if (products.length === 0) {
        return (
            <Card className={cn("bg-emerald-50 border-emerald-200", className)}>
                <CardContent className="p-6 text-center">
                    <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-3">
                        <Check className="h-6 w-6 text-emerald-600" />
                    </div>
                    <h3 className="font-semibold text-emerald-900 mb-1">All Stocked Up!</h3>
                    <p className="text-sm text-emerald-700">
                        No products are running low on stock
                    </p>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className={cn("border-amber-200", className)}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="flex items-center gap-2 text-lg">
                    <AlertTriangle className="h-5 w-5 text-amber-500" />
                    Low Stock Alert
                    <Badge className="bg-amber-100 text-amber-700 ml-2">
                        {products.length}
                    </Badge>
                </CardTitle>
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleRefresh}
                    disabled={refreshing}
                >
                    <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} />
                </Button>
            </CardHeader>
            <CardContent>
                <div className="space-y-3">
                    {products.map((product) => {
                        const status = getStockStatus(product.stock_quantity, product.low_stock_threshold);

                        return (
                            <Link
                                key={product.id}
                                href={`/seller/products/${product.id}/edit`}
                                className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors group"
                            >
                                <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center border border-slate-200">
                                    {product.image_url ? (
                                        <img
                                            src={product.image_url}
                                            alt={product.name}
                                            className="w-full h-full object-cover rounded-lg"
                                        />
                                    ) : (
                                        <Package className="h-5 w-5 text-slate-400" />
                                    )}
                                </div>

                                <div className="flex-1 min-w-0">
                                    <p className="font-medium text-slate-900 text-sm truncate">
                                        {product.name}
                                    </p>
                                    <div className="flex items-center gap-2 text-xs text-slate-500">
                                        <span>SKU: {product.sku}</span>
                                        <span className="text-slate-300">|</span>
                                        <span className={cn("font-semibold", product.stock_quantity === 0 ? "text-red-600" : "text-amber-600")}>
                                            {product.stock_quantity} left
                                        </span>
                                    </div>
                                </div>

                                <Badge className={status.color}>
                                    {status.label}
                                </Badge>

                                <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-slate-600 transition-colors" />
                            </Link>
                        );
                    })}
                </div>

                <Link href="/seller/products?filter=low_stock">
                    <Button variant="outline" className="w-full mt-4">
                        View All Low Stock Products
                    </Button>
                </Link>
            </CardContent>
        </Card>
    );
}

// Compact notification-style alert
export function LowStockBanner({ count, className }: { count: number; className?: string }) {
    if (count === 0) return null;

    return (
        <div className={cn(
            "flex items-center gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl",
            className
        )}>
            <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="h-5 w-5 text-amber-600" />
            </div>
            <div className="flex-1">
                <p className="font-semibold text-amber-900">
                    {count} product{count > 1 ? "s" : ""} running low
                </p>
                <p className="text-sm text-amber-700">
                    Update stock levels to avoid missing sales
                </p>
            </div>
            <Link href="/seller/products?filter=low_stock">
                <Button variant="outline" size="sm" className="border-amber-300 text-amber-700 hover:bg-amber-100">
                    View
                </Button>
            </Link>
        </div>
    );
}

// Stats widget for dashboard
export function InventoryStatsWidget({ vendorId, className }: { vendorId?: number; className?: string }) {
    const [stats, setStats] = useState<{
        total: number;
        inStock: number;
        lowStock: number;
        outOfStock: number;
    }>({ total: 0, inStock: 0, lowStock: 0, outOfStock: 0 });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchStats() {
            if (!vendorId) {
                setLoading(false);
                return;
            }

            try {
                // Simulated - in real app, would call a dedicated stats endpoint
                const res = await api.getVendorProducts(vendorId, { page_size: 100 });
                if (res.success && res.data) {
                    const products = res.data as any[];
                    const total = products.length;
                    const outOfStock = products.filter(p => p.stock_quantity === 0).length;
                    const lowStock = products.filter(p =>
                        p.stock_quantity > 0 &&
                        p.stock_quantity <= (p.low_stock_threshold || 5)
                    ).length;
                    const inStock = total - outOfStock - lowStock;

                    setStats({ total, inStock, lowStock, outOfStock });
                }
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        }
        fetchStats();
    }, [vendorId]);

    if (loading) {
        return (
            <Card className={className}>
                <CardContent className="p-6">
                    <div className="animate-pulse space-y-4">
                        <div className="h-6 bg-slate-100 rounded w-1/2" />
                        <div className="grid grid-cols-4 gap-4">
                            {[1, 2, 3, 4].map(i => (
                                <div key={i} className="h-16 bg-slate-100 rounded" />
                            ))}
                        </div>
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className={className}>
            <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-lg">
                    <Package className="h-5 w-5 text-slate-600" />
                    Inventory Overview
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-4 gap-4">
                    <div className="text-center p-3 rounded-lg bg-slate-50">
                        <p className="text-2xl font-bold text-slate-900">{stats.total}</p>
                        <p className="text-xs text-slate-500">Total</p>
                    </div>
                    <div className="text-center p-3 rounded-lg bg-emerald-50">
                        <p className="text-2xl font-bold text-emerald-600">{stats.inStock}</p>
                        <p className="text-xs text-emerald-600">In Stock</p>
                    </div>
                    <div className="text-center p-3 rounded-lg bg-amber-50">
                        <p className="text-2xl font-bold text-amber-600">{stats.lowStock}</p>
                        <p className="text-xs text-amber-600">Low Stock</p>
                    </div>
                    <div className="text-center p-3 rounded-lg bg-red-50">
                        <p className="text-2xl font-bold text-red-600">{stats.outOfStock}</p>
                        <p className="text-xs text-red-600">Out of Stock</p>
                    </div>
                </div>

                {(stats.lowStock > 0 || stats.outOfStock > 0) && (
                    <Link href="/seller/products?filter=low_stock">
                        <Button variant="outline" className="w-full mt-4" size="sm">
                            <AlertTriangle className="h-4 w-4 mr-2 text-amber-500" />
                            Review {stats.lowStock + stats.outOfStock} items needing attention
                        </Button>
                    </Link>
                )}
            </CardContent>
        </Card>
    );
}
