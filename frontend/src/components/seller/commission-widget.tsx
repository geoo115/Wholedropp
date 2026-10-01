"use client";

import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Receipt,
    TrendingUp,
    Clock,
    CheckCircle2,
    AlertCircle,
    ChevronRight,
    Percent
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface CommissionSummary {
    vendor_id: number;
    vendor_name: string;
    commission_rate: number;
    pending_orders: number;
    pending_commission: number;
    paid_orders: number;
    total_paid: number;
    unpaid_invoices: number;
}

interface CommissionWidgetProps {
    className?: string;
    compact?: boolean;
}

export function CommissionWidget({ className, compact = false }: CommissionWidgetProps) {
    const [summary, setSummary] = useState<CommissionSummary | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const loadSummary = async () => {
            try {
                const response = await api.seller.commissions.getSummary();
                if (response.success && response.data) {
                    setSummary(response.data);
                } else {
                    setError(response.error || "Failed to load commission data");
                }
            } catch (err) {
                setError("Failed to load commission data");
            } finally {
                setLoading(false);
            }
        };

        loadSummary();
    }, []);

    if (loading) {
        return (
            <Card className={cn("animate-pulse", className)}>
                <CardHeader className="pb-3">
                    <div className="h-5 bg-slate-200 rounded w-1/3"></div>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                        <div className="h-8 bg-slate-200 rounded w-1/2"></div>
                        <div className="h-4 bg-slate-200 rounded w-2/3"></div>
                    </div>
                </CardContent>
            </Card>
        );
    }

    if (error || !summary) {
        return (
            <Card className={cn("border-red-100", className)}>
                <CardContent className="pt-6">
                    <div className="flex items-center gap-2 text-red-600">
                        <AlertCircle className="h-5 w-5" />
                        <span className="text-sm">{error || "Unable to load commissions"}</span>
                    </div>
                </CardContent>
            </Card>
        );
    }

    if (compact) {
        return (
            <Card className={cn("hover:shadow-md transition-shadow", className)}>
                <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center">
                                <Receipt className="h-5 w-5 text-amber-600" />
                            </div>
                            <div>
                                <p className="text-sm text-slate-500">Pending Commission</p>
                                <p className="text-xl font-bold text-slate-900">
                                    £{summary.pending_commission.toFixed(2)}
                                </p>
                            </div>
                        </div>
                        <Link href="/dashboard/seller/commissions">
                            <Button variant="ghost" size="sm">
                                View <ChevronRight className="h-4 w-4 ml-1" />
                            </Button>
                        </Link>
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className={cn("overflow-hidden", className)}>
            <CardHeader className="bg-gradient-to-r from-slate-900 to-slate-800 text-white pb-4">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-lg font-semibold flex items-center gap-2">
                        <Receipt className="h-5 w-5" />
                        Commission Overview
                    </CardTitle>
                    <Badge
                        variant="secondary"
                        className="bg-white/20 text-white hover:bg-white/30"
                    >
                        <Percent className="h-3 w-3 mr-1" />
                        {summary.commission_rate}% rate
                    </Badge>
                </div>
            </CardHeader>
            <CardContent className="pt-6">
                {/* Main Stats */}
                <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="bg-amber-50 rounded-xl p-4 border border-amber-100">
                        <div className="flex items-center gap-2 text-amber-600 mb-2">
                            <Clock className="h-4 w-4" />
                            <span className="text-sm font-medium">Pending</span>
                        </div>
                        <p className="text-2xl font-bold text-slate-900">
                            £{summary.pending_commission.toFixed(2)}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                            From {summary.pending_orders} orders
                        </p>
                    </div>

                    <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-100">
                        <div className="flex items-center gap-2 text-emerald-600 mb-2">
                            <CheckCircle2 className="h-4 w-4" />
                            <span className="text-sm font-medium">Paid</span>
                        </div>
                        <p className="text-2xl font-bold text-slate-900">
                            £{summary.total_paid.toFixed(2)}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                            From {summary.paid_orders} orders
                        </p>
                    </div>
                </div>

                {/* Unpaid Invoices Alert */}
                {summary.unpaid_invoices > 0 && (
                    <div className="bg-red-50 border border-red-100 rounded-lg p-3 mb-4 flex items-center gap-3">
                        <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
                        <div className="flex-1">
                            <p className="text-sm font-medium text-red-800">
                                {summary.unpaid_invoices} unpaid invoice{summary.unpaid_invoices > 1 ? 's' : ''}
                            </p>
                            <p className="text-xs text-red-600">
                                Please review and pay to avoid service interruption
                            </p>
                        </div>
                        <Link href="/dashboard/seller/commissions/invoices">
                            <Button size="sm" variant="outline" className="border-red-200 text-red-600 hover:bg-red-50">
                                View
                            </Button>
                        </Link>
                    </div>
                )}

                {/* Footer */}
                <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                    <p className="text-xs text-slate-500">
                        Commissions calculated automatically on delivered orders
                    </p>
                    <Link href="/dashboard/seller/commissions">
                        <Button variant="outline" size="sm">
                            View Details <ChevronRight className="h-4 w-4 ml-1" />
                        </Button>
                    </Link>
                </div>
            </CardContent>
        </Card>
    );
}
