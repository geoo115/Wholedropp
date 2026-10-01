"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Package, TrendingDown, Edit } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { apiUrl } from "@/lib/api-url";

interface InventoryAlert {
    id: number;
    product_id: number;
    product_name: string;
    current_stock: number;
    stock_threshold: number;
    alert_level: string;
}

export default function InventoryAlertsPage() {
    const [alerts, setAlerts] = useState<InventoryAlert[]>([]);
    const [loading, setLoading] = useState(true);
    const [editingThreshold, setEditingThreshold] = useState<number | null>(null);
    const [newThreshold, setNewThreshold] = useState("");

    useEffect(() => {
        loadAlerts();
    }, []);

    const loadAlerts = async () => {
        try {
            const response = await fetch(apiUrl("/api/v1/seller/inventory/alerts"), {
                credentials: "include",
            });
            if (response.ok) {
                const json = await response.json();
                setAlerts(json.data || json);
            }
        } catch (error) {
            console.error("Failed to load alerts:", error);
        } finally {
            setLoading(false);
        }
    };

    const updateThreshold = async (productId: number) => {
        try {
            const response = await fetch(apiUrl(`/api/v1/seller/products/${productId}/stock-threshold`), {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ threshold: parseInt(newThreshold) }),
            });

            if (response.ok) {
                toast.success("Threshold updated");
                setEditingThreshold(null);
                loadAlerts();
            }
        } catch (error) {
            toast.error("Failed to update threshold");
        }
    };

    if (loading) {
        return <div className="flex items-center justify-center min-h-[400px]">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
        </div>;
    }

    const criticalAlerts = alerts.filter(a => a.alert_level === "critical");
    const lowAlerts = alerts.filter(a => a.alert_level === "low");

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">Inventory Alerts</h1>
                <p className="text-slate-500 mt-1">Monitor and manage low stock products</p>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 p-6">
                    <div className="flex items-center gap-3 mb-2">
                        <Package className="h-5 w-5 text-slate-600 dark:text-slate-400" />
                        <span className="text-sm text-slate-600 dark:text-slate-400">Total Alerts</span>
                    </div>
                    <p className="text-2xl font-bold text-slate-900 dark:text-white">{alerts.length}</p>
                </div>
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-red-200 p-6">
                    <div className="flex items-center gap-3 mb-2">
                        <AlertTriangle className="h-5 w-5 text-red-600" />
                        <span className="text-sm text-slate-600 dark:text-slate-400">Critical</span>
                    </div>
                    <p className="text-2xl font-bold text-red-600">{criticalAlerts.length}</p>
                </div>
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-orange-200 p-6">
                    <div className="flex items-center gap-3 mb-2">
                        <TrendingDown className="h-5 w-5 text-orange-600" />
                        <span className="text-sm text-slate-600 dark:text-slate-400">Low Stock</span>
                    </div>
                    <p className="text-2xl font-bold text-orange-600">{lowAlerts.length}</p>
                </div>
            </div>

            {/* Alerts List */}
            <div className="space-y-3">
                {alerts.length > 0 ? (
                    alerts.map((alert) => (
                        <div
                            key={alert.product_id}
                            className={`bg-white dark:bg-slate-900 rounded-xl shadow-sm border p-4 ${alert.alert_level === "critical" ? "border-red-300 bg-red-50/30" : "border-orange-200 bg-orange-50/20"
                                }`}
                        >
                            <div className="flex items-start justify-between">
                                <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-2">
                                        {alert.alert_level === "critical" ? (
                                            <AlertTriangle className="h-5 w-5 text-red-600" />
                                        ) : (
                                            <TrendingDown className="h-5 w-5 text-orange-600" />
                                        )}
                                        <h3 className="font-semibold text-slate-900 dark:text-white">{alert.product_name}</h3>
                                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${alert.alert_level === "critical" ? "bg-red-100 text-red-800" : "bg-orange-100 text-orange-800"
                                            }`}>
                                            {alert.alert_level}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-6 text-sm text-slate-600 dark:text-slate-400">
                                        <span>Current Stock: <strong className="text-slate-900 dark:text-white">{alert.current_stock}</strong></span>
                                        <span>Threshold: <strong className="text-slate-900 dark:text-white">{alert.stock_threshold}</strong></span>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    {editingThreshold === alert.product_id ? (
                                        <>
                                            <input
                                                type="number"
                                                value={newThreshold}
                                                onChange={(e) => setNewThreshold(e.target.value)}
                                                placeholder="New threshold"
                                                className="w-24 px-2 py-1 border border-slate-300 rounded text-sm"
                                            />
                                            <Button size="sm" onClick={() => updateThreshold(alert.product_id)}>Save</Button>
                                            <Button size="sm" variant="outline" onClick={() => setEditingThreshold(null)}>Cancel</Button>
                                        </>
                                    ) : (
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => {
                                                setEditingThreshold(alert.product_id);
                                                setNewThreshold(alert.stock_threshold.toString());
                                            }}
                                        >
                                            <Edit className="h-4 w-4 mr-1" />
                                            Update Threshold
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 p-12 text-center">
                        <Package className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                        <h3 className="text-lg font-semibold text-slate-900 mb-2">All stocked up!</h3>
                        <p className="text-slate-500 dark:text-slate-400">No low stock alerts at the moment</p>
                    </div>
                )}
            </div>
        </div>
    );
}
