/**
 * Credit Widget Component
 * 
 * Displays credit summary with real-time limit and usage
 * Includes apply for credit functionality
 */

"use client";

import { useState, useEffect } from "react";
import { CreditCard, TrendingUp, Calendar, AlertCircle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

interface CreditWidgetProps {
    className?: string;
}

export function CreditWidget({ className = "" }: CreditWidgetProps) {
    const [creditData, setCreditData] = useState({
        totalLimit: 5000,
        availableCredit: 3250,
        outstandingBalance: 1750,
        paymentTerms: "Net-30",
        nextPaymentDue: "2024-02-15",
        nextPaymentAmount: 875,
        utilizationPercent: 35,
    });

    const [isEligible, setIsEligible] = useState(false);
    const [checkingEligibility, setCheckingEligibility] = useState(false);

    const checkEligibility = async () => {
        setCheckingEligibility(true);
        // Mock API call - replace with actual endpoint
        await new Promise((resolve) => setTimeout(resolve, 1000));
        setIsEligible(true);
        setCheckingEligibility(false);
    };

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat("en-GB", {
            style: "currency",
            currency: "GBP",
        }).format(amount);
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    };

    const getUtilizationColor = (percent: number) => {
        if (percent < 50) return "text-emerald-600";
        if (percent < 80) return "text-amber-600";
        return "text-red-600";
    };

    const getUtilizationBgColor = (percent: number) => {
        if (percent < 50) return "bg-emerald-500";
        if (percent < 80) return "bg-amber-500";
        return "bg-red-500";
    };

    return (
        <div className={`bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden ${className}`}>
            {/* Header with Gradient */}
            <div className="bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 p-6 text-white">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center">
                            <CreditCard className="h-6 w-6" />
                        </div>
                        <div>
                            <h3 className="font-bold text-lg">Credit Account</h3>
                            <p className="text-sm text-white/80">{creditData.paymentTerms} Terms</p>
                        </div>
                    </div>
                    <Link href="/dashboard/credit">
                        <button className="p-2 hover:bg-white/20 rounded-lg transition-colors">
                            <ArrowRight className="h-5 w-5" />
                        </button>
                    </Link>
                </div>

                {/* Available Credit */}
                <div className="mb-2">
                    <p className="text-sm text-white/80 mb-1">Available Credit</p>
                    <p className="text-4xl font-bold">{formatCurrency(creditData.availableCredit)}</p>
                </div>

                {/* Limit */}
                <div className="flex items-center justify-between text-sm">
                    <span className="text-white/80">of {formatCurrency(creditData.totalLimit)} limit</span>
                    <span className={`font-semibold ${getUtilizationColor(creditData.utilizationPercent)}`}>
                        {creditData.utilizationPercent}% used
                    </span>
                </div>

                {/* Progress Bar */}
                <div className="mt-3 h-2 bg-white/20 rounded-full overflow-hidden">
                    <div
                        className={`h-full ${getUtilizationBgColor(creditData.utilizationPercent)} transition-all duration-500`}
                        style={{ width: `${creditData.utilizationPercent}%` }}
                    />
                </div>
            </div>

            {/* Body */}
            <div className="p-6">
                {/* Stats Grid */}
                <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                        <div className="flex items-center gap-2 mb-2">
                            <TrendingUp className="h-4 w-4 text-slate-600" />
                            <p className="text-xs font-medium text-slate-600">Outstanding</p>
                        </div>
                        <p className="text-2xl font-bold text-slate-900">{formatCurrency(creditData.outstandingBalance)}</p>
                    </div>

                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                        <div className="flex items-center gap-2 mb-2">
                            <Calendar className="h-4 w-4 text-slate-600" />
                            <p className="text-xs font-medium text-slate-600">Next Payment</p>
                        </div>
                        <p className="text-2xl font-bold text-slate-900">{formatCurrency(creditData.nextPaymentAmount)}</p>
                        <p className="text-xs text-slate-500 mt-1">Due {formatDate(creditData.nextPaymentDue)}</p>
                    </div>
                </div>

                {/* Actions */}
                {creditData.totalLimit === 0 ? (
                    <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl mb-4">
                        <div className="flex items-start gap-3">
                            <AlertCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                            <div className="flex-1">
                                <p className="text-sm font-semibold text-blue-900 mb-1">No Credit Account</p>
                                <p className="text-xs text-blue-800 mb-3">
                                    Apply for NET-30 terms and unlock up to £10,000 credit limit
                                </p>
                                <Button
                                    size="sm"
                                    onClick={checkEligibility}
                                    loading={checkingEligibility}
                                    className="w-full"
                                >
                                    Check Eligibility
                                </Button>
                            </div>
                        </div>
                    </div>
                ) : (
                    <Link href="/dashboard/credit">
                        <Button variant="outline" className="w-full">
                            View Full Credit Details
                            <ArrowRight className="ml-2 h-4 w-4" />
                        </Button>
                    </Link>
                )}

                {/* Info */}
                <p className="text-xs text-slate-500 text-center mt-4">
                    Credit provided by Hokodo • Payment protection included
                </p>
            </div>
        </div>
    );
}
