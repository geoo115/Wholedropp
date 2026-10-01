"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { FileText, Download, Calendar, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function ReportsPage() {
    const [loading, setLoading] = useState(false);
    const [reportType, setReportType] = useState<"pl" | "vat" | "monthly">("pl");
    const [dateRange, setDateRange] = useState({
        start: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split("T")[0],
        end: new Date().toISOString().split("T")[0],
    });

    const generateReport = async (format: "pdf" | "csv") => {
        setLoading(true);
        try {
            // In a real implementation, this would call a backend endpoint that streams a file
            // For now, we simulate the logic and return a message
            await new Promise((resolve) => setTimeout(resolve, 1500));

            const filename = `${reportType}-report-${dateRange.start}-to-${dateRange.end}.${format}`;

            // Success feedback
            toast.success(`${reportType.toUpperCase()} Report generated!`);

            // Logic to trigger real download would go here:
            // window.location.href = `${API_URL}/api/v1/accounting/reports/${reportType}?format=${format}&start=${dateRange.start}&end=${dateRange.end}`;

            console.log(`Generated ${format} report: ${filename}`);
        } catch (err) {
            toast.error("Failed to generate report");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Financial Reports</h1>
                <p className="text-slate-600 mt-1">Generate tax-ready reports for your accountant</p>
            </div>

            {/* Report Type Selection */}
            <div className="card p-6">
                <h3 className="font-bold text-slate-900 mb-4">Select Report Type</h3>
                <div className="grid sm:grid-cols-3 gap-4">
                    <button
                        onClick={() => setReportType("pl")}
                        className={`p-4 rounded-xl border-2 transition-all text-left ${reportType === "pl"
                            ? "border-primary-500 bg-primary-50"
                            : "border-slate-200 hover:border-slate-300"
                            }`}
                    >
                        <TrendingUp className="h-6 w-6 text-primary-600 mb-2" />
                        <p className="font-bold text-slate-900">Profit & Loss</p>
                        <p className="text-sm text-slate-500">Revenue, expenses, net profit</p>
                    </button>

                    <button
                        onClick={() => setReportType("vat")}
                        className={`p-4 rounded-xl border-2 transition-all text-left ${reportType === "vat"
                            ? "border-primary-500 bg-primary-50"
                            : "border-slate-200 hover:border-slate-300"
                            }`}
                    >
                        <FileText className="h-6 w-6 text-blue-600 mb-2" />
                        <p className="font-bold text-slate-900">VAT Report</p>
                        <p className="text-sm text-slate-500">UK MTD compliant</p>
                    </button>

                    <button
                        onClick={() => setReportType("monthly")}
                        className={`p-4 rounded-xl border-2 transition-all text-left ${reportType === "monthly"
                            ? "border-primary-500 bg-primary-50"
                            : "border-slate-200 hover:border-slate-300"
                            }`}
                    >
                        <Calendar className="h-6 w-6 text-green-600 mb-2" />
                        <p className="font-bold text-slate-900">Monthly Summary</p>
                        <p className="text-sm text-slate-500">Full month breakdown</p>
                    </button>
                </div>
            </div>

            {/* Date Range */}
            <div className="card p-6">
                <h3 className="font-bold text-slate-900 mb-4">Date Range</h3>
                <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">Start Date</label>
                        <input
                            type="date"
                            value={dateRange.start}
                            onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                            className="w-full h-12 px-4 rounded-lg border-2 border-slate-200 focus:border-primary-500 focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">End Date</label>
                        <input
                            type="date"
                            value={dateRange.end}
                            onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                            className="w-full h-12 px-4 rounded-lg border-2 border-slate-200 focus:border-primary-500 focus:outline-none"
                        />
                    </div>
                </div>
            </div>

            {/* Generate Buttons */}
            <div className="card p-6">
                <h3 className="font-bold text-slate-900 mb-4">Generate Report</h3>
                <div className="flex gap-3">
                    <Button
                        onClick={() => generateReport("pdf")}
                        loading={loading}
                        shine
                        className="flex-1"
                    >
                        <Download className="h-4 w-4 mr-2" />
                        Download PDF
                    </Button>
                    <Button
                        onClick={() => generateReport("csv")}
                        loading={loading}
                        variant="outline"
                        className="flex-1"
                    >
                        <Download className="h-4 w-4 mr-2" />
                        Export CSV
                    </Button>
                </div>
                <p className="text-xs text-slate-500 mt-3 text-center">
                    Reports are generated in real-time from your latest data
                </p>
            </div>
        </div>
    );
}