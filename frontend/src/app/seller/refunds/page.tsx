"use client";

import { useEffect, useState } from "react";
import { api, Refund } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { CheckCircle, XCircle, Clock, AlertCircle } from "lucide-react";

export default function SellerRefundsPage() {
    const [refunds, setRefunds] = useState<Refund[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<"all" | "pending" | "approved" | "rejected">("pending");

    useEffect(() => {
        loadRefunds();
    }, [filter]);

    const loadRefunds = async () => {
        setLoading(true);
        try {
            const response = await api.seller.getRefunds({
                status: filter === "all" ? undefined : filter,
            });
            if (response.success && response.data) {
                setRefunds(response.data);
            }
        } catch (err) {
            console.error("Failed to load refunds", err);
        } finally {
            setLoading(false);
        }
    };

    const handleApprove = async (refundId: number) => {
        try {
            const response = await api.seller.approveRefund(refundId);
            if (response.success) {
                loadRefunds(); // Refresh list
            }
        } catch (err) {
            console.error("Failed to approve refund", err);
        }
    };

    const handleReject = async (refundId: number) => {
        const reason = prompt("Enter reason for rejection:");
        if (!reason) return;

        try {
            const response = await api.seller.rejectRefund(refundId, reason);
            if (response.success) {
                loadRefunds(); // Refresh list
            }
        } catch (err) {
            console.error("Failed to reject refund", err);
        }
    };

    const getStatusBadge = (status: Refund["status"]) => {
        switch (status) {
            case "approved":
                return (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-green-100 text-green-700 text-xs font-bold">
                        <CheckCircle className="h-3 w-3" />
                        Approved
                    </span>
                );
            case "rejected":
                return (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-red-100 text-red-700 text-xs font-bold">
                        <XCircle className="h-3 w-3" />
                        Rejected
                    </span>
                );
            default:
                return (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-100 text-amber-700 text-xs font-bold">
                        <Clock className="h-3 w-3" />
                        Pending Review
                    </span>
                );
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Refund Requests</h1>
                <p className="text-slate-600 mt-1">Review and process customer refund requests</p>
            </div>

            {/* Filter Tabs */}
            <div className="flex gap-2 overflow-x-auto">
                {[
                    { key: "pending", label: "Pending" },
                    { key: "approved", label: "Approved" },
                    { key: "rejected", label: "Rejected" },
                    { key: "all", label: "All" },
                ].map((tab) => (
                    <button
                        key={tab.key}
                        onClick={() => setFilter(tab.key as any)}
                        className={`px-4 py-2 rounded-lg font-semibold text-sm whitespace-nowrap transition-all ${filter === tab.key
                                ? "bg-primary-600 text-white"
                                : "bg-white text-slate-600 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 dark:bg-slate-800"
                            }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Refunds List */}
            {loading ? (
                <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                        <div key={i} className="card p-6 animate-pulse">
                            <div className="h-6 bg-slate-200 rounded w-1/4 mb-3"></div>
                            <div className="h-4 bg-slate-200 rounded w-1/2"></div>
                        </div>
                    ))}
                </div>
            ) : refunds.length === 0 ? (
                <div className="card p-12 text-center">
                    <CheckCircle className="h-16 w-16 text-slate-300 mx-auto mb-4" />
                    <h3 className="font-bold text-slate-900 text-xl mb-2">No Refund Requests</h3>
                    <p className="text-slate-600 dark:text-slate-400">
                        {filter === "pending"
                            ? "You're all caught up! No pending refund requests."
                            : `No ${filter} refund requests at the moment.`}
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {refunds.map((refund) => (
                        <div
                            key={refund.id}
                            className="card p-6 hover:shadow-lg transition-all"
                        >
                            <div className="flex items-start justify-between mb-4">
                                <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-2">
                                        <h3 className="font-bold text-slate-900 dark:text-white">Refund #{refund.id}</h3>
                                        {getStatusBadge(refund.status)}
                                    </div>
                                    <p className="text-slate-600 text-sm mb-3">
                                        Order #{refund.order_id} • Requested{" "}
                                        {new Date(refund.created_at).toLocaleDateString()}
                                    </p>

                                    <div className="space-y-2 text-sm mb-4">
                                        <div className="flex gap-4">
                                            <span className="text-slate-500 w-24">Reason:</span>
                                            <span className="font-medium text-slate-900 dark:text-white">{refund.reason}</span>
                                        </div>
                                        {refund.description && (
                                            <div className="flex gap-4">
                                                <span className="text-slate-500 w-24">Details:</span>
                                                <span className="text-slate-700 flex-1">{refund.description}</span>
                                            </div>
                                        )}
                                        <div className="flex gap-4">
                                            <span className="text-slate-500 w-24">Amount:</span>
                                            <span className="font-bold text-slate-900 dark:text-white">
                                                £{refund.amount.toFixed(2)}
                                            </span>
                                        </div>
                                    </div>

                                    {refund.status === "pending" && (
                                        <div className="flex gap-3 pt-4 border-t border-slate-100 dark:border-slate-800 dark:border-slate-800">
                                            <Button
                                                size="sm"
                                                onClick={() => handleApprove(refund.id)}
                                                className="bg-green-600 hover:bg-green-700"
                                            >
                                                <CheckCircle className="h-4 w-4 mr-2" />
                                                Approve Refund
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => handleReject(refund.id)}
                                                className="text-red-600 border-red-200 hover:bg-red-50"
                                            >
                                                <XCircle className="h-4 w-4 mr-2" />
                                                Reject
                                            </Button>
                                        </div>
                                    )}

                                    {refund.vendor_response && (
                                        <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                                            <p className="text-xs font-semibold text-blue-700 mb-1">Response:</p>
                                            <p className="text-sm text-blue-800">{refund.vendor_response}</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
