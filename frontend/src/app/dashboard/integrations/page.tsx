"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { CheckCircle, XCircle, RefreshCw, ExternalLink, AlertCircle } from "lucide-react";

interface IntegrationStatus {
    xero_connected: boolean;
    xero_tenant_name?: string;
    quickbooks_connected: boolean;
    last_sync?: string;
}

export default function IntegrationsPage() {
    const [status, setStatus] = useState<IntegrationStatus | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadStatus();
    }, []);

    const loadStatus = async () => {
        try {
            const response = await api.getIntegrationStatus();
            if (response.success && response.data) {
                setStatus(response.data);
            }
        } catch (err) {
            console.error("Failed to load integration status", err);
        } finally {
            setLoading(false);
        }
    };

    const handleConnectXero = async () => {
        try {
            const response = await api.getXeroAuthURL();
            if (response.success && response.data?.auth_url) {
                window.location.href = response.data.auth_url;
            }
        } catch (err) {
            alert("Failed to initiate Xero connection");
        }
    };

    const handleDisconnectXero = async () => {
        const confirmed = confirm("Are you sure you want to disconnect Xero? This will stop automatic invoice sync.");
        if (!confirmed) return;

        try {
            const response = await api.disconnectXero();
            if (response.success) {
                loadStatus();
            }
        } catch (err) {
            alert("Failed to disconnect Xero");
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Accounting Integrations</h1>
                <p className="text-slate-600 dark:text-slate-400 mt-1">
                    Connect your accounting software to automatically sync invoices and payments
                </p>
            </div>

            {/* Xero Integration */}
            <div className="card p-6">
                <div className="flex items-start gap-4">
                    <div className="w-16 h-16 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center flex-shrink-0">
                        <img src="/integrations/xero-logo.svg" alt="Xero" className="w-12 h-12" />
                    </div>
                    <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                            <h3 className="font-bold text-slate-900 dark:text-white text-lg">Xero</h3>
                            {status?.xero_connected ? (
                                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-green-100 text-green-700 text-xs font-bold">
                                    <CheckCircle className="h-3 w-3" />
                                    Connected
                                </span>
                            ) : (
                                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-xs font-bold">
                                    <XCircle className="h-3 w-3" />
                                    Not Connected
                                </span>
                            )}
                        </div>

                        <p className="text-slate-600 dark:text-slate-400 text-sm mb-4">
                            Automatically sync invoices, payments, and credit notes with your Xero account.
                            Simplifies reconciliation and keeps your books up-to-date.
                        </p>

                        {status?.xero_connected && status.xero_tenant_name && (
                            <div className="p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-900 rounded-lg mb-4">
                                <p className="text-sm text-blue-800 dark:text-blue-200">
                                    <strong>Connected to:</strong> {status.xero_tenant_name}
                                </p>
                                {status.last_sync && (
                                    <p className="text-xs text-blue-600 mt-1">
                                        Last synced: {new Date(status.last_sync).toLocaleString('en-GB')}
                                    </p>
                                )}
                            </div>
                        )}

                        <div className="flex gap-3">
                            {status?.xero_connected ? (
                                <>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={handleDisconnectXero}
                                        className="text-red-600 border-red-200 hover:bg-red-50"
                                    >
                                        Disconnect Xero
                                    </Button>
                                    <Button size="sm" variant="outline">
                                        <RefreshCw className="h-4 w-4 mr-2" />
                                        Sync Now
                                    </Button>
                                </>
                            ) : (
                                <Button onClick={handleConnectXero} shine>
                                    <ExternalLink className="h-4 w-4 mr-2" />
                                    Connect Xero
                                </Button>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* QuickBooks Integration */}
            <div className="card p-6 opacity-60">
                <div className="flex items-start gap-4">
                    <div className="w-16 h-16 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center flex-shrink-0">
                        <img src="/integrations/quickbooks-logo.svg" alt="QuickBooks" className="w-12 h-12" />
                    </div>
                    <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                            <h3 className="font-bold text-slate-900 dark:text-white text-lg">QuickBooks</h3>
                            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-100 text-amber-700 text-xs font-bold">
                                <AlertCircle className="h-3 w-3" />
                                Coming Soon
                            </span>
                        </div>

                        <p className="text-slate-600 text-sm mb-4">
                            QuickBooks integration will be available soon. Sync your invoices, payments, and reports automatically.
                        </p>

                        <Button size="sm" disabled>
                            Connect QuickBooks
                        </Button>
                    </div>
                </div>
            </div>

            {/* Info Box */}
            <div className="card p-6 bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800">
                <h4 className="font-bold text-blue-900 dark:text-blue-100 mb-2">How it Works</h4>
                <ul className="space-y-2 text-sm text-blue-800 dark:text-blue-200">
                    <li className="flex items-start gap-2">
                        <CheckCircle className="h-4 w-4 flex-shrink-0 mt-0.5 text-blue-600" />
                        <span>Invoices are automatically created in your accounting software when orders are placed</span>
                    </li>
                    <li className="flex items-start gap-2">
                        <CheckCircle className="h-4 w-4 flex-shrink-0 mt-0.5 text-blue-600" />
                        <span>Payments are recorded and synced when invoices are paid</span>
                    </li>
                    <li className="flex items-start gap-2">
                        <CheckCircle className="h-4 w-4 flex-shrink-0 mt-0.5 text-blue-600" />
                        <span>Credit notes are generated for refunds and automatically matched</span>
                    </li>
                    <li className="flex items-start gap-2">
                        <CheckCircle className="h-4 w-4 flex-shrink-0 mt-0.5 text-blue-600" />
                        <span>All transactions are reconciled in real-time, reducing manual work</span>
                    </li>
                </ul>
            </div>
        </div>
    );
}
