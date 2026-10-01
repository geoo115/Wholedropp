"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Download, Trash2, Shield, CheckCircle, AlertCircle } from "lucide-react";

export default function GDPRDashboardPage() {
    const [loading, setLoading] = useState(false);
    const [exportLoading, setExportLoading] = useState(false);

    const handleDataExport = async () => {
        setExportLoading(true);
        try {
            const response = await api.exportUserData();
            if (response.success && response.data) {
                // Create download link
                const blob = new Blob([JSON.stringify(response.data, null, 2)], { type: 'application/json' });
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `my-data-${new Date().toISOString().split('T')[0]}.json`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
            }
        } catch (err) {
            alert("Failed to export data. Please try again.");
        } finally {
            setExportLoading(false);
        }
    };

    const handleRequestDeletion = async () => {
        const confirmed = confirm(
            "Are you sure you want to request account deletion? This action cannot be undone. You will receive an email confirmation within 30 days."
        );
        if (!confirmed) return;

        setLoading(true);
        try {
            const response = await api.requestDataDeletion();
            if (response.success) {
                alert("Deletion request submitted. You will receive a confirmation email within 30 days.");
            } else {
                alert(response.error || "Failed to submit deletion request");
            }
        } catch (err) {
            alert("An error occurred. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
                    <Shield className="h-7 w-7 text-primary-600" />
                    Privacy & Data Protection
                </h1>
                <p className="text-slate-600 mt-1">
                    Manage your personal data and privacy preferences in accordance with UK GDPR
                </p>
            </div>

            {/* GDPR Rights */}
            <div className="card p-6 bg-gradient-to-br from-primary-50 to-blue-50 border-primary-200">
                <h2 className="font-bold text-slate-900 mb-3 flex items-center gap-2">
                    <CheckCircle className="h-5 w-5 text-primary-600" />
                    Your Data Rights Under UK GDPR
                </h2>
                <ul className="space-y-2 text-sm text-slate-700">
                    <li className="flex items-start gap-2">
                        <span className="text-primary-600">•</span>
                        <span><strong>Right to Access:</strong> Request a copy of your personal data</span>
                    </li>
                    <li className="flex items-start gap-2">
                        <span className="text-primary-600">•</span>
                        <span><strong>Right to Rectification:</strong> Correct inaccurate information</span>
                    </li>
                    <li className="flex items-start gap-2">
                        <span className="text-primary-600">•</span>
                        <span><strong>Right to Erasure:</strong> Request deletion of your data</span>
                    </li>
                    <li className="flex items-start gap-2">
                        <span className="text-primary-600">•</span>
                        <span><strong>Right to Portability:</strong> Receive your data in a portable format</span>
                    </li>
                </ul>
            </div>

            {/* Export Data */}
            <div className="card p-6">
                <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center flex-shrink-0">
                        <Download className="h-6 w-6 text-blue-600" />
                    </div>
                    <div className="flex-1">
                        <h3 className="font-bold text-slate-900 mb-2">Download Your Data</h3>
                        <p className="text-slate-600 text-sm mb-4">
                            Export all your personal data including profile information, orders, invoices, and activity history
                            in JSON format. This file can be imported into other systems.
                        </p>
                        <Button
                            onClick={handleDataExport}
                            loading={exportLoading}
                            variant="outline"
                            className="border-blue-300 text-blue-700 hover:bg-blue-50"
                        >
                            <Download className="h-4 w-4 mr-2" />
                            Export My Data
                        </Button>
                    </div>
                </div>
            </div>

            {/* Delete Account */}
            <div className="card p-6 border-red-200">
                <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0">
                        <Trash2 className="h-6 w-6 text-red-600" />
                    </div>
                    <div className="flex-1">
                        <h3 className="font-bold text-slate-900 mb-2">Delete My Account</h3>
                        <p className="text-slate-600 text-sm mb-4">
                            Request permanent deletion of your account and all associated data. This process takes up to 30
                            days to complete and cannot be reversed. You will receive email confirmation.
                        </p>
                        <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-xl mb-4">
                            <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                            <div className="text-sm text-red-800">
                                <p className="font-semibold mb-1">Warning: This action is permanent</p>
                                <ul className="space-y-1 text-red-700">
                                    <li>• All your orders and invoices will be deleted</li>
                                    <li>• Outstanding credit will be settled first</li>
                                    <li>• You will lose access immediately</li>
                                    <li>• Cannot be undone after 30 days</li>
                                </ul>
                            </div>
                        </div>
                        <Button
                            onClick={handleRequestDeletion}
                            loading={loading}
                            variant="outline"
                            className="border-red-300 text-red-700 hover:bg-red-50"
                        >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Request Account Deletion
                        </Button>
                    </div>
                </div>
            </div>

            {/* Privacy Policy */}
            <div className="card p-6 bg-slate-50">
                <h3 className="font-bold text-slate-900 mb-3">Additional Information</h3>
                <div className="space-y-2 text-sm text-slate-600">
                    <p>
                        For more information about how we handle your data, please review our{" "}
                        <a href="/privacy" className="text-primary-600 font-semibold hover:underline">
                            Privacy Policy
                        </a>
                        .
                    </p>
                    <p>
                        If you have questions about your data rights, contact our Data Protection Officer at{" "}
                        <a href="mailto:dpo@wholedropp.com" className="text-primary-600 font-semibold hover:underline">
                            dpo@wholedropp.com
                        </a>
                    </p>
                    <p className="text-xs text-slate-500 mt-4">
                        Wholedropp Ltd is registered with the UK Information Commissioner's Office (ICO).
                        <br />
                        Registration Number: ZB123456
                    </p>
                </div>
            </div>
        </div>
    );
}
