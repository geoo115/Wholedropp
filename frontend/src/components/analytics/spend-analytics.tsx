"use client";

import { useState, useEffect } from "react";
import {
    TrendingUp,
    TrendingDown,
    DollarSign,
    ShoppingBag,
    Store,
    Calendar,
    PieChart,
    BarChart3,
    ArrowUpRight,
    ArrowDownRight
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatGBP } from "@/lib/utils";
import { cn } from "@/lib/utils";

// Stat Card
interface StatCardProps {
    title: string;
    value: string;
    change?: number;
    changeLabel?: string;
    icon: React.ElementType;
    iconColor?: string;
    className?: string;
}

export function StatCard({
    title,
    value,
    change,
    changeLabel = "vs last month",
    icon: Icon,
    iconColor = "text-primary-600",
    className
}: StatCardProps) {
    return (
        <Card className={className}>
            <CardContent className="p-6">
                <div className="flex items-start justify-between">
                    <div>
                        <p className="text-sm text-slate-500 mb-1">{title}</p>
                        <p className="text-2xl font-bold text-slate-900">{value}</p>
                        {change !== undefined && (
                            <div className="flex items-center gap-1 mt-2">
                                {change >= 0 ? (
                                    <ArrowUpRight className="h-4 w-4 text-emerald-500" />
                                ) : (
                                    <ArrowDownRight className="h-4 w-4 text-red-500" />
                                )}
                                <span className={cn(
                                    "text-sm font-medium",
                                    change >= 0 ? "text-emerald-600" : "text-red-600"
                                )}>
                                    {Math.abs(change)}%
                                </span>
                                <span className="text-xs text-slate-400">{changeLabel}</span>
                            </div>
                        )}
                    </div>
                    <div className={cn("p-3 rounded-xl bg-slate-100", iconColor.replace("text-", "bg-").replace("-600", "-100"))}>
                        <Icon className={cn("h-6 w-6", iconColor)} />
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

// Spend by Category Chart
interface CategorySpend {
    category: string;
    amount: number;
    percent: number;
    color: string;
}

interface SpendByCategoryProps {
    data?: CategorySpend[];
    className?: string;
}

export function SpendByCategory({ data, className }: SpendByCategoryProps) {
    const defaultData: CategorySpend[] = [
        { category: "Beverages", amount: 2450, percent: 35, color: "bg-blue-500" },
        { category: "Snacks", amount: 1820, percent: 26, color: "bg-emerald-500" },
        { category: "Tobacco", amount: 1400, percent: 20, color: "bg-amber-500" },
        { category: "Dairy", amount: 840, percent: 12, color: "bg-purple-500" },
        { category: "Other", amount: 490, percent: 7, color: "bg-slate-400" },
    ];

    const categories = data || defaultData;
    const total = categories.reduce((sum, c) => sum + c.amount, 0);

    return (
        <Card className={className}>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                    <PieChart className="h-5 w-5 text-slate-600" />
                    Spend by Category
                </CardTitle>
            </CardHeader>
            <CardContent>
                {/* Visual Bar */}
                <div className="flex h-4 rounded-full overflow-hidden mb-6">
                    {categories.map((cat, i) => (
                        <div
                            key={cat.category}
                            className={cn(cat.color, "transition-all")}
                            style={{ width: `${cat.percent}%` }}
                            title={`${cat.category}: ${formatGBP(cat.amount)}`}
                        />
                    ))}
                </div>

                {/* Legend */}
                <div className="space-y-3">
                    {categories.map((cat) => (
                        <div key={cat.category} className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <div className={cn("w-3 h-3 rounded-full", cat.color)} />
                                <span className="text-sm text-slate-700">{cat.category}</span>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className="text-sm font-semibold text-slate-900">
                                    {formatGBP(cat.amount)}
                                </span>
                                <span className="text-xs text-slate-400 w-8 text-right">
                                    {cat.percent}%
                                </span>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="mt-4 pt-4 border-t border-slate-100 flex justify-between">
                    <span className="text-sm font-medium text-slate-700">Total</span>
                    <span className="text-lg font-bold text-slate-900">{formatGBP(total)}</span>
                </div>
            </CardContent>
        </Card>
    );
}

// Top Vendors List
interface TopVendor {
    id: number;
    name: string;
    logo?: string;
    totalSpend: number;
    orderCount: number;
    trend: number;
}

interface TopVendorsProps {
    vendors?: TopVendor[];
    className?: string;
}

export function TopVendors({ vendors, className }: TopVendorsProps) {
    const defaultVendors: TopVendor[] = [
        { id: 1, name: "Metro Wholesale", totalSpend: 3200, orderCount: 12, trend: 15 },
        { id: 2, name: "Cash & Carry Plus", totalSpend: 2100, orderCount: 8, trend: -5 },
        { id: 3, name: "UK Beverages Ltd", totalSpend: 1850, orderCount: 6, trend: 22 },
        { id: 4, name: "Snack Nation", totalSpend: 1200, orderCount: 4, trend: 8 },
        { id: 5, name: "Fresh Daily", totalSpend: 650, orderCount: 3, trend: -10 },
    ];

    const list = vendors || defaultVendors;

    return (
        <Card className={className}>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                    <Store className="h-5 w-5 text-slate-600" />
                    Top Vendors
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    {list.map((vendor, index) => (
                        <div key={vendor.id} className="flex items-center gap-3">
                            <span className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-500">
                                {index + 1}
                            </span>
                            <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center">
                                {vendor.logo ? (
                                    <img src={vendor.logo} alt={vendor.name} className="w-full h-full object-cover rounded-lg" />
                                ) : (
                                    <Store className="h-5 w-5 text-slate-400" />
                                )}
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="font-medium text-slate-900 text-sm truncate">
                                    {vendor.name}
                                </p>
                                <p className="text-xs text-slate-500">
                                    {vendor.orderCount} orders
                                </p>
                            </div>
                            <div className="text-right">
                                <p className="font-semibold text-slate-900">
                                    {formatGBP(vendor.totalSpend)}
                                </p>
                                <div className="flex items-center justify-end gap-1">
                                    {vendor.trend >= 0 ? (
                                        <TrendingUp className="h-3 w-3 text-emerald-500" />
                                    ) : (
                                        <TrendingDown className="h-3 w-3 text-red-500" />
                                    )}
                                    <span className={cn(
                                        "text-xs font-medium",
                                        vendor.trend >= 0 ? "text-emerald-600" : "text-red-600"
                                    )}>
                                        {Math.abs(vendor.trend)}%
                                    </span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}

// Monthly Spend Chart
interface MonthlySpend {
    month: string;
    amount: number;
}

interface MonthlySpendChartProps {
    data?: MonthlySpend[];
    className?: string;
}

export function MonthlySpendChart({ data, className }: MonthlySpendChartProps) {
    const defaultData: MonthlySpend[] = [
        { month: "Jul", amount: 4200 },
        { month: "Aug", amount: 5100 },
        { month: "Sep", amount: 4800 },
        { month: "Oct", amount: 6200 },
        { month: "Nov", amount: 7500 },
        { month: "Dec", amount: 8900 },
    ];

    const months = data || defaultData;
    const maxAmount = Math.max(...months.map(m => m.amount));

    return (
        <Card className={className}>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                    <BarChart3 className="h-5 w-5 text-slate-600" />
                    Monthly Spend Trend
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="flex items-end justify-between gap-2 h-40">
                    {months.map((m, i) => (
                        <div key={m.month} className="flex-1 flex flex-col items-center gap-2">
                            <div
                                className={cn(
                                    "w-full rounded-t-lg transition-all",
                                    i === months.length - 1 ? "bg-primary-500" : "bg-slate-200 hover:bg-slate-300"
                                )}
                                style={{ height: `${(m.amount / maxAmount) * 100}%` }}
                                title={formatGBP(m.amount)}
                            />
                            <span className="text-xs text-slate-500">{m.month}</span>
                        </div>
                    ))}
                </div>

                <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                    <div>
                        <p className="text-xs text-slate-500">This month</p>
                        <p className="text-lg font-bold text-slate-900">
                            {formatGBP(months[months.length - 1]?.amount || 0)}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs text-slate-500">6-month total</p>
                        <p className="text-lg font-bold text-slate-900">
                            {formatGBP(months.reduce((sum, m) => sum + m.amount, 0))}
                        </p>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

// Full Spend Analytics Dashboard
interface SpendAnalyticsProps {
    className?: string;
}

export function SpendAnalyticsDashboard({ className }: SpendAnalyticsProps) {
    const [period, setPeriod] = useState<"week" | "month" | "year">("month");

    return (
        <div className={cn("space-y-6", className)}>
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-xl font-bold text-slate-900">Spend Analytics</h2>
                    <p className="text-slate-500">Track your purchasing patterns</p>
                </div>
                <div className="flex gap-2">
                    {(["week", "month", "year"] as const).map((p) => (
                        <Button
                            key={p}
                            variant={period === p ? "primary" : "outline"}
                            size="sm"
                            onClick={() => setPeriod(p)}
                        >
                            {p.charAt(0).toUpperCase() + p.slice(1)}
                        </Button>
                    ))}
                </div>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <StatCard
                    title="Total Spend"
                    value="£7,500"
                    change={12}
                    icon={DollarSign}
                    iconColor="text-emerald-600"
                />
                <StatCard
                    title="Orders Placed"
                    value="24"
                    change={8}
                    icon={ShoppingBag}
                    iconColor="text-blue-600"
                />
                <StatCard
                    title="Avg Order Value"
                    value="£312.50"
                    change={-3}
                    icon={TrendingUp}
                    iconColor="text-purple-600"
                />
                <StatCard
                    title="Active Vendors"
                    value="8"
                    change={2}
                    icon={Store}
                    iconColor="text-amber-600"
                />
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <MonthlySpendChart />
                <SpendByCategory />
            </div>

            {/* Top Vendors */}
            <TopVendors />
        </div>
    );
}
