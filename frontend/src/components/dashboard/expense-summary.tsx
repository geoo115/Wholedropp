"use client";

import { useEffect, useState } from "react";
import { Receipt, Plus, ArrowRight, TrendingDown, Coffee, Truck, Users, ShoppingCart, MoreHorizontal, FileText } from "lucide-react";
import { formatGBP } from "@/lib/utils";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useAuthReady } from "@/context/auth-context";

interface Expense {
    id: number;
    category: string;
    amount: number;
    description: string;
    date: string;
}

interface CategorySummary {
    name: string;
    amount: number;
    percent: number;
    icon: React.ElementType;
    colorClass: string;
    bgClass: string;
}

const CATEGORY_CONFIG: Record<string, { icon: React.ElementType; color: string; bg: string }> = {
    "supplies": { icon: ShoppingCart, color: "text-blue-600", bg: "bg-blue-100" },
    "transport": { icon: Truck, color: "text-amber-600", bg: "bg-amber-100" },
    "utilities": { icon: Coffee, color: "text-rose-600", bg: "bg-rose-100" },
    "payroll": { icon: Users, color: "text-purple-600", bg: "bg-purple-100" },
    "rent": { icon: FileText, color: "text-indigo-600", bg: "bg-indigo-100" },
    "other": { icon: MoreHorizontal, color: "text-slate-600", bg: "bg-slate-100" },
};

export function ExpenseSummary() {
    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [loading, setLoading] = useState(true);
    const { isAuthReady, isAuthenticated } = useAuthReady();

    useEffect(() => {
        if (isAuthReady && isAuthenticated) {
            loadExpenses();
        } else if (isAuthReady && !isAuthenticated) {
            setLoading(false);
        }
    }, [isAuthReady, isAuthenticated]);

    const loadExpenses = async () => {
        try {
            const response = await fetch("/api/v1/accounting/expenses?limit=50", { credentials: "include" });

            if (response.ok) {
                const data = await response.json();
                setExpenses(data.data || []);
            }
        } catch (err) {
            console.error("Failed to load expenses:", err);
        } finally {
            setLoading(false);
        }
    };

    // Calculate totals
    const safeExpenses = Array.isArray(expenses) ? expenses : [];
    const totalExpenses = safeExpenses.reduce((sum, e) => sum + e.amount, 0);

    const categoryTotals = safeExpenses.reduce((acc, exp) => {
        const cat = exp.category.toLowerCase();
        acc[cat] = (acc[cat] || 0) + exp.amount;
        return acc;
    }, {} as Record<string, number>);

    const topCategories: CategorySummary[] = Object.entries(categoryTotals)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 4)
        .map(([name, amount]) => {
            const config = CATEGORY_CONFIG[name] || CATEGORY_CONFIG["other"];
            return {
                name,
                amount,
                percent: totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0,
                icon: config.icon,
                colorClass: config.color,
                bgClass: config.bg,
            };
        });

    if (loading) {
        return (
            <div className="card p-6 animate-pulse">
                <div className="flex justify-between items-center mb-6">
                    <div className="h-6 bg-slate-200 rounded w-1/3" />
                    <div className="h-8 w-24 bg-slate-200 rounded-lg" />
                </div>
                <div className="space-y-4">
                    {[1, 2, 3].map(i => (
                        <div key={i} className="h-12 bg-slate-50 rounded-xl" />
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="glass-card p-6 flex flex-col h-full border-t-[3px] border-t-rose-500">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h3 className="font-bold text-slate-900 flex items-center gap-2">
                        <Receipt className="h-5 w-5 text-rose-500" />
                        Expenses
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">This month</p>
                </div>
                <Link
                    href="/dashboard/accounting/expenses/new"
                    className="p-2 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 transition-colors"
                >
                    <Plus className="h-4 w-4" />
                </Link>
            </div>

            {/* Total */}
            <div className="mb-8 relative">
                <span className="text-3xl font-bold text-slate-900 tracking-tight">
                    {formatGBP(totalExpenses)}
                </span>
                <span className="text-sm text-slate-500 ml-2">total spent</span>
                <div className="absolute -bottom-4 left-0 w-12 h-1 bg-rose-500 rounded-full"></div>
            </div>

            {/* Categories */}
            <div className="flex-1 space-y-5">
                {topCategories.length > 0 ? (
                    topCategories.map((cat) => (
                        <div key={cat.name} className="group">
                            <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2">
                                    <div className={cn("w-7 h-7 rounded-lg flex items-center justify-center transition-transform group-hover:scale-110", cat.bgClass)}>
                                        <cat.icon className={cn("h-4 w-4", cat.colorClass)} />
                                    </div>
                                    <span className="text-sm font-medium text-slate-700 capitalize">{cat.name}</span>
                                </div>
                                <span className="text-sm font-bold text-slate-900">{formatGBP(cat.amount)}</span>
                            </div>
                            {/* Progress Bar */}
                            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                                <div
                                    className={cn("h-full rounded-full transition-all duration-1000 ease-out", cat.colorClass.replace('text-', 'bg-'))}
                                    style={{ width: `${cat.percent}%` }}
                                />
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="text-center py-8 px-4 bg-slate-50/50 rounded-xl border border-slate-100 border-dashed">
                        <div className="w-12 h-12 bg-white rounded-full shadow-sm flex items-center justify-center mx-auto mb-3">
                            <TrendingDown className="h-6 w-6 text-slate-400" />
                        </div>
                        <p className="text-sm text-slate-600 font-medium">No expenses yet</p>
                        <p className="text-xs text-slate-400 mt-1">Track your spending here</p>
                    </div>
                )}
            </div>

            {/* Footer */}
            <div className="mt-8 pt-4 border-t border-slate-100">
                <Link
                    href="/dashboard/accounting/expenses"
                    className="flex items-center justify-center w-full py-2.5 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-lg transition-all group border border-dashed border-transparent hover:border-slate-200"
                >
                    View detailed report
                    <ArrowRight className="h-4 w-4 ml-1 transition-transform group-hover:translate-x-1" />
                </Link>
            </div>
        </div>
    );
}