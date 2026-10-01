"use client";

import { useState } from "react";
import {
    FileText,
    Download,
    Eye,
    Calendar,
    DollarSign,
    CheckCircle,
    Clock,
    AlertCircle,
    Printer,
    Mail,
    ChevronRight,
    Building2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatGBP } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

// Types
interface Invoice {
    id: number;
    invoice_number: string;
    order_id: number;
    order_number: string;
    vendor_name: string;
    vendor_id: number;
    amount: number;
    vat_amount: number;
    total: number;
    status: "paid" | "pending" | "overdue" | "draft";
    issue_date: string;
    due_date: string;
    paid_date?: string;
    items: InvoiceItem[];
}

interface InvoiceItem {
    description: string;
    quantity: number;
    unit_price: number;
    vat_rate: number;
    total: number;
}

// Status Badges
const statusConfig = {
    paid: { label: "Paid", icon: CheckCircle, color: "bg-emerald-100 text-emerald-700" },
    pending: { label: "Pending", icon: Clock, color: "bg-amber-100 text-amber-700" },
    overdue: { label: "Overdue", icon: AlertCircle, color: "bg-red-100 text-red-700" },
    draft: { label: "Draft", icon: FileText, color: "bg-slate-100 text-slate-700" },
};

export function InvoiceStatusBadge({ status }: { status: Invoice["status"] }) {
    const config = statusConfig[status];
    const Icon = config.icon;

    return (
        <Badge className={cn("gap-1", config.color)}>
            <Icon className="h-3 w-3" />
            {config.label}
        </Badge>
    );
}

// Invoice Card (for lists)
interface InvoiceCardProps {
    invoice: Invoice;
    onClick?: () => void;
    className?: string;
}

