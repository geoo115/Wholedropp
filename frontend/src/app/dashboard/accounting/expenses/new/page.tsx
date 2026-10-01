"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { ArrowLeft, Calendar, DollarSign, Tag, FileText } from "lucide-react";

interface Category {
    id: number;
    name: string;
    description: string;
    default_vat_rate: number;
}

export default function NewExpensePage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [categories, setCategories] = useState<Category[]>([]);

    const [formData, setFormData] = useState({
        category: "",
        amount: "",
        description: "",
        date: new Date().toISOString().split('T')[0],
        payment_method: "cash",
        receipt_url: "",
    });

    useEffect(() => {
        loadCategories();
    }, []);

    const loadCategories = async () => {
        try {
            const response = await api.accounting.getCategories();
            if (response.success && response.data) {
                setCategories(response.data);
            }
        } catch (err) {
            console.error("Failed to load categories", err);
            toast.error("Failed to load expense categories");
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.category || !formData.amount || !formData.description) {
            toast.error("Please fill in all required fields");
            return;
        }

        setLoading(true);

        try {
            const response = await api.accounting.createExpense({
                category: formData.category,
                amount: parseFloat(formData.amount),
                description: formData.description,
                date: formData.date,
                payment_method: formData.payment_method,
                receipt_url: formData.receipt_url || undefined,
            });

            if (response.success) {
                toast.success("Expense added successfully");
                router.push('/dashboard/accounting/expenses');
            } else {
                toast.error(response.error || "Failed to create expense");
            }
        } catch (err: any) {
            console.error("Failed to create expense", err);
            toast.error("Failed to create expense");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-2xl mx-auto">
            {/* Header */}
            <div className="mb-6">
                <button
                    onClick={() => router.back()}
                    className="flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-4 transition-colors"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Back
                </button>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Add Expense</h1>
                <p className="text-slate-600 mt-1">Record a business expense</p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="card p-6 space-y-5">
                {/* Category */}
                <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                        <Tag className="h-4 w-4 inline mr-1" />
                        Category <span className="text-red-500">*</span>
                    </label>
                    <select
                        required
                        value={formData.category}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all"
                    >
                        <option value="">Select expense category...</option>
                        {categories.map(cat => (
                            <option key={cat.id} value={cat.name}>
                                {cat.name}
                            </option>
                        ))}
                    </select>
                    {formData.category && (
                        <p className="text-xs text-slate-500 mt-1">
                            {categories.find(c => c.name === formData.category)?.description}
                        </p>
                    )}
                </div>

                {/* Amount */}
                <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                        <DollarSign className="h-4 w-4 inline mr-1" />
                        Amount (£) <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">£</span>
                        <input
                            type="number"
                            step="0.01"
                            min="0.01"
                            required
                            value={formData.amount}
                            onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                            className="w-full pl-8 pr-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all"
                            placeholder="0.00"
                        />
                    </div>
                </div>

                {/* Date */}
                <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                        <Calendar className="h-4 w-4 inline mr-1" />
                        Date <span className="text-red-500">*</span>
                    </label>
                    <input
                        type="date"
                        required
                        value={formData.date}
                        max={new Date().toISOString().split('T')[0]}
                        onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                        className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all"
                    />
                </div>

                {/* Description */}
                <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                        <FileText className="h-4 w-4 inline mr-1" />
                        Description <span className="text-red-500">*</span>
                    </label>
                    <textarea
                        required
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all resize-none"
                        rows={3}
                        placeholder="What was this expense for?"
                    />
                </div>

                {/* Payment Method */}
                <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                        Payment Method
                    </label>
                    <select
                        value={formData.payment_method}
                        onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
                        className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all"
                    >
                        <option value="cash">Cash</option>
                        <option value="card">Debit/Credit Card</option>
                        <option value="bank_transfer">Bank Transfer</option>
                        <option value="credit_line">Credit Line</option>
                    </select>
                </div>

                {/* Receipt URL (optional) */}
                <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                        Receipt URL (optional)
                    </label>
                    <input
                        type="url"
                        value={formData.receipt_url}
                        onChange={(e) => setFormData({ ...formData, receipt_url: e.target.value })}
                        className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all"
                        placeholder="https://..."
                    />
                    <p className="text-xs text-slate-500 mt-1">
                        📎 File upload coming soon - for now, paste a link to your receipt
                    </p>
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-4 border-t">
                    <button
                        type="button"
                        onClick={() => router.back()}
                        className="flex-1 px-6 py-2.5 border-2 border-slate-300 rounded-lg font-semibold hover:bg-slate-50 transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={loading}
                        className="flex-1 px-6 py-2.5 bg-primary-600 text-white rounded-lg font-semibold hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                        {loading ? "Saving..." : "Add Expense"}
                    </button>
                </div>
            </form>
        </div>
    );
}