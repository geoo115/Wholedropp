/**
 * Admin Analytics Page - Enhanced with Premium Components
 * 
 * Complete analytics dashboard with:
 * - Premium stat cards with trends
 * - Revenue/orders area charts
 * - Top performers tables
 * - Period comparison
 */

"use client";

import { useEffect, useState } from "react";
import { TrendingUp, Users, Store, ShoppingCart, DollarSign, Package, Award } from "lucide-react";
import { formatGBP } from "@/lib/utils";
import { apiUrl } from "@/lib/api-url";
import {
    PremiumStatCard,
    PremiumDataCard,
    PremiumTable,
    TableColumn,
} from "@/components/dashboard/premium";
import { PremiumAreaChart } from "@/components/dashboard/premium/charts";

interface AnalyticsSummary {
    total_revenue: number;
    total_orders: number;
    total_users: number;
    total_vendors: number;
    revenue_growth: number;
    orders_growth: number;
    revenue_this_month: number;
    orders_this_month: number;
    new_users_this_month: number;
    top_vendors: Array<{ id: number; name: string; total_orders: number; revenue: number }>;
    top_products: Array<{ id: number; name: string; vendor_name: string; units_sold: number; revenue: number }>;
    top_buyers: Array<{ id: number; business_name: string; total_orders: number; total_spent: number }>;
    revenue_trend: Array<{ period: string; value: number }>;
    orders_trend: Array<{ period: string; value: number }>;
}

