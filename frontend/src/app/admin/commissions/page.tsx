"use client";

import { useState, useEffect, useMemo } from "react";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import {
    Receipt,
    Plus,
    CheckCircle2,
    Loader2,
    Percent,
    Building2,
    Search,
    RefreshCw,
    ArrowLeft,
    ArrowUpDown
} from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

interface VendorCommissionSummary {
    vendor_id: number;
    vendor_name: string;
    commission_rate: number;
    pending_orders: number;
    pending_commission: number;
    paid_orders: number;
    total_paid: number;
    unpaid_invoices: number;
}

export default function AdminCommissionsPage() {
    const [vendors, setVendors] = useState<VendorCommissionSummary[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedVendor, setSelectedVendor] = useState<VendorCommissionSummary | null>(null);
    const [invoiceDialogOpen, setInvoiceDialogOpen] = useState(false);
    const [rateDialogOpen, setRateDialogOpen] = useState(false);
    const [generating, setGenerating] = useState(false);

    // Filter & Sort State
    const [searchQuery, setSearchQuery] = useState("");
    const [sortOption, setSortOption] = useState<"amount_desc" | "orders_desc" | "rate_desc" | "name_asc">("amount_desc");

    // Invoice form
    const [periodStart, setPeriodStart] = useState("");
    const [periodEnd, setPeriodEnd] = useState("");

    // Rate form  
    const [newRate, setNewRate] = useState("");
    const [newTier, setNewTier] = useState("standard");

    useEffect(() => {
        loadVendors();
    }, []);

    const loadVendors = async () => {
        setLoading(true);
        try {
            const response = await api.admin.commissions.getPending();
            if (response.success && response.data) {
                setVendors(response.data);
            }
        } catch (err) {
            toast.error("Failed to load commission data");
        } finally {
            setLoading(false);
        }
    };

    // Filtered & Sorted Vendors
    const processedVendors = useMemo(() => {
        let result = [...vendors];

        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            result = result.filter(v =>
                v.vendor_name.toLowerCase().includes(q)
            );
        }

        result.sort((a, b) => {
            switch (sortOption) {
                case "amount_desc": return b.pending_commission - a.pending_commission;
                case "orders_desc": return b.pending_orders - a.pending_orders;
                case "rate_desc": return b.commission_rate - a.commission_rate;
                case "name_asc": return a.vendor_name.localeCompare(b.vendor_name);
                default: return 0;
            }
        });

        return result;
    }, [vendors, searchQuery, sortOption]);

    const handleGenerateInvoice = async () => {
        if (!selectedVendor || !periodStart || !periodEnd) {
            toast.error("Please fill in all fields");
            return;
        }

        setGenerating(true);
        try {
            const response = await api.admin.commissions.generateInvoice(
                selectedVendor.vendor_id,
                periodStart,
                periodEnd
            );
            if (response.success) {
                toast.success(`Invoice ${response.data?.invoice_number} generated!`);
                setInvoiceDialogOpen(false);
                loadVendors();
            } else {
                toast.error(response.error || "Failed to generate invoice");
            }
        } catch (err) {
            toast.error("Failed to generate invoice");
        } finally {
            setGenerating(false);
        }
    };

    const handleUpdateRate = async () => {
        if (!selectedVendor || !newRate) {
            toast.error("Please enter a rate");
            return;
        }

        try {
            const response = await api.admin.commissions.updateVendorRate(
                selectedVendor.vendor_id,
                parseFloat(newRate),
                newTier
            );
            if (response.success) {
                toast.success("Commission rate updated!");
                setRateDialogOpen(false);
                loadVendors();
            }
        } catch (err) {
            toast.error("Failed to update rate");
        }
    };

    const totalPending = vendors.reduce((sum, v) => sum + v.pending_commission, 0);

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header */}
            <div className="flex items-center gap-4 mb-6">
                <Link
                    href="/admin"
                    className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-700 transition-colors"
                >
                    <ArrowLeft className="h-4 w-4" />
                    <span className="text-sm font-medium">Dashboard</span>
                </Link>
            </div>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">Commission Management</h1>
                    <p className="text-slate-500 mt-1">Track pending commissions and generate invoices.</p>
                </div>
                <Button variant="outline" onClick={loadVendors} disabled={loading}>
                    <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                    Refresh Data
                </Button>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="border-slate-200 shadow-sm">
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center text-amber-600">
                                <Receipt className="h-6 w-6" />
                            </div>
                            <div>
                                <p className="text-sm text-slate-500 font-medium">Total Pending</p>
                                <p className="text-2xl font-bold text-slate-900 dark:text-white">
                                    £{totalPending.toFixed(2)}
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-slate-200 shadow-sm">
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600">
                                <Building2 className="h-6 w-6" />
                            </div>
                            <div>
                                <p className="text-sm text-slate-500 font-medium">Vendors with Pending</p>
                                <p className="text-2xl font-bold text-slate-900 dark:text-white">
                                    {vendors.length}
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-slate-200 shadow-sm">
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-600">
                                <Percent className="h-6 w-6" />
                            </div>
                            <div>
                                <p className="text-sm text-slate-500 font-medium">Avg Commission Rate</p>
                                <p className="text-2xl font-bold text-slate-900 dark:text-white">
                                    {vendors.length > 0
                                        ? (vendors.reduce((sum, v) => sum + v.commission_rate, 0) / vendors.length).toFixed(1)
                                        : 0}%
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Toolbar */}
            <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="relative w-full md:w-96">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                        placeholder="Search vendors..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10"
                    />
                </div>

                <div className="flex items-center gap-3 w-full md:w-auto">
                    <div className="flex items-center gap-2">
                        <span className="text-sm text-slate-500 dark:text-slate-400">Sort by:</span>
                        <select
                            value={sortOption}
                            onChange={(e) => setSortOption(e.target.value as any)}
                            className="h-9 rounded-md border border-slate-200 dark:border-slate-800 text-sm px-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                        >
                            <option value="amount_desc">Highest Amount</option>
                            <option value="orders_desc">Most Orders</option>
                            <option value="rate_desc">Highest Rate</option>
                            <option value="name_asc">Name (A-Z)</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Vendors Table */}
            <Card className="border-slate-200 shadow-sm overflow-hidden">
                <CardContent className="p-0">
                    {loading ? (
                        <div className="flex items-center justify-center h-64">
                            <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
                        </div>
                    ) : processedVendors.length === 0 ? (
                        <div className="text-center py-12 text-slate-500 dark:text-slate-400">
                            {searchQuery ? (
                                <p>No vendors found matching "{searchQuery}"</p>
                            ) : (
                                <>
                                    <CheckCircle2 className="h-12 w-12 mx-auto mb-4 text-emerald-500" />
                                    <p>No pending commissions! All caught up.</p>
                                </>
                            )}
                        </div>
                    ) : (
                        <Table>
                            <TableHeader className="bg-slate-50 dark:bg-slate-800 dark:bg-slate-800">
                                <TableRow>
                                    <TableHead className="font-semibold">Vendor</TableHead>
                                    <TableHead className="text-right font-semibold">Rate</TableHead>
                                    <TableHead className="text-right font-semibold">Pending Orders</TableHead>
                                    <TableHead className="text-right font-semibold">Pending Amount</TableHead>
                                    <TableHead className="text-right font-semibold">Unpaid Invoices</TableHead>
                                    <TableHead className="text-right font-semibold">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {processedVendors.map((vendor) => (
                                    <TableRow key={vendor.vendor_id} className="hover:bg-slate-50 dark:hover:bg-slate-800 dark:bg-slate-800/50">
                                        <TableCell className="font-medium text-slate-900 dark:text-white">
                                            {vendor.vendor_name}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Badge variant="secondary" className="font-mono">
                                                {vendor.commission_rate}%
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right text-slate-600 dark:text-slate-400">
                                            {vendor.pending_orders}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <span className="font-bold text-emerald-600">
                                                £{vendor.pending_commission.toFixed(2)}
                                            </span>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            {vendor.unpaid_invoices > 0 ? (
                                                <Badge variant="destructive">
                                                    {vendor.unpaid_invoices} Unpaid
                                                </Badge>
                                            ) : (
                                                <span className="text-slate-400 text-sm">None</span>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <Dialog open={invoiceDialogOpen && selectedVendor?.vendor_id === vendor.vendor_id} onOpenChange={(open) => { setInvoiceDialogOpen(open); if (open) setSelectedVendor(vendor); }}>
                                                    <DialogTrigger asChild>
                                                        <Button size="sm" variant="outline" className="h-8">
                                                            <Plus className="h-3 w-3 mr-1.5" />
                                                            Invoice
                                                        </Button>
                                                    </DialogTrigger>
                                                    <DialogContent>
                                                        <DialogHeader>
                                                            <DialogTitle>Generate Invoice for {vendor.vendor_name}</DialogTitle>
                                                        </DialogHeader>
                                                        <div className="space-y-4 pt-4">
                                                            <div>
                                                                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Period Start</label>
                                                                <Input
                                                                    type="date"
                                                                    value={periodStart}
                                                                    onChange={(e) => setPeriodStart(e.target.value)}
                                                                />
                                                            </div>
                                                            <div>
                                                                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Period End</label>
                                                                <Input
                                                                    type="date"
                                                                    value={periodEnd}
                                                                    onChange={(e) => setPeriodEnd(e.target.value)}
                                                                />
                                                            </div>
                                                            <div className="bg-slate-50 dark:bg-slate-800 dark:bg-slate-800 rounded-lg p-4 border border-slate-100 dark:border-slate-800">
                                                                <p className="text-sm text-slate-500 dark:text-slate-400">This will invoice:</p>
                                                                <p className="text-lg font-bold text-slate-900 mt-1">
                                                                    {vendor.pending_orders} orders • £{vendor.pending_commission.toFixed(2)}
                                                                </p>
                                                            </div>
                                                            <Button
                                                                onClick={handleGenerateInvoice}
                                                                disabled={generating}
                                                                className="w-full"
                                                            >
                                                                {generating ? (
                                                                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                                                ) : (
                                                                    <Receipt className="h-4 w-4 mr-2" />
                                                                )}
                                                                Generate Invoice
                                                            </Button>
                                                        </div>
                                                    </DialogContent>
                                                </Dialog>

                                                <Dialog open={rateDialogOpen && selectedVendor?.vendor_id === vendor.vendor_id} onOpenChange={(open) => { setRateDialogOpen(open); if (open) { setSelectedVendor(vendor); setNewRate(vendor.commission_rate.toString()); } }}>
                                                    <DialogTrigger asChild>
                                                        <Button size="sm" variant="ghost" className="h-8 w-8 p-0">
                                                            <Percent className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                                                        </Button>
                                                    </DialogTrigger>
                                                    <DialogContent>
                                                        <DialogHeader>
                                                            <DialogTitle>Update Commission Rate</DialogTitle>
                                                        </DialogHeader>
                                                        <div className="space-y-4 pt-4">
                                                            <div>
                                                                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Commission Rate (%)</label>
                                                                <Input
                                                                    type="number"
                                                                    step="0.5"
                                                                    value={newRate}
                                                                    onChange={(e) => setNewRate(e.target.value)}
                                                                />
                                                            </div>
                                                            <div>
                                                                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Tier</label>
                                                                <select
                                                                    className="w-full border rounded-md p-2 text-sm"
                                                                    value={newTier}
                                                                    onChange={(e) => setNewTier(e.target.value)}
                                                                >
                                                                    <option value="standard">Standard (5%)</option>
                                                                    <option value="growth">Growth (4%)</option>
                                                                    <option value="enterprise">Enterprise (3%)</option>
                                                                </select>
                                                            </div>
                                                            <Button onClick={handleUpdateRate} className="w-full">
                                                                Update Rate
                                                            </Button>
                                                        </div>
                                                    </DialogContent>
                                                </Dialog>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
