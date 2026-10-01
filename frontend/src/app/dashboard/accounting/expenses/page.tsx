"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { formatGBP } from "@/lib/utils";
import { toast } from "sonner";
import { Calendar, Trash2, Plus, Filter } from "lucide-react";

interface Expense {
    id: number;
    category: string;
    amount: number;
    description: string;
    date: string;
    payment_method: string;
    receipt_url?: string;
    created_at: string;
}

export default function ExpensesPage() {
    const router = useRouter();
    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState({
        category: "",
        limit: 50,
    });

    useEffect(() => {
        loadExpenses();
    }, [filter]);

    const loadExpenses = async () => {
        setLoading(true);
        try {
            const response = await api.accounting.getExpenses({
                category: filter.category || undefined,
                page_size: filter.limit,
            });

            if (response.success && response.data) {
                setExpenses(response.data);
            } else {
                setExpenses([]);
            }
        } catch (err) {
            console.error("Failed to load expenses", err);
            setExpenses([]);
        } finally {
            setLoading(false);
        }
    };

    const deleteExpense = async (id: number) => {
        if (!confirm("Are you sure you want to delete this expense?")) return;

        try {
            const response = await api.accounting.deleteExpense(id);
            if (response.success) {
                toast.success("Expense deleted");
                loadExpenses();
            } else {
                toast.error(response.error || "Failed to delete expense");
            }
        } catch (err) {
            toast.error("Failed to delete expense");
        }
    };

    const formatDate = (dateString: string) => {
        try {
            return new Date(dateString).toLocaleDateString('en-GB', {
                day: '2-digit',
                month: 'short',
                year: 'numeric'
            });
        } catch {
            return dateString;
        }
    };

    return (
        <div>
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Expenses</h1>
                    <p className="text-slate-600 mt-1">Track and manage your business expenses</p>
                </div>
                <button
                    onClick={() => router.push('/dashboard/accounting/expenses/new')}
                    className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors flex items-center gap-2 font-semibold"
                >
                    <Plus className="h-4 w-4" />
                    Add Expense
                </button>
            </div>

            {/* Filters */}
            <div className="card p-4 mb-6">
                <div className="flex items-center gap-4">
                    <Filter className="h-5 w-5 text-slate-400" />
                    <select
                        value={filter.category}
                        onChange={(e) => setFilter({ ...filter, category: e.target.value })}
                        className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    >
                        <option value="">All Categories</option>
                        <option value="Cost of Goods Sold">Cost of Goods Sold</option>
                        <option value="Rent and Rates">Rent and Rates</option>
                        <option value="Utilities">Utilities</option>
                        <option value="Staff Costs">Staff Costs</option>
                        <option value="Marketing and Advertising">Marketing</option>
                    </select>
                    <span className="text-sm text-slate-500">
                        {expenses.length} expense{expenses.length !== 1 ? 's' : ''}
                    </span>
                </div>
            </div>

            {/* Expenses List */}
            {loading ? (
                <div className="card p-12 text-center">
                    <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary-600 border-r-transparent"></div>
                    <p className="text-slate-600 mt-4">Loading expenses...</p>
                </div>
            ) : expenses.length === 0 ? (
                <div className="card p-12 text-center">
                    <Calendar className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-slate-900 mb-2">No expenses yet</h3>
                    <p className="text-slate-600 mb-6">
                        {filter.category
                            ? `No expenses found in "${filter.category}" category`
                            : "Start tracking your business expenses to see them here"
                        }
                    </p>
                    <button
                        onClick={() => router.push('/dashboard/accounting/expenses/new')}
                        className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-semibold"
                    >
                        Add Your First Expense
                    </button>
                </div>
            ) : (
                <div className="card overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-slate-50 border-b border-slate-200">
                                <tr className="text-left text-sm font-semibold text-slate-700">
                                    <th className="p-4">Date</th>
                                    <th className="p-4">Category</th>
                                    <th className="p-4">Description</th>
                                    <th className="p-4 text-right">Amount</th>
                                    <th className="p-4">Payment</th>
                                    <th className="p-4"></th>
                                </tr>
                            </thead>
                            <tbody>
                                {expenses.map(expense => (
                                    <tr key={expense.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                                        <td className="p-4 text-sm text-slate-600">
                                            {formatDate(expense.date)}
                                        </td>
                                        <td className="p-4">
                                            <span className="px-2 py-1 bg-primary-50 text-primary-700 rounded text-xs font-medium">
                                                {expense.category}
                                            </span>
                                        </td>
                                        <td className="p-4 text-sm text-slate-900">
                                            {expense.description}
                                            {expense.receipt_url && (
                                                <a
                                                    href={expense.receipt_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="block text-xs text-primary-600 hover:underline mt-1"
                                                >
                                                    📎 View receipt
                                                </a>
                                            )}
                                        </td>
                                        <td className="p-4 text-right font-semibold text-slate-900">
                                            {formatGBP(expense.amount)}
                                        </td>
                                        <td className="p-4 text-sm text-slate-600 capitalize">
                                            {expense.payment_method.replace('_', ' ')}
                                        </td>
                                        <td className="p-4">
                                            <button
                                                onClick={() => deleteExpense(expense.id)}
                                                className="p-2 hover:bg-red-50 rounded transition-colors group"
                                                title="Delete expense"
                                            >
                                                <Trash2 className="h-4 w-4 text-slate-400 group-hover:text-red-600 transition-colors" />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Summary Footer */}
                    <div className="bg-slate-50 border-t border-slate-200 p-4">
                        <div className="flex justify-between items-center">
                            <span className="text-sm text-slate-600">
                                Total ({expenses.length} expense{expenses.length !== 1 ? 's' : ''})
                            </span>
                            <span className="text-lg font-bold text-slate-900">
                                {formatGBP(expenses.reduce((sum, e) => sum + e.amount, 0))}
                            </span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
