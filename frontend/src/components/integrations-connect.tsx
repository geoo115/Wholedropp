"use client";

import React, { useState, useEffect } from "react";
import { useAuthReady } from "@/context/auth-context";

interface IntegrationStatus {
    xero: { connected: boolean; provider: string };
    quickbooks: { connected: boolean; provider: string };
}

interface IntegrationsConnectProps {
    className?: string;
}

export default function IntegrationsConnect({ className = "" }: IntegrationsConnectProps) {
    const [status, setStatus] = useState<IntegrationStatus | null>(null);
    const [loading, setLoading] = useState(true);
    const [connecting, setConnecting] = useState<string | null>(null);
    const { isAuthReady, isAuthenticated } = useAuthReady();

    useEffect(() => {
        if (isAuthReady && isAuthenticated) {
            fetchStatus();
        } else if (isAuthReady && !isAuthenticated) {
            setLoading(false);
        }
    }, [isAuthReady, isAuthenticated]);

    const fetchStatus = async () => {
        try {
            const response = await fetch("/api/v1/integrations/status", { credentials: "include" });

            if (!response.ok) {
                throw new Error("Failed to fetch status");
            }

            const data = await response.json();
            setStatus(data);
        } catch (err) {
            console.error("Failed to fetch integration status:", err);
        } finally {
            setLoading(false);
        }
    };

    const connectXero = async () => {
        setConnecting("xero");
        try {
            const response = await fetch("/api/v1/integrations/xero/auth-url", { credentials: "include" });

            if (!response.ok) {
                throw new Error("Failed to get auth URL");
            }

            const data = await response.json();
            // Redirect to Xero OAuth
            window.location.href = data.auth_url;
        } catch (err) {
            console.error("Failed to connect Xero:", err);
            setConnecting(null);
        }
    };

    const disconnectXero = async () => {
        if (!confirm("Are you sure you want to disconnect Xero?")) return;

        setConnecting("xero");
        try {
            const response = await fetch("/api/v1/integrations/xero", {
                method: "DELETE",
                credentials: "include",
            });

            if (!response.ok) {
                throw new Error("Failed to disconnect");
            }

            await fetchStatus();
        } catch (err) {
            console.error("Failed to disconnect Xero:", err);
        } finally {
            setConnecting(null);
        }
    };

    if (loading) {
        return (
            <div className={`bg-white rounded-xl p-6 shadow-sm ${className}`}>
                <div className="animate-pulse">
                    <div className="h-6 bg-gray-200 rounded w-1/3 mb-4" />
                    <div className="space-y-3">
                        <div className="h-16 bg-gray-100 rounded" />
                        <div className="h-16 bg-gray-100 rounded" />
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className={`bg-white rounded-xl p-6 shadow-sm ${className}`}>
            <div className="flex items-center gap-3 mb-4">
                <svg className="w-6 h-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                </svg>
                <div>
                    <h3 className="font-semibold text-gray-900">Accounting Integrations</h3>
                    <p className="text-sm text-gray-500">Sync invoices automatically</p>
                </div>
            </div>

            <div className="space-y-4">
                {/* Xero */}
                <div className="flex items-center justify-between p-4 border rounded-lg hover:border-emerald-300 transition">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-[#13B5EA] rounded-lg flex items-center justify-center">
                            <span className="text-white font-bold text-lg">X</span>
                        </div>
                        <div>
                            <p className="font-medium text-gray-900">Xero</p>
                            <p className="text-sm text-gray-500">
                                {status?.xero.connected ? "Connected" : "Not connected"}
                            </p>
                        </div>
                    </div>

                    {status?.xero.connected ? (
                        <button
                            onClick={disconnectXero}
                            disabled={connecting === "xero"}
                            className="text-red-600 hover:text-red-700 text-sm font-medium disabled:opacity-50"
                        >
                            {connecting === "xero" ? "..." : "Disconnect"}
                        </button>
                    ) : (
                        <button
                            onClick={connectXero}
                            disabled={connecting === "xero"}
                            className="bg-[#13B5EA] hover:bg-[#0DA5D8] text-white px-4 py-2 rounded-lg text-sm font-medium transition disabled:opacity-50"
                        >
                            {connecting === "xero" ? "Connecting..." : "Connect"}
                        </button>
                    )}
                </div>

                {/* QuickBooks */}
                <div className="flex items-center justify-between p-4 border rounded-lg hover:border-emerald-300 transition opacity-60">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-[#2CA01C] rounded-lg flex items-center justify-center">
                            <span className="text-white font-bold text-lg">QB</span>
                        </div>
                        <div>
                            <p className="font-medium text-gray-900">QuickBooks</p>
                            <p className="text-sm text-gray-500">Coming soon</p>
                        </div>
                    </div>

                    <button
                        disabled
                        className="bg-gray-200 text-gray-500 px-4 py-2 rounded-lg text-sm font-medium cursor-not-allowed"
                    >
                        Coming Soon
                    </button>
                </div>
            </div>

            <p className="text-xs text-gray-400 mt-4">
                Connect your accounting software to automatically sync invoices when orders are completed.
            </p>
        </div>
    );
}
