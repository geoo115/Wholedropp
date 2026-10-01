/**
 * Admin Revenue Dashboard Page
 * 
 * Revenue breakdown and commission tracking with:
 * - Revenue by vendor charts
 * - Revenue by category
 * - Commission earned
 * - Period comparisons
 */

"use client";

import { useState } from "react";
import {
    DollarSign,
    TrendingUp,
    Package,
    Users,
    Calendar,
} from "lucide-react";
import {
    PremiumStatCard,
    PremiumDataCard,
    PremiumTable,
    TableColumn,
} from "@/components/dashboard/premium";
import { PremiumAreaChart, PremiumDonutChart } from "@/components/dashboard/premium/charts";

export default function AdminRevenuePage() {
    // Mock data
    const revenueData = Array.from({ length: 12 }, (_, i) => ({
        label: new Date(2024, i, 1).toLocaleDateString("en-GB", { month: "short" }),
        value: Math.round(50000 + Math.random() * 30000),
    }));

    const categoryData = [
        { label: "Food & Beverage", value: 125000, color: "#3B82F6" },
        { label: "Office Supplies", value: 85000, color: "#8B5CF6" },
        { label: "Cleaning", value: 65000, color: "#10B981" },
        { label: "Equipment", value: 45000, color: "#F59E0B" },
    ];

    const topVendors = [
        { id: 1, name: "Premium Supplies Ltd", revenue: 45000, commission: 2250, orders: 145 },
        { id: 2, name: "Quality Foods Co", revenue: 38000, commission: 1900, orders: 112 },
        { id: 3, name: "Office Direct", revenue: 32000, commission: 1600, orders: 98 },
    ];

    const vendorColumns: TableColumn<typeof topVendors[0]>[] = [
        {
            key: "name",
            label: "Vendor",
            sortable: true,
            render: (val) => <span className="font-semibold text-slate-900 dark:text-white">{val}</span>,
        },
        {
            key: "orders",
            label: "Orders",
            sortable: true,
            align: "right" as const,
        },
        {
            key: "revenue",
            label: "Revenue",
            sortable: true,
            align: "right" as const,
            render: (val) => <span className="font-bold text-slate-900 dark:text-white">£{val.toLocaleString()}</span>,
        },
        {
            key: "commission",
            label: "Commission (5%)",
            sortable: true,
            align: "right" as const,
            render: (val) => <span className="font-bold text-emerald-600">£{val.toLocaleString()}</span>,
        },
    ];

    const totalRevenue = 320000;
    const totalCommission = 16000;

    return (
        <div className="space-y-6 pb-10">
            <div>
                <h1 className="text-4xl font-black text-slate-900 tracking-tight">
                    Revenue Dashboard
                </h1>
                <p className="text-slate-500 mt-2 text-lg">
                    Platform revenue breakdown and commission tracking
                </p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <PremiumStatCard
                    title="Total Revenue"
                    value={totalRevenue}
                    prefix="£"
                    decimals={0}
                    icon={DollarSign}
                    iconColor="text-emerald-600"
                    trend="up"
                    trendValue="+18.2%"
                    variant="gradient"
                />
                <PremiumStatCard
                    title="Commission Earned"
                    value={totalCommission}
                    prefix="£"
                    decimals={0}
                    icon={TrendingUp}
                    iconColor="text-blue-600"
                    trend="up"
                    trendValue="+18.2%"
                />
                <PremiumStatCard
                    title="Active Vendors"
                    value={52}
                    icon={Users}
                    iconColor="text-indigo-600"
                    trend="up"
                    trendValue="+3"
                />
                <PremiumStatCard
                    title="Avg Order Value"
                    value={485}
                    prefix="£"
                    decimals={0}
                    icon={Package}
                    iconColor="text-amber-600"
                    trend="up"
                    trendValue="+12%"
                />
            </div>

            {/* Charts Row */}
            <div className="grid lg:grid-cols-3 gap-6">
                {/* Revenue Trend */}
                <div className="lg:col-span-2">
                    <PremiumDataCard
                        title="Revenue Trend"
                        subtitle="Last 12 months"
                        icon={TrendingUp}
                    >
                        <PremiumAreaChart
                            data={revenueData}
                            height={300}
                            color="#10B981"
                            showGrid
                            showAxes
                            animate
                        />
                    </PremiumDataCard>
                </div>

                {/* Revenue by Category */}
                <PremiumDataCard
                    title="By Category"
                    subtitle="Revenue breakdown"
                    icon={Package}
                >
                    <PremiumDonutChart
                        data={categoryData}
                        centerLabel="Total"
                        centerValue="£320K"
                    />
                </PremiumDataCard>
            </div>

            {/* Top Vendors Table */}
            <PremiumDataCard
                title="Top Vendors"
                subtitle="By revenue"
                icon={Users}
                padding="none"
            >
                <div className="p-6 pt-0">
                    <PremiumTable
                        columns={vendorColumns}
                        data={topVendors}
                        rowKey="id"
                    />
                </div>
            </PremiumDataCard>
        </div>
    );
}
