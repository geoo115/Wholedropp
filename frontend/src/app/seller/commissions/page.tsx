"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { formatGBP } from "@/lib/utils";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    Wallet,
    Clock,
    CheckCircle2,
    FileText,
    AlertCircle,
    TrendingUp,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { useAuth } from "@/context/auth-context";

export default function SellerCommissionsPage() {
    const { user, isAuthReady } = useAuth();
    const [loading, setLoading] = useState(true);
    const [summary, setSummary] = useState<any>(null);
    const [pending, setPending] = useState<any[]>([]);
    const [invoices, setInvoices] = useState<any[]>([]);

    useEffect(() => {
        if (!isAuthReady || !user) {
            return;
        }

        const fetchData = async () => {
            try {
                setLoading(true);
                const [summaryRes, pendingRes, invoicesRes] = await Promise.all([
                    api.seller.commissions.getSummary(),
                    api.seller.commissions.getPending(),
                    api.seller.commissions.getInvoices(),
                ]);

                if (summaryRes.success) setSummary(summaryRes.data);
                if (pendingRes.success) setPending(pendingRes.data || []);
                if (invoicesRes.success) setInvoices(invoicesRes.data || []);
            } catch (error) {
                console.error("Failed to fetch commissions data:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [isAuthReady, user]);

    // Show loading while auth is initializing
    if (!isAuthReady) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    // Redirect handled by auth context if no user
    if (!user) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Commissions & Payouts</h1>
                <p className="text-slate-500 dark:text-slate-400">Track your earnings and platform fees.</p>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Commission Rate</CardTitle>
                        <TrendingUp className="h-4 w-4 text-emerald-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {summary?.commission_rate ? `${summary.commission_rate}%` : "0%"}
                        </div>
                        <p className="text-xs text-slate-500">Platform fee per order</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Pending Fees</CardTitle>
                        <Clock className="h-4 w-4 text-amber-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {formatGBP(summary?.pending_commission || 0)}
                        </div>
                        <p className="text-xs text-slate-500">
                            From {summary?.pending_orders || 0} pending orders
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Paid Fees</CardTitle>
                        <CheckCircle2 className="h-4 w-4 text-blue-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {formatGBP(summary?.total_paid || 0)}
                        </div>
                        <p className="text-xs text-slate-500">
                            Total lifetime platform fees
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Unpaid Invoices</CardTitle>
                        <AlertCircle className="h-4 w-4 text-rose-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {summary?.unpaid_invoices || 0}
                        </div>
                        <p className="text-xs text-slate-500">Invoices requiring payment</p>
                    </CardContent>
                </Card>
            </div>

            <Tabs defaultValue="pending">
                <TabsList>
                    <TabsTrigger value="pending">Pending Commissions</TabsTrigger>
                    <TabsTrigger value="invoices">Invoices</TabsTrigger>
                </TabsList>

                <TabsContent value="pending" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Pending Commissions</CardTitle>
                            <CardDescription>
                                Commission fees for orders that are currently in progress.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Order</TableHead>
                                        <TableHead>Date</TableHead>
                                        <TableHead>Order Total</TableHead>
                                        <TableHead>Rate</TableHead>
                                        <TableHead className="text-right">Commission</TableHead>
                                        <TableHead>Status</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {pending.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={6} className="text-center py-8 text-slate-500">
                                                No pending commissions found
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        pending.map((item) => (
                                            <TableRow key={item.id}>
                                                <TableCell className="font-medium">
                                                    #{item.order_number}
                                                </TableCell>
                                                <TableCell>
                                                    {new Date(item.created_at).toLocaleDateString()}
                                                </TableCell>
                                                <TableCell>{formatGBP(item.order_total)}</TableCell>
                                                <TableCell>{item.commission_rate}%</TableCell>
                                                <TableCell className="text-right font-medium text-slate-900 dark:text-white">
                                                    {formatGBP(item.commission_amount)}
                                                </TableCell>
                                                <TableCell>
                                                    <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                                                        {item.status}
                                                    </Badge>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="invoices" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Commission Invoices</CardTitle>
                            <CardDescription>
                                Monthly invoices for platform fees.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Invoice #</TableHead>
                                        <TableHead>Period</TableHead>
                                        <TableHead>Total Sales</TableHead>
                                        <TableHead>Due Date</TableHead>
                                        <TableHead className="text-right">Amount</TableHead>
                                        <TableHead>Status</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {invoices.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={6} className="text-center py-8 text-slate-500">
                                                No invoices generated yet
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        invoices.map((inv) => (
                                            <TableRow key={inv.id}>
                                                <TableCell className="font-medium">
                                                    {inv.invoice_number}
                                                </TableCell>
                                                <TableCell>
                                                    {new Date(inv.period_start).toLocaleDateString()} -{" "}
                                                    {new Date(inv.period_end).toLocaleDateString()}
                                                </TableCell>
                                                <TableCell>{formatGBP(inv.total_gmv)}</TableCell>
                                                <TableCell>
                                                    {new Date(inv.due_date).toLocaleDateString()}
                                                </TableCell>
                                                <TableCell className="text-right font-bold">
                                                    {formatGBP(inv.total_commission)}
                                                </TableCell>
                                                <TableCell>
                                                    <Badge
                                                        className={
                                                            inv.status === "paid"
                                                                ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-100"
                                                                : "bg-rose-100 text-rose-700 hover:bg-rose-100"
                                                        }
                                                    >
                                                        {inv.status}
                                                    </Badge>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    );
}
