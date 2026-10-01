"use client";

import { useEffect, useState } from "react";
import { api, CreditSummary as CreditSummaryType } from "@/lib/api";
import { CreditCard, TrendingUp, Calendar, AlertCircle, CheckCircle } from "lucide-react";
import Link from "next/link";

import { useAuthReady } from "@/context/auth-context";

export function CreditSummary() {
    const [credit, setCredit] = useState<CreditSummaryType | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const { isAuthReady, isAuthenticated } = useAuthReady();

    useEffect(() => {
        if (isAuthReady && isAuthenticated) {
            loadCreditSummary();
        } else if (isAuthReady && !isAuthenticated) {
            setLoading(false);
        }
    }, [isAuthReady, isAuthenticated]);

    const loadCreditSummary = async () => {
        try {
            const response = await api.getCreditSummary();
            if (response.success && response.data) {
                setCredit(response.data);
            } else {
                setError(response.error || "Failed to load credit information");
            }
        } catch (err) {
            setError("An error occurred while loading credit data");
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 animate-pulse">
                <div className="h-6 bg-slate-200 rounded w-1/3 mb-4"></div>
                <div className="h-12 bg-slate-200 rounded w-1/2 mb-2"></div>
                <div className="h-4 bg-slate-200 rounded w-2/3"></div>
            </div>
        );
    }

    if (error || !credit) {
        return (
            <div className="bg-white rounded-2xl border border-orange-200 p-8">
                <div className="flex items-start gap-3">
                    <AlertCircle className="h-5 w-5 text-orange-500 mt-0.5" />
                    <div>
                        <h3 className="font-bold text-slate-900 mb-1">Credit Line Not Available</h3>
                        <p className="text-slate-600 text-sm mb-4">
                            Apply for a credit line to unlock Net-60 payment terms and grow your business.
                        </p>
                        <Link
                            href="/dashboard/credit/apply"
                            className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg font-semibold hover:bg-primary-700 transition-colors text-sm"
                        >
                            Apply for Credit
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    const utilizationPercent = ((credit.total_limit - credit.available_credit) / credit.total_limit) * 100;
    const isHighUtilization = utilizationPercent > 80;

    return (
        <div className="bg-gradient-to-br from-primary-600 to-indigo-700 rounded-2xl p-8 text-white shadow-xl relative overflow-hidden">
            {/* Background decorations */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/5 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2"></div>

            <div className="relative z-10">
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-white/10 backdrop-blur-sm flex items-center justify-center">
                            <CreditCard className="h-6 w-6" />
                        </div>
                        <div>
                            <p className="text-primary-100 text-sm font-medium">Credit Line</p>
                            <p className="text-white font-bold text-lg">{credit.payment_terms}</p>
                        </div>
                    </div>
                    <Link
                        href="/dashboard/invoices"
                        className="text-sm font-semibold text-white/90 hover:text-white underline"
                    >
                        View Invoices
                    </Link>
                </div>

                {/* Available Credit */}
                <div className="mb-6">
                    <p className="text-primary-100 text-sm mb-2">Available Credit</p>
                    <p className="text-5xl font-bold mb-1">£{credit.available_credit?.toLocaleString() || "0"}</p>
                    <p className="text-primary-200 text-sm">of £{credit.total_limit?.toLocaleString() || "0"} total limit</p>
                </div>

                {/* Progress Bar */}
                <div className="mb-6">
                    <div className="h-2 bg-white/20 rounded-full overflow-hidden">
                        <div
                            className={`h-full transition-all duration-500 ${isHighUtilization ? "bg-amber-400" : "bg-white"
                                }`}
                            style={{ width: `${utilizationPercent}%` }}
                        ></div>
                    </div>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-2 gap-4">
                    <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
                        <div className="flex items-center gap-2 mb-2">
                            <TrendingUp className="h-4 w-4 text-primary-200" />
                            <p className="text-primary-100 text-xs font-medium">Outstanding</p>
                        </div>
                        <p className="text-white text-xl font-bold">£{credit.outstanding_balance?.toLocaleString() || "0"}</p>
                    </div>

                    {credit.next_payment_due && (
                        <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
                            <div className="flex items-center gap-2 mb-2">
                                <Calendar className="h-4 w-4 text-primary-200" />
                                <p className="text-primary-100 text-xs font-medium">Next Payment</p>
                            </div>
                            <p className="text-white text-xl font-bold">
                                £{credit.next_payment_amount?.toLocaleString() || "0"}
                            </p>
                            <p className="text-primary-200 text-xs mt-1">
                                Due {new Date(credit.next_payment_due).toLocaleDateString()}
                            </p>
                        </div>
                    )}
                </div>

                {/* Warning for high utilization */}
                {isHighUtilization && (
                    <div className="mt-6 flex items-start gap-2 bg-amber-500/20 border border-amber-400/30 rounded-lg p-3">
                        <AlertCircle className="h-4 w-4 text-amber-300 mt-0.5 flex-shrink-0" />
                        <p className="text-amber-100 text-xs">
                            You're using over 80% of your credit limit. Consider making a payment to free up credit.
                        </p>
                    </div>
                )}

                {/* Good standing indicator */}
                {!isHighUtilization && credit.outstanding_balance === 0 && (
                    <div className="mt-6 flex items-center gap-2 bg-green-500/20 border border-green-400/30 rounded-lg p-3">
                        <CheckCircle className="h-4 w-4 text-green-300" />
                        <p className="text-green-100 text-xs font-medium">
                            Account in good standing • No outstanding balance
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