export default function AnalyticsPage() {
    const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadAnalytics();
    }, []);

    const loadAnalytics = async () => {
        try {
            const response = await fetch(apiUrl("/api/v1/admin/analytics"), {
                credentials: "include",
            });
            if (response.ok) {
                const data = await response.json();
                setAnalytics(data);
            }
        } catch (error) {
            console.error("Failed to load analytics:", error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
            </div>
        );
    }

    if (!analytics) {
        return <div className="text-center py-12 text-slate-500">Failed to load analytics</div>;
    }

    // Safe defaults
    const safeAnalytics = {
        total_revenue: analytics.total_revenue ?? 0,
        total_orders: analytics.total_orders ?? 0,
        total_users: analytics.total_users ?? 0,
        total_vendors: analytics.total_vendors ?? 0,
        revenue_growth: analytics.revenue_growth ?? 0,
        orders_growth: analytics.orders_growth ?? 0,
        revenue_this_month: analytics.revenue_this_month ?? 0,
        orders_this_month: analytics.orders_this_month ?? 0,
        new_users_this_month: analytics.new_users_this_month ?? 0,
        top_vendors: analytics.top_vendors ?? [],
        top_products: analytics.top_products ?? [],
        top_buyers: analytics.top_buyers ?? [],
        revenue_trend: analytics.revenue_trend ?? [],
        orders_trend: analytics.orders_trend ?? [],
    };

    // Transform chart data
    const revenueChartData = safeAnalytics.revenue_trend.map(point => ({
        label: point.period?.split('-')[1] || '',
        value: point.value,
    }));

    const ordersChartData = safeAnalytics.orders_trend.map(point => ({
        label: point.period?.split('-')[1] || '',
        value: point.value,
    }));

    // Table columns
    const vendorColumns: TableColumn<typeof safeAnalytics.top_vendors[0]>[] = [
        {
            key: "name",
            label: "Vendor Name",
            sortable: true,
            render: (val) => <span className="font-semibold text-slate-900">{val}</span>,
        },
        {
            key: "total_orders",
            label: "Orders",
            sortable: true,
            align: "right" as const,
        },
        {
            key: "revenue",
            label: "Revenue",
            sortable: true,
            align: "right" as const,
            render: (val) => <span className="font-bold text-slate-900">{formatGBP(val)}</span>,
        },
    ];

    const productColumns: TableColumn<typeof safeAnalytics.top_products[0]>[] = [
        {
            key: "name",
            label: "Product Name",
            sortable: true,
            render: (val) => <span className="font-semibold text-slate-900">{val}</span>,
        },
        {
            key: "vendor_name",
            label: "Vendor",
            sortable: true,
        },
        {
            key: "units_sold",
            label: "Units",
            sortable: true,
            align: "right" as const,
        },
        {
            key: "revenue",
            label: "Revenue",
            sortable: true,
            align: "right" as const,
            render: (val) => <span className="font-bold text-slate-900">{formatGBP(val)}</span>,
        },
    ];

    const buyerColumns: TableColumn<typeof safeAnalytics.top_buyers[0]>[] = [
        {
            key: "business_name",
            label: "Business Name",
            sortable: true,
            render: (val) => <span className="font-semibold text-slate-900">{val || "N/A"}</span>,
        },
        {
            key: "total_orders",
            label: "Orders",
            sortable: true,
            align: "right" as const,
        },
        {
            key: "total_spent",
            label: "Total Spent",
            sortable: true,
            align: "right" as const,
            render: (val) => <span className="font-bold text-slate-900">{formatGBP(val)}</span>,
        },
    ];

    return (
        <div className="space-y-6 pb-10">
            <div>
                <h1 className="text-4xl font-black text-slate-900 tracking-tight">
                    Analytics Center
                </h1>
                <p className="text-slate-500 mt-2 text-lg">
                    Platform performance and insights
                </p>
            </div>

            {/* Overview Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <PremiumStatCard
                    title="Total Revenue"
                    value={safeAnalytics.total_revenue}
                    prefix="£"
                    decimals={0}
                    icon={DollarSign}
                    iconColor="text-emerald-600"
                    trend={safeAnalytics.revenue_growth >= 0 ? "up" : "down"}
                    trendValue={`${safeAnalytics.revenue_growth >= 0 ? '+' : ''}${safeAnalytics.revenue_growth.toFixed(1)}%`}
                    trendLabel={`This month: ${formatGBP(safeAnalytics.revenue_this_month)}`}
                    variant="gradient"
                />
                <PremiumStatCard
                    title="Total Orders"
                    value={safeAnalytics.total_orders}
                    icon={ShoppingCart}
                    iconColor="text-blue-600"
                    trend={safeAnalytics.orders_growth >= 0 ? "up" : "down"}
                    trendValue={`${safeAnalytics.orders_growth >= 0 ? '+' : ''}${safeAnalytics.orders_growth.toFixed(1)}%`}
                    trendLabel={`This month: ${safeAnalytics.orders_this_month}`}
                />
                <PremiumStatCard
                    title="Total Users"
                    value={safeAnalytics.total_users}
                    icon={Users}
                    iconColor="text-purple-600"
                    trendLabel={`New this month: ${safeAnalytics.new_users_this_month}`}
                />
                <PremiumStatCard
                    title="Active Vendors"
                    value={safeAnalytics.total_vendors}
                    icon={Store}
                    iconColor="text-orange-600"
                />
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Revenue Trend */}
                <PremiumDataCard
                    title="Revenue Trend"
                    subtitle="Last 12 months"
                    icon={TrendingUp}
                >
                    {revenueChartData.length > 0 ? (
                        <PremiumAreaChart
                            data={revenueChartData}
                            height={280}
                            color="#10B981"
                            showGrid
                            showAxes
                            animate
                        />
                    ) : (
                        <p className="text-slate-500 text-sm text-center py-20">No data yet</p>
                    )}
                </PremiumDataCard>

                {/* Orders Trend */}
                <PremiumDataCard
                    title="Orders Trend"
                    subtitle="Last 12 months"
                    icon={ShoppingCart}
                >
                    {ordersChartData.length > 0 ? (
                        <PremiumAreaChart
                            data={ordersChartData}
                            height={280}
                            color="#3B82F6"
                            showGrid
                            showAxes
                            animate
                        />
                    ) : (
                        <p className="text-slate-500 text-sm text-center py-20">No data yet</p>
                    )}
                </PremiumDataCard>
            </div>

            {/* Top Performers */}
            <div className="grid grid-cols-1 gap-6">
                {/* Top Vendors */}
                <PremiumDataCard
                    title="Top Vendors"
                    subtitle="By revenue"
                    icon={Award}
                    padding="none"
                >
                    <div className="p-6 pt-0">
                        {safeAnalytics.top_vendors.length > 0 ? (
                            <PremiumTable
                                columns={vendorColumns}
                                data={safeAnalytics.top_vendors}
                                rowKey="id"
                            />
                        ) : (
                            <p className="text-slate-500 text-sm text-center py-8">No data yet</p>
                        )}
                    </div>
                </PremiumDataCard>

                {/* Top Products */}
                <PremiumDataCard
                    title="Top Products"
                    subtitle="By units sold"
                    icon={Package}
                    padding="none"
                >
                    <div className="p-6 pt-0">
                        {safeAnalytics.top_products.length > 0 ? (
                            <PremiumTable
                                columns={productColumns}
                                data={safeAnalytics.top_products}
                                rowKey="id"
                            />
                        ) : (
                            <p className="text-slate-500 text-sm text-center py-8">No data yet</p>
                        )}
                    </div>
                </PremiumDataCard>

                {/* Top Buyers */}
                <PremiumDataCard
                    title="Top Buyers"
                    subtitle="By total spend"
                    icon={Users}
                    padding="none"
                >
                    <div className="p-6 pt-0">
                        {safeAnalytics.top_buyers.length > 0 ? (
                            <PremiumTable
                                columns={buyerColumns}
                                data={safeAnalytics.top_buyers}
                                rowKey="id"
                            />
                        ) : (
                            <p className="text-slate-500 text-sm text-center py-8">No data yet</p>
                        )}
                    </div>
                </PremiumDataCard>
            </div>
        </div>
    );
}
