"use client";

import { useEffect, useState } from "react";
import { Target, TrendingUp, AlertCircle, Calendar } from "lucide-react";
import { formatGBP } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { useAuthReady } from "@/context/auth-context";
import { api } from "@/lib/api";

interface BudgetData {
    monthlyBudget: number;
    currentSpending: number;
    daysRemaining: number;
    dailyAverage: number;
    projectedTotal: number;
}

export function BudgetProgress() {
    const [data, setData] = useState<BudgetData | null>(null);
    const [loading, setLoading] = useState(true);
    const { isAuthReady, isAuthenticated } = useAuthReady();

    useEffect(() => {
        if (isAuthReady && isAuthenticated) {
            loadBudgetData();
        } else if (isAuthReady && !isAuthenticated) {
            setLoading(false);
        }
    }, [isAuthReady, isAuthenticated]);

    const loadBudgetData = async () => {
        try {
            const response = await api.accounting.getDashboard();
            
            const now = new Date();
            const totalDaysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
            const daysPassed = now.getDate();
            const daysRemaining = totalDaysInMonth - daysPassed;

            const currentSpending = response.success && response.data ? response.data.expenses?.total || 0 : 0;
            
            const dailyAverage = daysPassed > 0 ? currentSpending / daysPassed : 0;
            const projectedTotal = currentSpending + (dailyAverage * daysRemaining);

            setData({
                monthlyBudget: 10000, // TODO: Make configurable
                currentSpending,
                daysRemaining,
                dailyAverage,
                projectedTotal
            });
        } catch (err) {
            console.error("Failed to load budget data:", err);
        } finally {
            setLoading(false);
        }
    }; 

    if (loading) {
        return (
            <div className="card p-6 animate-pulse">
                <div className="flex justify-between mb-6">
                    <div className="h-6 w-32 bg-slate-200 rounded" />
                    <div className="h-6 w-16 bg-slate-200 rounded" />
                </div>
                <div className="h-4 bg-slate-200 rounded-full mb-4" />
                <div className="h-8 w-24 bg-slate-200 rounded" />
            </div>
        );
    }

    const budget = data || { monthlyBudget: 10000, currentSpending: 0, daysRemaining: 15, dailyAverage: 0, projectedTotal: 0 };
    const percentUsed = Math.min((budget.currentSpending / budget.monthlyBudget) * 100, 100);
    const isOverBudget = budget.currentSpending > budget.monthlyBudget;
    const isProjectedOver = budget.projectedTotal > budget.monthlyBudget;
    
    // Status Logic
    let statusColor = "bg-primary-500";
    let statusText = "On Track";
    let StatusIcon = TrendingUp;
    let statusBg = "bg-emerald-50 text-emerald-700 border-emerald-100";

    if (isOverBudget) {
        statusColor = "bg-rose-500";
        statusText = "Exceeded";
        StatusIcon = AlertCircle;
        statusBg = "bg-rose-50 text-rose-700 border-rose-100";
    } else if (isProjectedOver) {
        statusColor = "bg-amber-500";
        statusText = "Risk";
        StatusIcon = AlertCircle;
        statusBg = "bg-amber-50 text-amber-700 border-amber-100";
    }

    return (
        <div className="card p-6 flex flex-col h-full relative overflow-hidden">
            {/* Background Chart Effect */}
            <div className="absolute right-0 bottom-0 opacity-5 pointer-events-none">
                <Target className="w-32 h-32 text-slate-400 -mb-8 -mr-8" />
            </div>

            <div className="flex items-center justify-between mb-6 relative z-10">
                <h3 className="font-bold text-slate-900 flex items-center gap-2">
                    <Target className="h-5 w-5 text-primary-600" />
                    Budget Goal
                </h3>
                <span className={cn("badge border", statusBg)}>
                    <StatusIcon className="h-3 w-3 mr-1" />
                    {statusText}
                </span>
            </div>

            {/* Main Metric */}
            <div className="mb-4 relative z-10">
                <p className="text-3xl font-bold text-slate-900 tracking-tight">
                    {formatGBP(budget.currentSpending)}
                </p>
                <div className="flex justify-between items-end mt-1">
                    <p className="text-sm text-slate-500 font-medium">
                        of {formatGBP(budget.monthlyBudget)} limit
                    </p>
                    <p className="text-xs font-semibold text-slate-700">
                        {percentUsed.toFixed(0)}%
                    </p>
                </div>
            </div>

            {/* Progress Bar */}
            <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden mb-6 relative z-10">
                <div 
                    className={cn("h-full rounded-full transition-all duration-1000 ease-out shadow-sm", statusColor)}
                    style={{ width: `${percentUsed}%` }}
                />
            </div>

            {/* Sub-Metrics */}
            <div className="grid grid-cols-2 gap-4 mt-auto relative z-10">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <p className="text-xs text-slate-500 mb-1 flex items-center gap-1">
                        <Calendar className="h-3 w-3" /> Remaining
                    </p>
                    <p className="font-semibold text-slate-900">{budget.daysRemaining} Days</p>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <p className="text-xs text-slate-500 mb-1 flex items-center gap-1">
                        <TrendingUp className="h-3 w-3" /> Daily Avg
                    </p>
                    <p className="font-semibold text-slate-900">{formatGBP(budget.dailyAverage)}</p>
                </div>
            </div>
        </div>
    );
}