export function InvoiceCard({ invoice, onClick, className }: InvoiceCardProps) {
    const isOverdue = invoice.status === "overdue";

    return (
        <div
            onClick={onClick}
            className={cn(
                "flex items-center gap-4 p-4 bg-white rounded-xl border hover:border-primary-200 hover:shadow-sm transition-all cursor-pointer group",
                isOverdue && "border-red-200 bg-red-50/30",
                className
            )}
        >
            <div className={cn(
                "w-12 h-12 rounded-xl flex items-center justify-center",
                isOverdue ? "bg-red-100" : "bg-slate-100"
            )}>
                <FileText className={cn("h-6 w-6", isOverdue ? "text-red-600" : "text-slate-600")} />
            </div>

            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                    <p className="font-semibold text-slate-900">{invoice.invoice_number}</p>
                    <InvoiceStatusBadge status={invoice.status} />
                </div>
                <p className="text-sm text-slate-500 truncate">
                    {invoice.vendor_name} · Order #{invoice.order_number}
                </p>
            </div>

            <div className="text-right">
                <p className="font-bold text-slate-900">{formatGBP(invoice.total)}</p>
                <p className="text-xs text-slate-500">
                    Due {new Date(invoice.due_date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                </p>
            </div>

            <ChevronRight className="h-5 w-5 text-slate-400 group-hover:text-slate-600 transition-colors" />
        </div>
    );
}

// Invoice Detail View
interface InvoiceDetailProps {
    invoice: Invoice;
    onClose?: () => void;
    className?: string;
}

export function InvoiceDetail({ invoice, onClose, className }: InvoiceDetailProps) {
    const handleDownload = () => {
        // In real app, would generate PDF
        toast.success("Invoice download started");
    };

    const handlePrint = () => {
        window.print();
    };

    const handleEmail = () => {
        toast.success("Invoice sent to your email");
    };

    return (
        <Card className={cn("print:shadow-none", className)}>
            <CardHeader className="flex flex-row items-start justify-between print:hidden">
                <div>
                    <CardTitle className="text-xl">{invoice.invoice_number}</CardTitle>
                    <p className="text-slate-500 mt-1">Order #{invoice.order_number}</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={handleEmail}>
                        <Mail className="h-4 w-4 mr-1" />
                        Email
                    </Button>
                    <Button variant="outline" size="sm" onClick={handlePrint}>
                        <Printer className="h-4 w-4 mr-1" />
                        Print
                    </Button>
                    <Button variant="primary" size="sm" onClick={handleDownload}>
                        <Download className="h-4 w-4 mr-1" />
                        Download
                    </Button>
                </div>
            </CardHeader>

            <CardContent className="space-y-6">
                {/* Header Info */}
                <div className="flex justify-between p-6 bg-slate-50 rounded-xl">
                    <div>
                        <p className="text-sm text-slate-500 mb-1">From</p>
                        <p className="font-semibold text-slate-900">{invoice.vendor_name}</p>
                        <p className="text-sm text-slate-600">Verified Supplier</p>
                    </div>
                    <div className="text-right">
                        <InvoiceStatusBadge status={invoice.status} />
                        <div className="mt-3 space-y-1">
                            <p className="text-xs text-slate-500">
                                Issue Date: {new Date(invoice.issue_date).toLocaleDateString("en-GB")}
                            </p>
                            <p className="text-xs text-slate-500">
                                Due Date: {new Date(invoice.due_date).toLocaleDateString("en-GB")}
                            </p>
                            {invoice.paid_date && (
                                <p className="text-xs text-emerald-600">
                                    Paid: {new Date(invoice.paid_date).toLocaleDateString("en-GB")}
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                {/* Line Items */}
                <div>
                    <h3 className="font-semibold text-slate-900 mb-4">Items</h3>
                    <div className="border rounded-xl overflow-hidden">
                        <table className="w-full">
                            <thead className="bg-slate-50">
                                <tr>
                                    <th className="text-left p-3 text-sm font-medium text-slate-600">Description</th>
                                    <th className="text-center p-3 text-sm font-medium text-slate-600">Qty</th>
                                    <th className="text-right p-3 text-sm font-medium text-slate-600">Unit Price</th>
                                    <th className="text-right p-3 text-sm font-medium text-slate-600">VAT</th>
                                    <th className="text-right p-3 text-sm font-medium text-slate-600">Total</th>
                                </tr>
                            </thead>
                            <tbody>
                                {invoice.items.map((item, i) => (
                                    <tr key={i} className="border-t border-slate-100">
                                        <td className="p-3 text-sm text-slate-900">{item.description}</td>
                                        <td className="p-3 text-sm text-center text-slate-600">{item.quantity}</td>
                                        <td className="p-3 text-sm text-right text-slate-600">{formatGBP(item.unit_price)}</td>
                                        <td className="p-3 text-sm text-right text-slate-600">{item.vat_rate}%</td>
                                        <td className="p-3 text-sm text-right font-medium text-slate-900">{formatGBP(item.total)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Totals */}
                <div className="flex justify-end">
                    <div className="w-64 space-y-2">
                        <div className="flex justify-between text-sm">
                            <span className="text-slate-600">Subtotal</span>
                            <span className="text-slate-900">{formatGBP(invoice.amount)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span className="text-slate-600">VAT</span>
                            <span className="text-slate-900">{formatGBP(invoice.vat_amount)}</span>
                        </div>
                        <div className="flex justify-between text-lg font-bold pt-2 border-t border-slate-200">
                            <span className="text-slate-900">Total</span>
                            <span className="text-primary-600">{formatGBP(invoice.total)}</span>
                        </div>
                    </div>
                </div>

                {/* Payment Info */}
                {invoice.status === "pending" && (
                    <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl">
                        <div className="flex items-start gap-3">
                            <Clock className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
                            <div>
                                <p className="font-semibold text-amber-900">Payment Due</p>
                                <p className="text-sm text-amber-700">
                                    Please pay by {new Date(invoice.due_date).toLocaleDateString("en-GB", {
                                        weekday: "long", day: "numeric", month: "long"
                                    })}
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                {invoice.status === "overdue" && (
                    <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
                        <div className="flex items-start gap-3">
                            <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                            <div>
                                <p className="font-semibold text-red-900">Payment Overdue</p>
                                <p className="text-sm text-red-700">
                                    This invoice was due on {new Date(invoice.due_date).toLocaleDateString("en-GB")}.
                                    Please pay immediately to avoid service interruption.
                                </p>
                            </div>
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

// Invoice Summary Widget (for dashboard)
interface InvoiceSummaryProps {
    invoices?: Invoice[];
    className?: string;
}

export function InvoiceSummary({ invoices = [], className }: InvoiceSummaryProps) {
    const pending = invoices.filter(i => i.status === "pending");
    const overdue = invoices.filter(i => i.status === "overdue");
    const totalOwed = [...pending, ...overdue].reduce((sum, i) => sum + i.total, 0);

    return (
        <Card className={className}>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                    <FileText className="h-5 w-5 text-slate-600" />
                    Invoices
                </CardTitle>
            </CardHeader>
            <CardContent>
                {/* Summary Stats */}
                <div className="grid grid-cols-3 gap-4 mb-6">
                    <div className="text-center p-3 bg-slate-50 rounded-lg">
                        <p className="text-xl font-bold text-slate-900">{formatGBP(totalOwed)}</p>
                        <p className="text-xs text-slate-500">Total Owed</p>
                    </div>
                    <div className="text-center p-3 bg-amber-50 rounded-lg">
                        <p className="text-xl font-bold text-amber-600">{pending.length}</p>
                        <p className="text-xs text-amber-700">Pending</p>
                    </div>
                    <div className="text-center p-3 bg-red-50 rounded-lg">
                        <p className="text-xl font-bold text-red-600">{overdue.length}</p>
                        <p className="text-xs text-red-700">Overdue</p>
                    </div>
                </div>

                {/* Recent Invoices */}
                {invoices.length === 0 ? (
                    <div className="text-center py-8">
                        <FileText className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                        <p className="text-sm text-slate-600">No invoices yet</p>
                    </div>
                ) : (
                    <div className="space-y-2">
                        {invoices.slice(0, 3).map((invoice) => (
                            <div
                                key={invoice.id}
                                className="flex items-center justify-between p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                            >
                                <div>
                                    <p className="font-medium text-sm text-slate-900">{invoice.invoice_number}</p>
                                    <p className="text-xs text-slate-500">{invoice.vendor_name}</p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="font-semibold text-slate-900">{formatGBP(invoice.total)}</span>
                                    <InvoiceStatusBadge status={invoice.status} />
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                <Button variant="outline" className="w-full mt-4">
                    View All Invoices
                </Button>
            </CardContent>
        </Card>
    );
}
