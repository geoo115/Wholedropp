"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { api, Invoice } from "@/lib/api";
import { FileText, Calendar, AlertCircle, CheckCircle, CreditCard } from "lucide-react";
import Link from "next/link";

export default function InvoicesPage() {
    const [invoices, setInvoices] = useState<Invoice[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<"all" | "pending" | "paid" | "overdue">("all");

    useEffect(() => {
        loadInvoices();
    }, [filter]);

    const loadInvoices = async () => {
        setLoading(true);
        try {
            const response = await api.getInvoices({
                status: filter === "all" ? undefined : filter,
            });
            if (response.success && response.data) {
                setInvoices(response.data);
            }
        } catch (err) {
            console.error("Failed to load invoices", err);
        } finally {
            setLoading(false);
        }
    };

    const getStatusBadge = (status: Invoice["status"]) => {
        switch (status) {
            case "paid":
                return (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-400 text-xs font-bold">
                        <CheckCircle className="h-3 w-3" />
                        Paid
                    </span>
                );
            case "overdue":
                return (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-red-100 dark:bg-red-900/20 text-red-700 dark:text-red-400 text-xs font-bold">
                        <AlertCircle className="h-3 w-3" />
                        Overdue
                    </span>
                );
            default:
                return (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 text-xs font-bold">
                        <Calendar className="h-3 w-3" />
                        Pending
                    </span>
                );
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Invoices</h1>
                <p className="text-slate-600 dark:text-slate-400">Manage your credit line invoices and payments</p>
            </div>

            {/* Filter Tabs */}
            <div className="flex gap-2 overflow-x-auto">
                {[
                    { key: "all", label: "All Invoices" },
                    { key: "pending", label: "Pending" },
                    { key: "overdue", label: "Overdue" },
                    { key: "paid", label: "Paid" },
                ].map((tab) => (
                    <button
                        key={tab.key}
                        onClick={() => setFilter(tab.key as any)}
                        className={`px-6 py-3 rounded-xl font-semibold transition-all whitespace-nowrap ${filter === tab.key
                            ? "bg-primary-600 text-white shadow-lg"
                            : "bg-white text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                            }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Invoices List */}
            {loading ? (
                <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                        <div key={i} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 animate-pulse">
                            <div className="h-6 bg-slate-200 rounded w-1/4 mb-3"></div>
                            <div className="h-4 bg-slate-200 rounded w-1/2"></div>
                        </div>
                    ))}
                </div>
            ) : invoices.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center">
                    <FileText className="h-16 w-16 text-slate-300 mx-auto mb-4" />
                    <h3 className="font-bold text-slate-900 dark:text-white text-xl mb-2">No Invoices Found</h3>
                    <p className="text-slate-600 dark:text-slate-400 mb-6">
                        {filter === "all"
                            ? "You don't have any invoices yet. Start shopping to use your credit line."
                            : `No ${filter} invoices at the moment.`}
                    </p>
                    <Link href="/products">
                        <Button>Browse Products</Button>
                    </Link>
                </div>
            ) : (
                <div className="space-y-4">
                    {invoices.map((invoice) => (
                        <div
                            key={invoice.id}
                            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 hover:shadow-lg transition-all"
                        >
                            <div className="flex items-start justify-between mb-4">
                                <div>
                                    <div className="flex items-center gap-3 mb-2">
                                        <h3 className="font-bold text-slate-900 dark:text-white text-lg">{invoice.invoice_number}</h3>
                                        {getStatusBadge(invoice.status)}
                                    </div>
                                    <p className="text-slate-600 dark:text-slate-400 text-sm">
                                        Order #{invoice.order_id} • Created{" "}
                                        {new Date(invoice.created_at).toLocaleDateString()}
                                    </p>
                                </div>
                                <div className="text-right">
                                    <p className="text-3xl font-bold text-slate-900 dark:text-white">
                                        £{invoice.amount.toLocaleString()}
                                    </p>
                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                        Due {new Date(invoice.due_date).toLocaleDateString()}
                                    </p>
                                </div>
                            </div>

                            {invoice.status !== "paid" && (
                                <div className="flex gap-3 pt-4 border-t border-slate-100 dark:border-slate-800 dark:border-slate-800">
                                    <p className="flex-1 text-sm text-slate-600 dark:text-slate-400">
                                        <CreditCard className="inline h-4 w-4 mr-2" />
                                        Pay by bank transfer quoting <span className="font-semibold">{invoice.invoice_number}</span>.
                                        Your credit is restored once we confirm receipt.
                                    </p>
                                    <Link href={`/dashboard/invoices/${invoice.id}`}>
                                        <Button size="sm" variant="outline">
                                            View Details
                                        </Button>
                                    </Link>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
