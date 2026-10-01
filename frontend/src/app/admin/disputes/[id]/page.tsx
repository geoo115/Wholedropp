"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { api, Refund } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { ArrowLeft, CheckCircle, XCircle, Clock, MessageSquare, AlertTriangle, FileText, User, Store, Package } from "lucide-react";
import { toast } from "sonner";

export default function DisputeDetailPage() {
    const params = useParams();
    const router = useRouter();
    const id = parseInt(params.id as string);

    const [dispute, setDispute] = useState<Refund | null>(null);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [notes, setNotes] = useState("");

    useEffect(() => {
        if (id) loadDispute();
    }, [id]);

    const loadDispute = async () => {
        setLoading(true);
        try {
            const response = await api.admin.getDispute(id);
            if (response.success && response.data) {
                setDispute(response.data);
            } else {
                toast.error("Failed to load dispute details");
            }
        } catch (err) {
            console.error("Failed to load dispute", err);
            toast.error("Failed to load dispute details");
        } finally {
            setLoading(false);
        }
    };

    const handleResolve = async (status: "approved" | "rejected") => {
        if (!confirm(`Are you sure you want to ${status} this dispute? This action cannot be undone.`)) return;

        setActionLoading(true);
        try {
            const response = await api.admin.resolveDispute(id, status, notes);
            if (response.success) {
                toast.success(`Dispute ${status} successfully`);
                loadDispute();
            } else {
                toast.error(response.error || "Failed to resolve dispute");
            }
        } catch (err) {
            console.error("Failed to resolve", err);
            toast.error("Failed to resolve dispute");
        } finally {
            setActionLoading(false);
        }
    };

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(val);
    };

    const formatDate = (dateStr: string) => {
        if (!dateStr) return 'N/A';
        return new Date(dateStr).toLocaleDateString('en-GB', {
            day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
        });
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    if (!dispute) {
        return (
            <div className="text-center py-20">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Dispute not found</h2>
                <Link href="/admin/disputes" className="text-indigo-600 hover:underline mt-2 inline-block">
                    Back to disputes
                </Link>
            </div>
        );
    }

    return (
        <div className="space-y-8 animate-enter pb-12 max-w-5xl mx-auto">
            {/* Header */}
            <div>
                <Link
                    href="/admin/disputes"
                    className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-800 mb-4 font-medium text-sm transition-colors"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Back to Disputes
                </Link>
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-3 mb-2">
                            <h1 className="text-3xl font-bold font-display text-slate-900 dark:text-white">
                                Dispute #{dispute.refund_number}
                            </h1>
                            {dispute.status === "pending" ? (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-700 text-sm font-bold border border-amber-200 animate-pulse">
                                    <Clock className="h-3.5 w-3.5" />
                                    Pending Action
                                </span>
                            ) : dispute.status === "approved" ? (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-100 text-green-700 text-sm font-bold border border-green-200">
                                    <CheckCircle className="h-3.5 w-3.5" />
                                    Resolved (Approved)
                                </span>
                            ) : (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-100 text-red-700 text-sm font-bold border border-red-200">
                                    <XCircle className="h-3.5 w-3.5" />
                                    Resolved (Rejected)
                                </span>
                            )}
                        </div>
                        <p className="text-slate-500 flex items-center gap-2">
                            Created on {formatDate(dispute.created_at)}
                        </p>
                    </div>

                    {/* Quick Stats */}
                    <div className="text-right bg-white px-6 py-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Refund Amount</p>
                        <p className="text-2xl font-bold text-slate-900 dark:text-white">{formatCurrency(dispute.amount)}</p>
                    </div>
                </div>
            </div>

            <div className="grid lg:grid-cols-3 gap-8">
                {/* Main Content */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Reason & Description */}
                    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
                        <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                            <AlertTriangle className="h-5 w-5 text-indigo-500" />
                            Dispute Reason
                        </h3>
                        <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-xl border border-slate-100 dark:border-slate-800 mb-4">
                            <span className="text-sm font-bold text-slate-500 uppercase tracking-wider block mb-1">Category</span>
                            <span className="text-lg font-medium text-slate-900 capitalize">{dispute.reason.replace(/_/g, " ")}</span>
                        </div>
                        <div>
                            <span className="text-sm font-bold text-slate-500 uppercase tracking-wider block mb-2">Description</span>
                            <p className="text-slate-700 leading-relaxed bg-slate-50 dark:bg-slate-800 p-4 rounded-xl border border-slate-100 dark:border-slate-800 italic">
                                "{dispute.description || "No description provided."}"
                            </p>
                        </div>
                    </div>

                    {/* Items */}
                    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
                        <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                            <FileText className="h-5 w-5 text-indigo-500" />
                            Items Involved
                        </h3>
                        <div className="space-y-3">
                            {dispute.items?.map((item) => (
                                <div key={item.id} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-800">
                                    <div className="flex items-center gap-3">
                                        <div className="w-12 h-12 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-center overflow-hidden">
                                            {item.product?.image_url ? (
                                                <img src={item.product.image_url} alt={item.product?.name} className="w-full h-full object-cover" />
                                            ) : (
                                                <Package className="h-6 w-6 text-slate-300" />
                                            )}
                                        </div>
                                        <div>
                                            <p className="font-bold text-slate-900 text-sm">{item.product?.name || `Product #${item.product_id}`}</p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">Qty: {item.quantity} × {formatCurrency(item.unit_price)}</p>
                                        </div>
                                    </div>
                                    <span className="font-bold text-slate-900 dark:text-white">{formatCurrency(item.total_price)}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Resolution Action */}
                    {dispute.status === "pending" && (
                        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 ring-2 ring-indigo-50">
                            <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                                <MessageSquare className="h-5 w-5 text-indigo-600" />
                                Resolution
                            </h3>
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-2">Admin Notes (Visible to vendor/buyer)</label>
                                    <textarea
                                        value={notes}
                                        onChange={(e) => setNotes(e.target.value)}
                                        placeholder="Enter reason for decision or instructions..."
                                        className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 min-h-[100px]"
                                    ></textarea>
                                </div>
                                <div className="flex gap-4 pt-2">
                                    <Button
                                        onClick={() => handleResolve("approved")}
                                        disabled={actionLoading}
                                        className="flex-1 bg-green-600 hover:bg-green-700 text-white font-bold h-12 rounded-xl"
                                    >
                                        {actionLoading ? "Processing..." : "Approve Refund"}
                                    </Button>
                                    <Button
                                        onClick={() => handleResolve("rejected")}
                                        disabled={actionLoading}
                                        variant="outline"
                                        className="flex-1 border-slate-200 hover:bg-red-50 hover:text-red-600 hover:border-red-200 font-bold h-12 rounded-xl text-slate-600 dark:text-slate-400"
                                    >
                                        {actionLoading ? "Processing..." : "Reject Refund"}
                                    </Button>
                                </div>
                            </div>
                        </div>
                    )}

                    {dispute.status !== "pending" && dispute.admin_notes && (
                        <div className="bg-slate-50 dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-800">
                             <h3 className="font-bold text-slate-900 mb-2">Resolution Notes</h3>
                             <p className="text-slate-600 italic">"{dispute.admin_notes}"</p>
                             <div className="mt-4 text-xs text-slate-400">
                                Processed on {formatDate(dispute.processed_at as any)}
                             </div>
                        </div>
                    )}
                </div>

                {/* Sidebar Info */}
                <div className="space-y-6">
                    {/* Related Order */}
                    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
                        <h3 className="font-bold text-slate-900 mb-4 text-sm uppercase tracking-wide">Related Order</h3>
                        <div className="space-y-4">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-indigo-50 rounded-lg">
                                    <FileText className="h-5 w-5 text-indigo-600" />
                                </div>
                                <div>
                                    <Link href={`/admin/orders/${dispute.order_id}`} className="font-bold text-indigo-600 hover:underline block">
                                        {dispute.order?.order_number || `#${dispute.order_id}`}
                                    </Link>
                                    <span className="text-xs text-slate-500 dark:text-slate-400">View Order Details</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Parties Involved */}
                    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
                        <h3 className="font-bold text-slate-900 mb-4 text-sm uppercase tracking-wide">Parties Involved</h3>
                        
                        <div className="space-y-6">
                            <div className="flex items-start gap-3">
                                <div className="p-2 bg-slate-100 dark:bg-slate-800 rounded-lg mt-1">
                                    <User className="h-4 w-4 text-slate-600 dark:text-slate-400" />
                                </div>
                                <div>
                                    <span className="text-xs font-bold text-slate-400 uppercase">Buyer</span>
                                    <p className="font-medium text-slate-900 dark:text-white">{dispute.user?.business_name || "Unknown Buyer"}</p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">ID: {dispute.user_id}</p>
                                </div>
                            </div>

                            <div className="relative">
                                <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-slate-100 dark:bg-slate-800 -z-10" />
                            </div>

                            <div className="flex items-start gap-3">
                                <div className="p-2 bg-orange-50 rounded-lg mt-1">
                                    <Store className="h-4 w-4 text-orange-600" />
                                </div>
                                <div>
                                    <span className="text-xs font-bold text-slate-400 uppercase">Vendor</span>
                                    <p className="font-medium text-slate-900 dark:text-white">{dispute.vendor?.name || "Unknown Vendor"}</p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">ID: {dispute.vendor_id}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
