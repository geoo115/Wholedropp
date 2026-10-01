"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import Link from "next/link";
import { TrendingUp, TrendingDown, DollarSign, ShoppingCart, AlertCircle, Calendar } from "lucide-react";
import { formatGBP } from "@/lib/utils";

interface DashboardData {
    revenue: {
        total: number;
        trend: number; // percentage change
        by_month: { month: string; amount: number }[];
    };
    expenses: {
        total: number;
        trend: number;
        by_category: { category: string; amount: number }[];
    };
    profit: {
        net: number;
        margin: number; // percentage
        trend: number;
    };
    orders: {
        count: number;
        average_value: number;
    };
}

export default function AccountingDashboard() {
    const [data, setData] = useState<DashboardData | null>(null);
    const [loading, setLoading] = useState(true);
    const [period, setPeriod] = useState<"30d" | "90d" | "365d">("30d");

    useEffect(() => {
        loadDashboard();
    }, [period]);

    const loadDashboard = async () => {
        setLoading(true);
        try {
            const response = await api.accounting.getDashboard();
            if (response.success && response.data) {
                setData(response.data);
            } else {
                // Set empty data for first-time users
                setData({
                    revenue: { total: 0, trend: 0, by_month: [] },
                    expenses: { total: 0, trend: 0, by_category: [] },
                    profit: { net: 0, margin: 0, trend: 0 },
                    orders: { count: 0, average_value: 0 }
                });
            }
        } catch (err: any) {
            console.error("Failed to load dashboard", err);
            // Set empty data structure instead of showing error for first-time users
            setData({
                revenue: { total: 0, trend: 0, by_month: [] },
                expenses: { total: 0, trend: 0, by_category: [] },
                profit: { net: 0, margin: 0, trend: 0 },
                orders: { count: 0, average_value: 0 }
            });
        } finally {
            setLoading(false);
        }
    };

    const MetricCard = ({
        icon: Icon,
        label,
        value,
        trend,
        color = "primary",
        subtitle,
    }: {
        icon: any;
        label: string;
        value: string;
        trend?: number;
        color?: string;
        subtitle?: string;
    }) => (
        <div className="card p-6">
            <div className="flex items-start justify-between mb-3">
                <div className={`w-12 h-12 rounded-xl bg-${color}-100 dark:bg-${color}-900/20 flex items-center justify-center`}>
                    <Icon className={`h-6 w-6 text-${color}-600 dark:text-${color}-400`} />
                </div>
                {trend !== undefined && (
                    <div
                        className={`flex items-center gap-1 text-sm font-semibold ${trend >= 0 ? "text-green-600" : "text-red-600"
                            }`}
                    >
                        {trend >= 0 ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                        {Math.abs(trend).toFixed(1)}%
                    </div>
                )}
            </div>
            <p className="text-sm text-slate-500 mb-1">{label}</p>
            <p className="text-3xl font-bold text-slate-900 dark:text-white">{value}</p>
            {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
        </div>
    );

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Financial Dashboard</h1>
                    <p className="text-slate-600 mt-1">Track your profit, revenue, and expenses</p>
                </div>

                {/* Period Selector */}
                <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
                    {[
                        { key: "30d", label: "30 Days" },
                        { key: "90d", label: "90 Days" },
                        { key: "365d", label: "Year" },
                    ].map((p) => (
                        <button
                            key={p.key}
                            onClick={() => setPeriod(p.key as any)}
                            className={`px-4 py-2 rounded-md text-sm font-semibold transition-all ${period === p.key
                                ? "bg-white dark:bg-slate-700 text-primary-700 dark:text-primary-300 shadow-sm"
                                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                                }`}
                        >
                            {p.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Upgrade CTA for Basic users */}
            <div className="card p-6 bg-gradient-to-r from-primary-50 to-blue-50 dark:from-primary-950/40 dark:to-blue-950/40 border-primary-200 dark:border-primary-800">
                <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center flex-shrink-0">
                        <TrendingUp className="h-6 w-6 text-primary-600" />
                    </div>
                    <div className="flex-1">
                        <h3 className="font-bold text-slate-900 dark:text-white text-lg mb-2">
                            🎉 Welcome to Built-in Accounting!
                        </h3>
                        <p className="text-slate-700 dark:text-slate-300 mb-4">
                            Track your business finances without needing Xero or QuickBooks. Everything you need is
                            right here.
                        </p>
                        <div className="flex gap-3">
                            <Link href="/dashboard/accounting/expenses/new">
                                <button className="px-4 py-2 bg-primary-600 text-white rounded-lg font-semibold hover:bg-primary-700 transition-colors">
                                    Add First Expense
                                </button>
                            </Link>
                            <Link href="/dashboard/accounting/reports">
                                <button className="px-4 py-2 bg-white dark:bg-slate-800 text-primary-700 dark:text-primary-300 rounded-lg font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors border border-primary-200 dark:border-primary-800">
                                    View Reports
                                </button>
                            </Link>
                        </div>
                    </div>
                </div>
            </div>

            {loading ? (
                <div className="grid md:grid-cols-3 gap-4">
                    {[1, 2, 3].map((i) => (
                        <div key={i} className="card p-6 animate-pulse">
                            <div className="h-12 w-12 bg-slate-200 rounded-xl mb-3"></div>
                            <div className="h-4 bg-slate-200 rounded w-1/2 mb-2"></div>
                            <div className="h-8 bg-slate-200 rounded w-3/4"></div>
                        </div>
                    ))}
                </div>
            ) : data ? (
                <>
                    {/* Key Metrics */}
                    <div className="grid md:grid-cols-3 gap-4">
                        <MetricCard
                            icon={DollarSign}
                            label="Net Profit"
                            value={formatGBP(data.profit.net)}
                            trend={data.profit.trend}
                            color="green"
                            subtitle={`${data.profit.margin.toFixed(1)}% margin`}
                        />
                        <MetricCard
                            icon={TrendingUp}
                            label="Total Revenue"
                            value={formatGBP(data.revenue.total)}
                            trend={data.revenue.trend}
                            color="primary"
                            subtitle={`${data.orders.count} orders`}
                        />
                        <MetricCard
                            icon={ShoppingCart}
                            label="Total Expenses"
                            value={formatGBP(data.expenses.total)}
                            trend={data.expenses.trend}
                            color="orange"
                        />
                    </div>

                    {/* Charts Row */}
                    <div className="grid lg:grid-cols-2 gap-6">
                        {/* Revenue Trend */}
                        <div className="card p-6">
                            <h3 className="font-bold text-slate-900 dark:text-white mb-4">Revenue by Month</h3>
                            <div className="h-64 flex items-end gap-2">
                                {data.revenue.by_month.map((month, i) => {
                                    const maxAmount = Math.max(...data.revenue.by_month.map((m) => m.amount));
                                    const heightPercent = (month.amount / maxAmount) * 100;
                                    return (
                                        <div key={i} className="flex-1 flex flex-col items-center gap-2">
                                            <div
                                                className="w-full bg-primary-500 rounded-t hover:bg-primary-600 transition-colors cursor-pointer relative group"
                                                style={{ height: `${heightPercent}%`, minHeight: "20px" }}
                                            >
                                                <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 bg-slate-900 text-white px-2 py-1 rounded text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity">
                                                    {formatGBP(month.amount)}
                                                </div>
                                            </div>
                                            <p className="text-xs text-slate-500 font-medium">{month.month}</p>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Expenses by Category */}
                        <div className="card p-6">
                            <h3 className="font-bold text-slate-900 dark:text-white mb-4">Expenses by Category</h3>
                            <div className="space-y-3">
                                {data.expenses.by_category.map((cat, i) => {
                                    const percentage = (cat.amount / data.expenses.total) * 100;
                                    return (
                                        <div key={i}>
                                            <div className="flex items-center justify-between mb-1">
                                                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{cat.category}</span>
                                                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                                                    {formatGBP(cat.amount)}
                                                </span>
                                            </div>
                                            <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                                <div
                                                    className="h-full bg-orange-500 rounded-full"
                                                    style={{ width: `${percentage}%` }}
                                                ></div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    {/* Quick Actions */}
                    <div className="card p-6">
                        <h3 className="font-bold text-slate-900 dark:text-white mb-4">Quick Actions</h3>
                        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                            <Link href="/dashboard/accounting/expenses/new">
                                <button className="p-4 border-2 border-slate-200 dark:border-slate-800 rounded-xl hover:border-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-all text-left w-full">
                                    <Calendar className="h-5 w-5 text-primary-600 mb-2" />
                                    <p className="font-semibold text-slate-900 dark:text-white">Add Expense</p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Record a business expense</p>
                                </button>
                            </Link>
                            <Link href="/dashboard/accounting/reports">
                                <button className="p-4 border-2 border-slate-200 dark:border-slate-800 rounded-xl hover:border-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-all text-left w-full">
                                    <TrendingUp className="h-5 w-5 text-green-600 mb-2" />
                                    <p className="font-semibold text-slate-900 dark:text-white">View P&L Statement</p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Profit & loss report</p>
                                </button>
                            </Link>
                            <Link href="/dashboard/accounting/reports">
                                <button className="p-4 border-2 border-slate-200 dark:border-slate-800 rounded-xl hover:border-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-all text-left w-full">
                                    <DollarSign className="h-5 w-5 text-blue-600 mb-2" />
                                    <p className="font-semibold text-slate-900 dark:text-white">Export Report</p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Download CSV/PDF</p>
                                </button>
                            </Link>
                            <Link href="/dashboard/accounting/reports">
                                <button className="p-4 border-2 border-slate-200 dark:border-slate-800 rounded-xl hover:border-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-all text-left w-full">
                                    <AlertCircle className="h-5 w-5 text-amber-600 mb-2" />
                                    <p className="font-semibold text-slate-900 dark:text-white">VAT Report</p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Tax-ready exports</p>
                                </button>
                            </Link>
                        </div>
                    </div>
                </>
            ) : null}
        </div>
    );
}
