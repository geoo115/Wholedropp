"use client";

import { useState, useEffect } from "react";
import { api, DashboardStats, ShopOrder, Product } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CommissionWidget } from "@/components/seller/commission-widget";
import Link from "next/link";
import {
    Package,
    ShoppingCart,
    TrendingUp,
    AlertTriangle,
    ChevronRight,
    Plus,
    Eye,
    Clock
} from "lucide-react";

export default function SellerDashboardPage() {
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [recentOrders, setRecentOrders] = useState<ShopOrder[]>([]);
    const [lowStockProducts, setLowStockProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadDashboard = async () => {
            try {
                const [statsRes, ordersRes] = await Promise.all([
                    api.seller.getDashboard(),
                    api.seller.getOrders({ page: 1, page_size: 5 }),
                ]);

                if (statsRes.success && statsRes.data) {
                    setStats(statsRes.data);
                }
                if (ordersRes.success && ordersRes.data) {
                    setRecentOrders(ordersRes.data);
                }
            } catch (err) {
                console.error("Failed to load dashboard:", err);
            } finally {
                setLoading(false);
            }
        };

        loadDashboard();
    }, []);

    if (loading) {
        return (
            <div className="space-y-6 animate-pulse">
                <div className="h-8 bg-slate-200 rounded w-1/4"></div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    {[...Array(4)].map((_, i) => (
                        <div key={i} className="h-28 bg-slate-200 rounded-xl"></div>
                    ))}
                </div>
            </div>
        );
    }

    const statusColors: Record<string, string> = {
        pending: "bg-amber-100 text-amber-700",
        confirmed: "bg-blue-100 text-blue-700",
        processing: "bg-purple-100 text-purple-700",
        shipped: "bg-indigo-100 text-indigo-700",
        delivered: "bg-emerald-100 text-emerald-700",
        cancelled: "bg-red-100 text-red-700",
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Seller Dashboard</h1>
                    <p className="text-slate-500">Manage your products, orders, and commissions</p>
                </div>
                <Link href="/dashboard/seller/products/new">
                    <Button>
                        <Plus className="h-4 w-4 mr-2" />
                        Add Product
                    </Button>
                </Link>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                                <ShoppingCart className="h-6 w-6 text-blue-600" />
                            </div>
                            <div>
                                <p className="text-sm text-slate-500">Total Orders</p>
                                <p className="text-2xl font-bold text-slate-900 dark:text-white">
                                    {stats?.total_orders || 0}
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center">
                                <TrendingUp className="h-6 w-6 text-emerald-600" />
                            </div>
                            <div>
                                <p className="text-sm text-slate-500">Revenue</p>
                                <p className="text-2xl font-bold text-slate-900 dark:text-white">
                                    £{(stats?.total_revenue || 0).toLocaleString()}
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center">
                                <Package className="h-6 w-6 text-purple-600" />
                            </div>
                            <div>
                                <p className="text-sm text-slate-500">Products</p>
                                <p className="text-2xl font-bold text-slate-900 dark:text-white">
                                    {stats?.total_products || 0}
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center">
                                <Clock className="h-6 w-6 text-amber-600" />
                            </div>
                            <div>
                                <p className="text-sm text-slate-500">Pending</p>
                                <p className="text-2xl font-bold text-slate-900 dark:text-white">
                                    {stats?.pending_orders || 0}
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Recent Orders */}
                <div className="lg:col-span-2">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-3">
                            <CardTitle className="text-lg">Recent Orders</CardTitle>
                            <Link href="/dashboard/seller/orders">
                                <Button variant="ghost" size="sm">
                                    View All <ChevronRight className="h-4 w-4 ml-1" />
                                </Button>
                            </Link>
                        </CardHeader>
                        <CardContent>
                            {recentOrders.length === 0 ? (
                                <p className="text-center text-slate-500 py-8">
                                    No orders yet. Share your products to get started.
                                </p>
                            ) : (
                                <div className="space-y-3">
                                    {recentOrders.map((order) => (
                                        <Link
                                            key={order.id}
                                            href={`/dashboard/seller/orders/${order.id}`}
                                            className="block p-3 rounded-lg border border-slate-100 hover:border-slate-200 hover:bg-slate-50 transition-colors"
                                        >
                                            <div className="flex items-center justify-between">
                                                <div>
                                                    <p className="font-medium text-slate-900">
                                                        {order.order_number}
                                                    </p>
                                                    <p className="text-sm text-slate-500">
                                                        {order.user?.business_name || "Customer"} • {order.items?.length || 0} items
                                                    </p>
                                                </div>
                                                <div className="text-right">
                                                    <p className="font-semibold text-slate-900">
                                                        £{order.total_amount.toFixed(2)}
                                                    </p>
                                                    <Badge className={statusColors[order.status] || "bg-slate-100"}>
                                                        {order.status}
                                                    </Badge>
                                                </div>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Commission Widget */}
                <div className="space-y-6">
                    <CommissionWidget />

                    {/* Low Stock Alert */}
                    {stats?.low_stock_items && stats.low_stock_items.length > 0 && (
                        <Card className="border-amber-200">
                            <CardHeader className="pb-3">
                                <CardTitle className="text-lg flex items-center gap-2 text-amber-700">
                                    <AlertTriangle className="h-5 w-5" />
                                    Low Stock Alert
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-2">
                                    {stats.low_stock_items.slice(0, 3).map((item) => (
                                        <div
                                            key={item.id}
                                            className="flex items-center justify-between p-2 bg-amber-50 rounded-lg"
                                        >
                                            <span className="text-sm font-medium text-slate-700">
                                                {item.name}
                                            </span>
                                            <Badge variant="outline" className="text-amber-600 border-amber-300">
                                                {item.stock_qty} left
                                            </Badge>
                                        </div>
                                    ))}
                                </div>
                                <Link href="/dashboard/seller/products">
                                    <Button variant="outline" size="sm" className="w-full mt-3">
                                        Manage Inventory
                                    </Button>
                                </Link>
                            </CardContent>
                        </Card>
                    )}
                </div>
            </div>
        </div>
    );
}
