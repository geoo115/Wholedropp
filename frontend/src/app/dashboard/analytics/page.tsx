"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { TrendingUp, ShoppingBag, DollarSign, ArrowUp, ArrowDown, Package } from "lucide-react";
import { formatGBP } from "@/lib/utils";
import Link from "next/link";
import { Button } from "@/components/ui/button";

interface AnalyticsData {
    revenue_trend: { date: string; amount: number }[];
    top_products: { name: string; units_sold: number; revenue: number }[];
    top_vendors: { name: string; orders: number; revenue: number }[];
    metrics: {
        total_revenue: number;
        revenue_growth: number;
        total_orders: number;
        orders_growth: number;
        avg_order_value: number;
        aov_growth: number;
    };
}

export default function AnalyticsPage() {
    const [data, setData] = useState<AnalyticsData | null>(null);
    const [loading, setLoading] = useState(true);
    const [period, setPeriod] = useState<"7d" | "30d" | "90d">("30d");

    useEffect(() => {
        loadAnalytics();
    }, [period]);

    const loadAnalytics = async () => {
        setLoading(true);
        try {
            // Fetch real orders from API
            const ordersRes = await api.getOrders({ page: 1, page_size: 100 });

            if (ordersRes.success && ordersRes.data) {
                const orders = Array.isArray(ordersRes.data) ? ordersRes.data : (ordersRes.data as any).data || [];

                // Calculate metrics from real order data
                const now = new Date();
                const periodDays = period === "7d" ? 7 : period === "30d" ? 30 : 90;
                const cutoffDate = new Date(now.getTime() - periodDays * 24 * 60 * 60 * 1000);

                // Filter orders within period
                const periodOrders = orders.filter((o: any) => new Date(o.created_at) >= cutoffDate);
                const previousPeriodOrders = orders.filter((o: any) => {
                    const date = new Date(o.created_at);
                    const previousCutoff = new Date(cutoffDate.getTime() - periodDays * 24 * 60 * 60 * 1000);
                    return date >= previousCutoff && date < cutoffDate;
                });

                // Calculate current metrics
                const totalRevenue = periodOrders.reduce((sum: number, o: any) => sum + (o.total_amount || 0), 0);
                const totalOrders = periodOrders.length;
                const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

                // Calculate previous period metrics for growth
                const prevRevenue = previousPeriodOrders.reduce((sum: number, o: any) => sum + (o.total_amount || 0), 0);
                const prevOrders = previousPeriodOrders.length;
                const prevAOV = prevOrders > 0 ? prevRevenue / prevOrders : 0;

                // Calculate growth percentages
                const revenueGrowth = prevRevenue > 0 ? ((totalRevenue - prevRevenue) / prevRevenue) * 100 : 0;
                const ordersGrowth = prevOrders > 0 ? ((totalOrders - prevOrders) / prevOrders) * 100 : 0;
                const aovGrowth = prevAOV > 0 ? ((avgOrderValue - prevAOV) / prevAOV) * 100 : 0;

                // Generate revenue trend from actual orders
                const revenueTrend = generateRevenueTrend(periodOrders, periodDays);

                // Calculate top products from order items
                const productStats = new Map<string, { units: number; revenue: number }>();
                periodOrders.forEach((order: any) => {
                    (order.items || []).forEach((item: any) => {
                        const name = item.product?.name || item.product_name || "Unknown";
                        const current = productStats.get(name) || { units: 0, revenue: 0 };
                        productStats.set(name, {
                            units: current.units + item.quantity,
                            revenue: current.revenue + (item.quantity * item.unit_price)
                        });
                    });
                });

                const topProducts = Array.from(productStats.entries())
                    .map(([name, stats]) => ({ name, units_sold: stats.units, revenue: stats.revenue }))
                    .sort((a, b) => b.revenue - a.revenue)
                    .slice(0, 5);

                // Calculate top vendors
                const vendorStats = new Map<string, { orders: number; revenue: number }>();
                periodOrders.forEach((order: any) => {
                    const vendorName = order.vendor_name || "Unknown Vendor";
                    const current = vendorStats.get(vendorName) || { orders: 0, revenue: 0 };
                    vendorStats.set(vendorName, {
                        orders: current.orders + 1,
                        revenue: current.revenue + (order.total_amount || 0)
                    });
                });

                const topVendors = Array.from(vendorStats.entries())
                    .map(([name, stats]) => ({ name, orders: stats.orders, revenue: stats.revenue }))
                    .sort((a, b) => b.revenue - a.revenue)
                    .slice(0, 5);

                setData({
                    revenue_trend: revenueTrend,
                    top_products: topProducts,
                    top_vendors: topVendors,
                    metrics: {
                        total_revenue: totalRevenue,
                        revenue_growth: revenueGrowth,
                        total_orders: totalOrders,
                        orders_growth: ordersGrowth,
                        avg_order_value: avgOrderValue,
                        aov_growth: aovGrowth,
                    },
                });
            } else {
                // No orders - set empty data
                setData({
                    revenue_trend: [],
                    top_products: [],
                    top_vendors: [],
                    metrics: {
                        total_revenue: 0,
                        revenue_growth: 0,
                        total_orders: 0,
                        orders_growth: 0,
                        avg_order_value: 0,
                        aov_growth: 0,
                    },
                });
            }
        } catch (err) {
            console.error("Failed to load analytics", err);
            setData(null);
        } finally {
            setLoading(false);
        }
    };

    const generateRevenueTrend = (orders: any[], days: number) => {
        const trend: { date: string; amount: number }[] = [];
        const now = new Date();

        for (let i = days - 1; i >= 0; i--) {
            const date = new Date(now);
            date.setDate(date.getDate() - i);
            const dateStr = date.toISOString().split("T")[0];

            // Sum all orders for this day
            const dayRevenue = orders
                .filter((o: any) => o.created_at.startsWith(dateStr))
                .reduce((sum: number, o: any) => sum + (o.total_amount || 0), 0);

            trend.push({ date: dateStr, amount: dayRevenue });
        }

        return trend;
    };

    const renderSimpleChart = (data: { date: string; amount: number }[]) => {
        if (data.length === 0) {
            return (
                <div className="h-64 flex items-center justify-center text-slate-400">
                    No data for this period
                </div>
            );
        }

        const maxAmount = Math.max(...data.map((d) => d.amount), 1);

        return (
            <div className="relative h-64 flex items-end gap-1">
                {data.map((point, i) => {
                    const heightPercent = (point.amount / maxAmount) * 100;
                    return (
                        <div
                            key={i}
                            className="flex-1 bg-primary-500 rounded-t hover:bg-primary-600 transition-colors cursor-pointer relative group"
                            style={{ height: `${Math.max(heightPercent, 2)}%`, minHeight: "4px" }}
                        >
                            <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 bg-slate-900 text-white px-2 py-1 rounded text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                                {formatGBP(point.amount)}
                                <div className="text-xs text-slate-300">{new Date(point.date).toLocaleDateString("en-GB", { month: "short", day: "numeric" })}</div>
                            </div>
                        </div>
                    );
                })}
            </div>
        );
    };

    const MetricCard = ({
        icon: Icon,
        label,
        value,
        growth,
        color = "primary"
    }: {
        icon: any;
        label: string;
        value: string;
        growth: number;
        color?: string;
    }) => (
        <div className="card p-6">
            <div className="flex items-start justify-between mb-3">
                <div className={`w-12 h-12 rounded-xl bg-${color}-100 flex items-center justify-center`}>
                    <Icon className={`h-6 w-6 text-${color}-600`} />
                </div>
                {growth !== 0 && (
                    <div className={`flex items-center gap-1 text-sm font-semibold ${growth >= 0 ? "text-green-600" : "text-red-600"}`}>
                        {growth >= 0 ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />}
                        {Math.abs(growth).toFixed(1)}%
                    </div>
                )}
            </div>
            <p className="text-sm text-slate-500 mb-1">{label}</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
        </div>
    );

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Business Analytics</h1>
                    <p className="text-slate-600 mt-1">Track your performance and growth</p>
                </div>

                {/* Period Selector */}
                <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
                    {[
                        { key: "7d", label: "7 Days" },
                        { key: "30d", label: "30 Days" },
                        { key: "90d", label: "90 Days" },
                    ].map((p) => (
                        <button
                            key={p.key}
                            onClick={() => setPeriod(p.key as any)}
                            className={`px-4 py-2 rounded-md text-sm font-semibold transition-all ${period === p.key
                                ? "bg-white text-primary-700 shadow-sm"
                                : "text-slate-600 hover:text-slate-900 dark:text-white"
                                }`}
                        >
                            {p.label}
                        </button>
                    ))}
                </div>
            </div>

            {loading ? (
                <div className="space-y-4">
                    <div className="grid md:grid-cols-3 gap-4">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="card p-6 animate-pulse">
                                <div className="h-12 w-12 bg-slate-200 rounded-xl mb-3"></div>
                                <div className="h-4 bg-slate-200 rounded w-1/2 mb-2"></div>
                                <div className="h-8 bg-slate-200 rounded w-3/4"></div>
                            </div>
                        ))}
                    </div>
                </div>
            ) : data ? (
                <>
                    {/* Metrics */}
                    <div className="grid md:grid-cols-3 gap-4">
                        <MetricCard
                            icon={DollarSign}
                            label="Total Revenue"
                            value={formatGBP(data.metrics.total_revenue)}
                            growth={data.metrics.revenue_growth}
                            color="primary"
                        />
                        <MetricCard
                            icon={ShoppingBag}
                            label="Total Orders"
                            value={data.metrics.total_orders.toString()}
                            growth={data.metrics.orders_growth}
                            color="blue"
                        />
                        <MetricCard
                            icon={TrendingUp}
                            label="Avg Order Value"
                            value={formatGBP(data.metrics.avg_order_value)}
                            growth={data.metrics.aov_growth}
                            color="green"
                        />
                    </div>

                    {/* Revenue Chart */}
                    <div className="card p-6">
                        <h3 className="font-bold text-slate-900 dark:text-white mb-6">Revenue Trend</h3>
                        {renderSimpleChart(data.revenue_trend)}
                    </div>

                    {/* Tables */}
                    <div className="grid lg:grid-cols-2 gap-6">
                        {/* Top Products */}
                        <div className="card p-6">
                            <h3 className="font-bold text-slate-900 dark:text-white mb-4">Top Products</h3>
                            {data.top_products.length === 0 ? (
                                <div className="text-center py-8 text-slate-500 dark:text-slate-400">
                                    <Package className="h-12 w-12 mx-auto mb-3 text-slate-300" />
                                    <p>No product data for this period</p>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {data.top_products.map((product, i) => (
                                        <div key={i} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-lg bg-primary-100 flex items-center justify-center font-bold text-primary-600 text-sm">
                                                    {i + 1}
                                                </div>
                                                <div>
                                                    <p className="font-medium text-slate-900 text-sm line-clamp-1">{product.name}</p>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">{product.units_sold} units sold</p>
                                                </div>
                                            </div>
                                            <p className="font-bold text-slate-900 dark:text-white">{formatGBP(product.revenue)}</p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Top Vendors */}
                        <div className="card p-6">
                            <h3 className="font-bold text-slate-900 dark:text-white mb-4">Top Vendors</h3>
                            {data.top_vendors.length === 0 ? (
                                <div className="text-center py-8 text-slate-500 dark:text-slate-400">
                                    <Package className="h-12 w-12 mx-auto mb-3 text-slate-300" />
                                    <p>No vendor data for this period</p>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {data.top_vendors.map((vendor, i) => (
                                        <div key={i} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center font-bold text-blue-600 text-sm">
                                                    {i + 1}
                                                </div>
                                                <div>
                                                    <p className="font-medium text-slate-900 text-sm">{vendor.name}</p>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">{vendor.orders} orders</p>
                                                </div>
                                            </div>
                                            <p className="font-bold text-slate-900 dark:text-white">{formatGBP(vendor.revenue)}</p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Empty state CTA */}
                    {data.metrics.total_orders === 0 && (
                        <div className="card p-8 text-center bg-slate-50 dark:bg-slate-800">
                            <ShoppingBag className="h-16 w-16 mx-auto text-slate-300 mb-4" />
                            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">No Orders Yet</h3>
                            <p className="text-slate-600 dark:text-slate-400 mb-6">Start ordering to see your analytics</p>
                            <Link href="/products">
                                <Button>Browse Products</Button>
                            </Link>
                        </div>
                    )}
                </>
            ) : (
                <div className="card p-8 text-center">
                    <p className="text-slate-500 dark:text-slate-400">Failed to load analytics data</p>
                </div>
            )}
        </div>
    );
}
