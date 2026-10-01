"use client";

import { useState, useEffect } from "react";
import { DollarSign, TrendingUp, Calendar, CreditCard, ArrowUp, ArrowDown } from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/api";

interface EarningsData {
    this_week: number;
    last_week: number;
    this_month: number;
    last_month: number;
    all_time: number;
    weekly_breakdown: Array<{
        date: string;
        amount: number;
        delivery_count: number;
    }>;
}

export default function EarningsPage() {
    const [earnings, setEarnings] = useState<EarningsData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchEarnings();
    }, []);

    const fetchEarnings = async () => {
        try {
            const result = await api.driver.getEarnings();
            if (result.success && result.data) {
                // Map backend response (DriverPerformanceMetrics) to frontend expected structure (EarningsData)
                const data = result.data;
                setEarnings({
                    this_week: 0, // Not available in backend yet
                    last_week: 0, // Not available in backend yet
                    this_month: data.this_month_earnings || 0,
                    last_month: 0, // Not available in backend yet
                    all_time: data.earnings || data.total_earnings || 0,
                    weekly_breakdown: [] // Not available in backend yet
                });
            } else {
                console.error("Failed to fetch earnings:", result.error);
            }
        } catch (error) {
            console.error("Failed to fetch earnings:", error);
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

    if (!earnings) {
        return (
            <div className="text-center py-12">
                <p className="text-slate-600 dark:text-slate-400">Failed to load earnings data</p>
            </div>
        );
    }

    const weekChange = earnings.this_week - earnings.last_week;
    const monthChange = earnings.this_month - earnings.last_month;

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Earnings</h1>
                <p className="text-slate-500 mt-2">Track your income and payment history</p>
            </div>

            {/* Main Stats */}
            <div className="grid md:grid-cols-3 gap-6">
                <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-2xl border-2 border-emerald-200 p-6">
                    <div className="flex items-center gap-2 text-emerald-700 mb-2">
                        <DollarSign className="h-5 w-5" />
                        <span className="text-sm font-semibold">This Week</span>
                    </div>
                    <div className="text-4xl font-bold text-emerald-900 mb-2">
                        £{(earnings.this_week || 0).toFixed(2)}
                    </div>
                    <div className={`flex items-center gap-1 text-sm font-medium ${weekChange >= 0 ? "text-emerald-600" : "text-rose-600"
                        }`}>
                        {weekChange >= 0 ? (
                            <ArrowUp className="h-4 w-4" />
                        ) : (
                            <ArrowDown className="h-4 w-4" />
                        )}
                        £{Math.abs(weekChange || 0).toFixed(2)} vs last week
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-2xl border-2 border-slate-200 dark:border-slate-800 p-6">
                    <div className="flex items-center gap-2 text-slate-600 mb-2">
                        <Calendar className="h-5 w-5" />
                        <span className="text-sm font-semibold">This Month</span>
                    </div>
                    <div className="text-4xl font-bold text-slate-900 mb-2">
                        £{(earnings.this_month || 0).toFixed(2)}
                    </div>
                    <div className={`flex items-center gap-1 text-sm font-medium ${monthChange >= 0 ? "text-emerald-600" : "text-rose-600"
                        }`}>
                        {monthChange >= 0 ? (
                            <ArrowUp className="h-4 w-4" />
                        ) : (
                            <ArrowDown className="h-4 w-4" />
                        )}
                        £{Math.abs(monthChange || 0).toFixed(2)} vs last month
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-2xl border-2 border-slate-200 dark:border-slate-800 p-6">
                    <div className="flex items-center gap-2 text-slate-600 mb-2">
                        <TrendingUp className="h-5 w-5" />
                        <span className="text-sm font-semibold">All Time</span>
                    </div>
                    <div className="text-4xl font-bold text-slate-900 dark:text-white">
                        £{(earnings.all_time || 0).toFixed(2)}
                    </div>
                    <div className="text-sm text-slate-500 mt-2">
                        Total earned
                    </div>
                </div>
            </div>

            {/* Weekly Breakdown */}
            <div className="bg-white dark:bg-slate-900 rounded-xl border p-6">
                <h2 className="text-lg font-semibold mb-4">Last 7 Days</h2>
                <div className="space-y-3">
                    {earnings.weekly_breakdown && earnings.weekly_breakdown.length > 0 ? (
                        earnings.weekly_breakdown.map((day) => {
                            const date = new Date(day.date);
                            const dayName = date.toLocaleDateString('en-GB', { weekday: 'short' });
                            const dateStr = date.toLocaleDateString('en-GB', { month: 'short', day: 'numeric' });

                            return (
                                <div key={day.date} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 dark:bg-slate-800 transition-colors">
                                    <div className="flex items-center gap-4">
                                        <div className="text-center">
                                            <div className="text-sm font-bold text-slate-900 dark:text-white">{dayName}</div>
                                            <div className="text-xs text-slate-500 dark:text-slate-400">{dateStr}</div>
                                        </div>
                                        <div className="text-sm text-slate-600 dark:text-slate-400">
                                            {day.delivery_count} {day.delivery_count === 1 ? 'delivery' : 'deliveries'}
                                        </div>
                                    </div>
                                    <div className="text-xl font-bold text-emerald-600">
                                        £{(day.amount || 0).toFixed(2)}
                                    </div>
                                </div>
                            );
                        })
                    ) : (
                        <p className="text-center text-slate-500 py-8">No earnings data for the past week</p>
                    )}
                </div>
            </div>

            {/* Payment Info */}
            <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl border-2 border-blue-200 p-6">
                <div className="flex items-center gap-2 mb-3">
                    <CreditCard className="h-5 w-5 text-blue-600" />
                    <h2 className="font-semibold">Payment Information</h2>
                </div>
                <p className="text-sm text-slate-600 mb-4">
                    Earnings are paid weekly on Fridays via bank transfer.
                </p>
                <div className="grid md:grid-cols-2 gap-4 text-sm">
                    <div>
                        <div className="text-slate-500 dark:text-slate-400">Next Payment Date</div>
                        <div className="font-semibold">Friday, January 17, 2026</div>
                    </div>
                    <div>
                        <div className="text-slate-500 dark:text-slate-400">Payment Method</div>
                        <div className="font-semibold">Bank Transfer (****1234)</div>
                    </div>
                </div>
                <Link
                    href="/driver/profile"
                    className="mt-4 inline-block text-blue-600 hover:text-blue-700 font-medium text-sm"
                >
                    Update payment details →
                </Link>
            </div>
        </div>
    );
}
