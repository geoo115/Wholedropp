/**
 * Driver Analytics Page
 * 
 * Performance analytics and earnings breakdown for drivers
 */

"use client";

import { useState } from "react";
import {
    TrendingUp,
    DollarSign,
    Package,
    Clock,
    Star,
    MapPin,
    Calendar,
} from "lucide-react";
import {
    PremiumStatCard,
    PremiumDataCard,
    PremiumAreaChart,
    PremiumTable,
    TableColumn,
} from "@/components/dashboard/premium";
import { HeatMap } from "@/components/dashboard/premium/charts/heat-map";

interface EarningsData {
    date: string;
    earnings: number;
    deliveries: number;
}

export default function DriverAnalyticsPage() {
    const [period, setPeriod] = useState<"week" | "month" | "year">("week");

    const earningsData: EarningsData[] = Array.from({ length: 7 }, (_, i) => ({
        date: new Date(Date.now() - (6 - i) * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
        earnings: Math.floor(Math.random() * 100) + 50,
        deliveries: Math.floor(Math.random() * 15) + 5,
    }));

    const activityData = Array.from({ length: 365 }, (_, i) => ({
        date: new Date(Date.now() - (364 - i) * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
        count: Math.floor(Math.random() * 15),
    }));

    const earningsTableColumns: TableColumn<EarningsData>[] = [
        {
            key: "date",
            label: "Date",
            sortable: true,
            render: (val) => new Date(val).toLocaleDateString("en-GB"),
        },
        {
            key: "deliveries",
            label: "Deliveries",
            sortable: true,
            align: "center",
        },
        {
            key: "earnings",
            label: "Earnings",
            sortable: true,
            align: "right",
            render: (val) => `£${val.toFixed(2)}`,
        },
    ];

    return (
        <div className="space-y-6 pb-10">
            <div>
                <h1 className="text-4xl font-black text-slate-900 tracking-tight">
                    Performance Analytics
                </h1>
                <p className="text-slate-500 mt-2 text-lg">Track your earnings and delivery performance</p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <PremiumStatCard
                    title="Total Earnings"
                    value={1450.50}
                    prefix="£"
                    decimals={2}
                    icon={DollarSign}
                    iconColor="text-emerald-600"
                    trend="up"
                    trendValue="+12.5%"
                    variant="gradient"
                />
                <PremiumStatCard
                    title="Deliveries"
                    value={87}
                    icon={Package}
                    iconColor="text-blue-600"
                    trend="up"
                    trendValue="+8"
                />
                <PremiumStatCard
                    title="Avg Rating"
                    value={4.8}
                    decimals={1}
                    icon={Star}
                    iconColor="text-amber-600"
                />
                <PremiumStatCard
                    title="Distance"
                    value={342}
                    icon={MapPin}
                    iconColor="text-purple-600"
                    trendLabel="miles this week"
                />
            </div>

            {/* Earnings Chart */}
            <PremiumDataCard title="Earnings Trend" subtitle="Last 7 days" icon={TrendingUp}>
                <PremiumAreaChart
                    data={earningsData.map((d) => ({ label: d.date, value: d.earnings }))}
                    height={300}
                    color="#10b981"
                />
            </PremiumDataCard>

            {/* Activity Heatmap */}
            <PremiumDataCard
                title="Delivery Activity"
                subtitle="Last 12 months"
                icon={Calendar}
            >
                <HeatMap data={activityData} />
            </PremiumDataCard>

            {/* Earnings Breakdown */}
            <PremiumDataCard
                title="Earnings Breakdown"
                subtitle="Detailed daily earnings"
                icon={DollarSign}
                padding="none"
            >
                <div className="p-6 pt-0">
                    <PremiumTable columns={earningsTableColumns} data={earningsData} rowKey="date" />
                </div>
            </PremiumDataCard>
        </div>
    );
}
