"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { ArrowLeft, TrendingUp, Star, Clock, AlertTriangle, CheckCircle, AlertCircle } from "lucide-react";

interface VendorPerf {
    id: number;
    name: string;
    total_sales: number;
    total_orders: number;
    rating: number;
    health_status: 'excellent' | 'needs_improvement' | 'at_risk';
    avg_delivery_hours: number;
}

export default function VendorPerformancePage() {
    const [vendors, setVendors] = useState<VendorPerf[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const response = await api.admin.getVendorPerformance();
            if (response.success && response.data) {
                setVendors(response.data);
            }
        } catch (err) {
            console.error("Failed to load performance data", err);
        } finally {
            setLoading(false);
        }
    };

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(val);
    };

    const getHealthBadge = (status: VendorPerf['health_status']) => {
        switch (status) {
            case "excellent":
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-green-100 text-green-700 text-xs font-bold">
                        <CheckCircle className="h-3 w-3" />
                        Excellent
                    </span>
                );
            case "at_risk":
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 text-xs font-bold">
                        <AlertCircle className="h-3 w-3" />
                        At Risk
                    </span>
                );
            default:
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-700 text-xs font-bold">
                        <AlertTriangle className="h-3 w-3" />
                        Needs Improvement
                    </span>
                );
        }
    };

    return (
        <div className="space-y-8 animate-enter pb-12">
            <div>
                <Link
                    href="/admin/vendors"
                    className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-800 mb-4 font-medium text-sm transition-colors"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Back to Vendors
                </Link>
                <h1 className="text-3xl font-bold font-display text-slate-900 dark:text-white">Vendor Performance Leaderboard</h1>
                <p className="text-slate-500 mt-1">Track top performers and identify at-risk vendors.</p>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-medium border-b border-slate-100 dark:border-slate-800">
                            <tr>
                                <th className="px-6 py-4">Rank</th>
                                <th className="px-6 py-4">Vendor</th>
                                <th className="px-6 py-4">Health Status</th>
                                <th className="px-6 py-4 text-right">Total Sales</th>
                                <th className="px-6 py-4 text-center">Orders</th>
                                <th className="px-6 py-4 text-center">Rating</th>
                                <th className="px-6 py-4 text-right">Avg. Delivery</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {loading ? (
                                <tr>
                                    <td colSpan={7} className="p-12 text-center text-slate-500 dark:text-slate-400">
                                        Loading performance metrics...
                                    </td>
                                </tr>
                            ) : vendors.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="p-12 text-center text-slate-500 dark:text-slate-400">
                                        No performance data available.
                                    </td>
                                </tr>
                            ) : (
                                vendors.map((vendor, index) => (
                                    <tr key={vendor.id} className="hover:bg-slate-50 dark:bg-slate-800/50 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                                                index === 0 ? "bg-yellow-100 text-yellow-700" :
                                                index === 1 ? "bg-slate-200 text-slate-700 dark:text-slate-300" :
                                                index === 2 ? "bg-orange-100 text-orange-700" :
                                                "bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                                            }`}>
                                                {index + 1}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 font-medium text-slate-900 dark:text-white">
                                            <Link href={`/admin/vendors/${vendor.id}`} className="hover:text-indigo-600 hover:underline">
                                                {vendor.name}
                                            </Link>
                                        </td>
                                        <td className="px-6 py-4">
                                            {getHealthBadge(vendor.health_status)}
                                        </td>
                                        <td className="px-6 py-4 text-right font-bold text-slate-900 dark:text-white">
                                            {formatCurrency(vendor.total_sales)}
                                        </td>
                                        <td className="px-6 py-4 text-center text-slate-600 dark:text-slate-400">
                                            {vendor.total_orders}
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <div className="inline-flex items-center gap-1 text-amber-500 font-bold bg-amber-50 px-2 py-1 rounded-md">
                                                <Star className="h-3.5 w-3.5 fill-current" />
                                                {vendor.rating.toFixed(1)}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-400">
                                                <Clock className="h-3.5 w-3.5 text-slate-400" />
                                                {vendor.avg_delivery_hours > 0 
                                                    ? `${vendor.avg_delivery_hours.toFixed(1)}h` 
                                                    : "N/A"}
                                            </div>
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
