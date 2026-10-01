"use client";

import { useEffect, useState } from "react";
import { Bell, Trash2, TrendingDown, AlertCircle, Package } from "lucide-react";
import { api } from "@/lib/api";
import { formatGBP } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import Link from "next/link";
import { useAuth } from "@/context/auth-context";

interface PriceAlert {
    id: string;
    productId: number;
    productName: string;
    productImage?: string;
    currentPrice: number;
    targetPrice: number;
    createdAt: string;
    triggered: boolean;
}

export default function AlertsPage() {
    const { user, isAuthReady } = useAuth();
    const [alerts, setAlerts] = useState<PriceAlert[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (isAuthReady && user) {
            loadAlerts();
        } else if (isAuthReady && !user) {
            // Not logged in, handled by layout or api redirect
            setLoading(false);
        }
    }, [isAuthReady, user]);

    const loadAlerts = async () => {
        try {
            setLoading(true);
            const response = await api.priceAlerts.list();
            if (response.success && response.data) {
                setAlerts(response.data as PriceAlert[]);
            }
        } catch (error) {
            console.error("Failed to load alerts:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleRemoveAlert = async (alert: PriceAlert) => {
        try {
            // Use toggle to remove the alert
            const response = await api.priceAlerts.toggle(alert.productId);
            if (response.success) {
                setAlerts((prev) => prev.filter((a) => a.id !== alert.id));
                toast.success("Alert removed");
            } else {
                toast.error("Failed to remove alert");
            }
        } catch (error) {
            toast.error("Failed to remove alert");
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[40vh]">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
                        <Bell className="h-7 w-7 text-primary-600" />
                        Price Alerts
                    </h1>
                    <p className="text-slate-600 mt-1">
                        Get notified when prices drop to your target
                    </p>
                </div>
                <Link href="/products">
                    <Button>
                        <Package className="h-4 w-4 mr-2" />
                        Browse Products
                    </Button>
                </Link>
            </div>

            {/* Stats */}
            {alerts.length > 0 && (
                <div className="grid md:grid-cols-3 gap-4">
                    <div className="card p-4 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center">
                            <Bell className="h-6 w-6 text-primary-600" />
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-slate-900 dark:text-white">{alerts.length}</p>
                            <p className="text-sm text-slate-600">Active Alerts</p>
                        </div>
                    </div>
                    <div className="card p-4 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
                            <TrendingDown className="h-6 w-6 text-emerald-600" />
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-slate-900 dark:text-white">
                                {alerts.filter((a) => a.triggered).length}
                            </p>
                            <p className="text-sm text-slate-600">Price Drops</p>
                        </div>
                    </div>
                    <div className="card p-4 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center">
                            <AlertCircle className="h-6 w-6 text-amber-600" />
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-slate-900 dark:text-white">
                                {formatGBP(
                                    alerts.reduce(
                                        (sum, a) => sum + Math.max(0, a.currentPrice - a.targetPrice),
                                        0
                                    )
                                )}
                            </p>
                            <p className="text-sm text-slate-600">Potential Savings</p>
                        </div>
                    </div>
                </div>
            )}

            {/* Alerts List */}
            {alerts.length === 0 ? (
                <div className="card p-12 text-center">
                    <Bell className="h-16 w-16 mx-auto text-slate-300 mb-4" />
                    <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
                        No Price Alerts Yet
                    </h2>
                    <p className="text-slate-600 mb-6 max-w-md mx-auto">
                        Set up price alerts on products you're interested in. We'll notify you
                        when the price drops to your target.
                    </p>
                    <Link href="/products">
                        <Button>
                            <Package className="h-4 w-4 mr-2" />
                            Browse Products
                        </Button>
                    </Link>
                </div>
            ) : (
                <div className="card overflow-hidden">
                    <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800">
                        <h2 className="font-semibold text-slate-900 dark:text-white">Your Price Alerts</h2>
                    </div>
                    <div className="divide-y divide-slate-100">
                        {alerts.map((alert) => (
                            <div
                                key={alert.id}
                                className="p-4 flex items-center gap-4 hover:bg-slate-50 transition-colors"
                            >
                                {/* Product Image */}
                                <div className="w-16 h-16 rounded-lg bg-slate-100 overflow-hidden flex-shrink-0">
                                    {alert.productImage ? (
                                        <img
                                            src={alert.productImage}
                                            alt={alert.productName}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center">
                                            <Package className="h-8 w-8 text-slate-300 dark:text-slate-600" />
                                        </div>
                                    )}
                                </div>

                                {/* Product Info */}
                                <div className="flex-1 min-w-0">
                                    <Link
                                        href={`/products/${alert.productId}`}
                                        className="font-semibold text-slate-900 hover:text-primary-600 transition-colors line-clamp-1"
                                    >
                                        {alert.productName}
                                    </Link>
                                    <div className="flex items-center gap-4 mt-1 text-sm">
                                        <span className="text-slate-500">
                                            Current: <strong className="text-slate-900">{formatGBP(alert.currentPrice)}</strong>
                                        </span>
                                        <span className="text-slate-500">
                                            Target: <strong className="text-emerald-600">{formatGBP(alert.targetPrice)}</strong>
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-400 mt-1">
                                        Added {new Date(alert.createdAt).toLocaleDateString("en-GB")}
                                    </p>
                                </div>

                                {/* Status & Actions */}
                                <div className="flex items-center gap-3">
                                    {alert.currentPrice <= alert.targetPrice ? (
                                        <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold">
                                            Price Dropped!
                                        </span>
                                    ) : (
                                        <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-medium">
                                            Watching
                                        </span>
                                    )}
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => handleRemoveAlert(alert)}
                                        className="text-slate-400 hover:text-red-600"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Tips */}
            <div className="card p-6 bg-blue-50 border-blue-200">
                <h3 className="font-bold text-blue-900 mb-2">💡 Pro Tips</h3>
                <ul className="text-sm text-blue-800 space-y-1">
                    <li>• Set alerts on products you order regularly to save money</li>
                    <li>• We'll email you when prices drop to your target</li>
                    <li>• You can set alerts from any product page</li>
                </ul>
            </div>
        </div>
    );
}
