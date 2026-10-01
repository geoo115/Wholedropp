/**
 * Integration Status Component
 * 
 * Displays status of accounting integrations (Xero, QuickBooks)
 * Shows sync status and last sync time
 */

"use client";

import { useState } from "react";
import { CheckCircle, XCircle, RefreshCw, Settings, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import Image from "next/image";

interface Integration {
    id: string;
    name: string;
    logo: string;
    connected: boolean;
    lastSync?: string;
    status: "active" | "error" | "pending";
    autoSync: boolean;
}

interface IntegrationStatusProps {
    className?: string;
}

export function IntegrationStatus({ className = "" }: IntegrationStatusProps) {
    const [integrations, setIntegrations] = useState<Integration[]>([
        {
            id: "xero",
            name: "Xero",
            logo: "/integrations/xero.svg",
            connected: true,
            lastSync: new Date(Date.now() - 2 * 3600000).toISOString(),
            status: "active",
            autoSync: true,
        },
        {
            id: "quickbooks",
            name: "QuickBooks",
            logo: "/integrations/quickbooks.svg",
            connected: false,
            status: "pending",
            autoSync: false,
        },
    ]);

    const [syncing, setSyncing] = useState<string | null>(null);

    const handleSync = async (id: string) => {
        setSyncing(id);
        // Mock sync - replace with actual API call
        await new Promise((resolve) => setTimeout(resolve, 2000));
        setIntegrations((prev) =>
            prev.map((int) =>
                int.id === id
                    ? { ...int, lastSync: new Date().toISOString(), status: "active" as const }
                    : int
            )
        );
        setSyncing(null);
    };

    const formatLastSync = (dateString: string) => {
        const date = new Date(dateString);
        const now = new Date();
        const diff = now.getTime() - date.getTime();
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(minutes / 60);

        if (minutes < 1) return "Just now";
        if (minutes < 60) return `${minutes}m ago`;
        if (hours < 24) return `${hours}h ago`;
        return date.toLocaleDateString();
    };

    return (
        <div className={`bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden ${className}`}>
            {/* Header */}
            <div className="p-6 border-b border-slate-200 bg-slate-50">
                <div className="flex items-center justify-between">
                    <div>
                        <h3 className="text-lg font-bold text-slate-900">Accounting Integrations</h3>
                        <p className="text-sm text-slate-600 mt-1">Automatic sync with your accounting software</p>
                    </div>
                    <button className="p-2 hover:bg-slate-200 rounded-lg transition-colors">
                        <Settings className="h-5 w-5 text-slate-600" />
                    </button>
                </div>
            </div>

            {/* Integrations List */}
            <div className="divide-y divide-slate-200">
                {integrations.map((integration) => (
                    <div key={integration.id} className="p-6 hover:bg-slate-50 transition-colors">
                        <div className="flex items-center gap-4">
                            {/* Logo */}
                            <div className="w-14 h-14 bg-white rounded-xl border border-slate-200 flex items-center justify-center flex-shrink-0 p-2">
                                <div className="w-full h-full bg-slate-100 rounded-lg flex items-center justify-center">
                                    <span className="text-xs font-bold text-slate-400">
                                        {integration.name.substring(0, 2).toUpperCase()}
                                    </span>
                                </div>
                            </div>

                            {/* Info */}
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                    <h4 className="font-semibold text-slate-900">{integration.name}</h4>
                                    {integration.connected && (
                                        <span className="flex items-center gap-1 text-xs font-medium text-emerald-600">
                                            <CheckCircle className="h-3.5 w-3.5" />
                                            Connected
                                        </span>
                                    )}
                                </div>

                                {integration.connected ? (
                                    <div className="flex items-center gap-4 text-sm">
                                        <span className="text-slate-600">
                                            Last sync: {integration.lastSync ? formatLastSync(integration.lastSync) : "Never"}
                                        </span>
                                        {integration.autoSync && (
                                            <span className="flex items-center gap-1 text-blue-600">
                                                <RefreshCw className="h-3.5 w-3.5" />
                                                Auto-sync enabled
                                            </span>
                                        )}
                                    </div>
                                ) : (
                                    <p className="text-sm text-slate-500">Not connected</p>
                                )}

                                {/* Status */}
                                {integration.status === "error" && (
                                    <div className="flex items-center gap-2 mt-2 text-xs text-red-600">
                                        <AlertCircle className="h-3.5 w-3.5" />
                                        Sync failed - please reconnect
                                    </div>
                                )}
                            </div>

                            {/* Actions */}
                            <div className="flex items-center gap-2">
                                {integration.connected ? (
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => handleSync(integration.id)}
                                        disabled={syncing === integration.id}
                                        leftIcon={
                                            <RefreshCw
                                                className={`h-4 w-4 ${syncing === integration.id ? "animate-spin" : ""}`}
                                            />
                                        }
                                    >
                                        {syncing === integration.id ? "Syncing..." : "Sync Now"}
                                    </Button>
                                ) : (
                                    <Button size="sm">Connect</Button>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Footer */}
            <div className="p-4 bg-blue-50 border-t border-blue-200">
                <div className="flex items-start gap-3">
                    <AlertCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                    <div>
                        <p className="text-sm font-semibold text-blue-900 mb-1">Save £30/month</p>
                        <p className="text-xs text-blue-800">
                            Connect your accounting software to eliminate manual data entry and save on accountant fees
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
