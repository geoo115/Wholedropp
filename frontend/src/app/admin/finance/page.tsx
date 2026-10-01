"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign, TrendingUp, CreditCard, Building2, Download } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AdminFinancePage() {
    const [stats, setStats] = useState<{
        gmv: number;
        commission_earned: number;
        pending_payouts: number;
        commission_by_vendor: { vendor_id: number; vendor_name: string; commission: number }[];
    } | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadStats = async () => {
            try {
                const response = await api.admin.getRevenueStats();
                if (response.success && response.data) {
                    setStats(response.data);
                }
            } catch (err) {
                console.error("Failed to load revenue stats", err);
            } finally {
                setLoading(false);
            }
        };

        loadStats();
    }, []);

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(val);
    };

    if (loading) {
        return (
            <div className="container-width py-8 animate-pulse">
                <div className="h-8 bg-slate-200 w-1/4 mb-6 rounded"></div>
                <div className="grid gap-6 md:grid-cols-3 mb-8">
                    {[1, 2, 3].map(i => <div key={i} className="h-32 bg-slate-200 rounded-xl"></div>)}
                </div>
            </div>
        );
    }

    return (
        <div className="container-width py-8 space-y-8 animate-enter">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold font-display text-slate-900 dark:text-white">Platform Revenue</h1>
                    <p className="text-slate-500 mt-1">Financial overview and commission tracking</p>
                </div>
                <Button variant="outline" className="gap-2">
                    <Download className="h-4 w-4" />
                    Export Report
                </Button>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
                <Card className="border-slate-200 shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-bold text-slate-500 uppercase tracking-wider">Total GMV</CardTitle>
                        <DollarSign className="h-4 w-4 text-emerald-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-slate-900 dark:text-white">{formatCurrency(stats?.gmv || 0)}</div>
                        <p className="text-xs text-slate-500 mt-1">Gross Merchandise Value (Lifetime)</p>
                    </CardContent>
                </Card>
                <Card className="border-slate-200 shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-bold text-slate-500 uppercase tracking-wider">Commission Earned</CardTitle>
                        <TrendingUp className="h-4 w-4 text-indigo-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-slate-900 dark:text-white">{formatCurrency(stats?.commission_earned || 0)}</div>
                        <p className="text-xs text-slate-500 mt-1">Total Platform Fees</p>
                    </CardContent>
                </Card>
                <Card className="border-slate-200 shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-bold text-slate-500 uppercase tracking-wider">Pending Payouts</CardTitle>
                        <CreditCard className="h-4 w-4 text-amber-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-slate-900 dark:text-white">{formatCurrency(stats?.pending_payouts || 0)}</div>
                        <p className="text-xs text-slate-500 mt-1">Vendor Balance Due</p>
                    </CardContent>
                </Card>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden">
                <div className="p-6 border-b border-slate-100 dark:border-slate-800">
                    <h3 className="font-bold text-slate-900 flex items-center gap-2">
                        <Building2 className="h-5 w-5 text-slate-400" />
                        Commission by Vendor (Top 10)
                    </h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-medium border-b border-slate-100 dark:border-slate-800">
                            <tr>
                                <th className="px-6 py-3">Vendor</th>
                                <th className="px-6 py-3 text-right">Commission Earned</th>
                                <th className="px-6 py-3 text-right">Contribution</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {stats?.commission_by_vendor?.length === 0 ? (
                                <tr>
                                    <td colSpan={3} className="p-8 text-center text-slate-500 dark:text-slate-400">
                                        No commission data available yet.
                                    </td>
                                </tr>
                            ) : (
                                stats?.commission_by_vendor?.map((vc) => (
                                    <tr key={vc.vendor_id} className="hover:bg-slate-50 dark:bg-slate-800/50">
                                        <td className="px-6 py-4 font-medium text-slate-900 dark:text-white">
                                            {vc.vendor_name}
                                        </td>
                                        <td className="px-6 py-4 text-right font-bold text-indigo-600">
                                            {formatCurrency(vc.commission)}
                                        </td>
                                        <td className="px-6 py-4 text-right text-slate-500 dark:text-slate-400">
                                            {stats.commission_earned > 0 
                                                ? ((vc.commission / stats.commission_earned) * 100).toFixed(1) + "%" 
                                                : "0%"}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}