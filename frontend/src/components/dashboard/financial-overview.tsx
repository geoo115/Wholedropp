"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, ArrowDownRight, TrendingUp, TrendingDown, DollarSign, Wallet } from "lucide-react";
import { api } from "@/lib/api";
import { formatGBP } from "@/lib/utils";
import Link from "next/link";
import { cn } from "@/lib/utils";

import { useAuthReady } from "@/context/auth-context";

interface FinancialStats {
    revenue: {
        total: number;
        trend: number;
    };
    expenses: {
        total: number;
        trend: number;
    };
    profit: {
        net: number;
        trend: number;
    };
}

export function FinancialOverview() {
    const [stats, setStats] = useState<FinancialStats | null>(null);
    const [loading, setLoading] = useState(true);
    const { isAuthReady, isAuthenticated } = useAuthReady();

    useEffect(() => {
        if (isAuthReady && isAuthenticated) {
            loadData();
        } else if (isAuthReady && !isAuthenticated) {
            setLoading(false);
        }
    }, [isAuthReady, isAuthenticated]);

    const loadData = async () => {
        try {
            const response = await api.accounting.getDashboard();
            if (response.success && response.data) {
                setStats(response.data);
            }
        } catch (err) {
            console.error("Failed to load financial stats", err);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="grid sm:grid-cols-3 gap-4">
                {[1, 2, 3].map((i) => (
                    <div key={i} className="card p-5 animate-pulse">
                        <div className="h-4 w-24 bg-slate-200 rounded mb-4" />
                        <div className="h-8 w-32 bg-slate-200 rounded" />
                    </div>
                ))}
            </div>
        );
    }

    // Fallback if no data (e.g. fresh account)
    const data = stats || {
        revenue: { total: 0, trend: 0 },
        expenses: { total: 0, trend: 0 },
        profit: { net: 0, trend: 0 }
    };

    return (
        <div className="grid sm:grid-cols-3 gap-4">
            {/* Revenue Card */}
            <div className="glass-card p-5 group">
                <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                    <TrendingUp className="h-24 w-24 text-primary-600" />
                </div>
                <div className="relative z-10">
                    <p className="text-sm font-medium text-slate-500 mb-1">Revenue (MTD)</p>
                    <p className="text-3xl font-bold text-slate-900 tracking-tight">{formatGBP(data.revenue.total)}</p>

                    <div className="flex items-center gap-2 mt-3">
                        <div className={cn("px-2 py-0.5 rounded-full text-xs font-bold flex items-center gap-1",
                            data.revenue.trend >= 0 ? "bg-emerald-50 text-emerald-700 border border-emerald-100" : "bg-rose-50 text-rose-700 border border-rose-100")}>
                            {data.revenue.trend >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                            {Math.abs(data.revenue.trend)}%
                        </div>
                        <span className="text-xs text-slate-400">vs last month</span>
                    </div>
                </div>
            </div>

            {/* Expenses Card */}
            <div className="glass-card p-5 group">
                <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                    <Wallet className="h-24 w-24 text-rose-600" />
                </div>
                <div className="relative z-10">
                    <p className="text-sm font-medium text-slate-500 mb-1">Expenses</p>
                    <p className="text-3xl font-bold text-slate-900 tracking-tight">{formatGBP(data.expenses.total)}</p>
                    <div className="flex items-center gap-1 mt-3">
                        <span className="text-xs text-slate-400">Includes COGS & Overhead</span>
                    </div>
                </div>
            </div>

            {/* Net Profit Card */}
            <div className="glass-card p-5 relative overflow-hidden bg-gradient-to-br from-emerald-50/50 to-teal-50/30 border-emerald-100/50">
                <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-400/10 rounded-full blur-3xl -mr-10 -mt-10"></div>

                <div className="relative z-10">
                    <div className="flex items-center justify-between mb-1">
                        <p className="text-sm font-bold text-emerald-900/70">Net Profit</p>
                        <div className="bg-emerald-100/80 p-1.5 rounded-lg">
                            <DollarSign className="h-4 w-4 text-emerald-700" />
                        </div>
                    </div>
                    <p className="text-3xl font-black text-emerald-800 tracking-tight">{formatGBP(data.profit.net)}</p>

                    <div className="flex items-center gap-2 mt-3">
                        <div className={cn("px-2 py-0.5 rounded-full text-xs font-bold flex items-center gap-1",
                            data.profit.trend >= 0 ? "bg-white/60 text-emerald-700 shadow-sm" : "bg-white/60 text-rose-700 shadow-sm")}>
                            {data.profit.trend >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                            {Math.abs(data.profit.trend)}%
                        </div>
                        <span className="text-xs text-emerald-800/50 font-medium">Margin</span>
                    </div>
                </div>
            </div>

            {/* View Full Report Link */}
            <div className="sm:col-span-3 flex justify-end">
                <Link href="/dashboard/accounting/reports" className="text-sm font-medium text-slate-500 hover:text-primary-600 transition-colors flex items-center gap-1 group">
                    Detailed P&L Report
                    <ArrowUpRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </Link>
            </div>
        </div>
    );
}
