'use client';

import { useState, useEffect } from 'react';
import { api, Product } from '@/lib/api';
import { Navbar } from '@/components/layout/navbar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, ShoppingCart, CheckCircle, AlertCircle } from 'lucide-react';
import Link from 'next/link';

export default function AutoPilotPage() {
    const [loading, setLoading] = useState(true);
    const [suggestions, setSuggestions] = useState<any[]>([]);
    const [processingVendor, setProcessingVendor] = useState<number | null>(null);

    useEffect(() => {
        loadSuggestions();
    }, []);

    const loadSuggestions = async () => {
        setLoading(true);
        try {
            const res = await api.reorder.getSuggestions(7); // 7 days
            if (res.success && res.data) {
                setSuggestions(res.data.suggestions || []);
            }
        } catch (e) {
            console.error(e);
        }
        setLoading(false);
    };

    // Group by vendor
    const byVendor = suggestions.reduce((acc, item) => {
        if (!item.product) return acc;
        const vendorId = item.product.vendor_id;
        if (!acc[vendorId]) {
            acc[vendorId] = {
                vendorId,
                vendorName: item.product.vendor_name || 'Vendor',
                items: []
            };
        }
        acc[vendorId].items.push(item);
        return acc;
    }, {} as Record<number, any>);

    const handleQuickOrder = async (vendorId: number, items: any[]) => {
        setProcessingVendor(vendorId);
        const orderItems = items.map(i => ({
            product_id: i.product.id,
            quantity: Math.max(1, Math.round(i.average_quantity)) // default to avg
        }));

        const res = await api.reorder.quickOrder(vendorId, orderItems);
        if (res.success && res.data?.payment_method === 'card') {
            // The order is not placed until it is paid.
            const checkout = await api.createCheckoutSession(res.data.id);
            if (checkout.success && checkout.data?.checkout_url) {
                window.location.href = checkout.data.checkout_url;
                return;
            }
            alert('The order waits for payment, but the payment page did not open: ' + (checkout.error || checkout.message));
        } else if (res.success) {
            // Success message would ideally be a toast
            alert('Order placed successfully! Check your orders page.');
            loadSuggestions(); // Reload
        } else {
            alert('Failed to place order: ' + (res.error || res.message));
        }
        setProcessingVendor(null);
    };

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
            <Navbar />
            <div className="max-w-7xl mx-auto px-4 py-8">
                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Weekly Prep List</h1>
                        <p className="text-slate-600 dark:text-slate-400 mt-2">
                            AI-powered suggestions based on your purchase history. Review and order in one tap.
                        </p>
                    </div>
                    <Link href="/dashboard">
                        <Button variant="outline">Back to Dashboard</Button>
                    </Link>
                </div>

                {loading ? (
                    <div className="flex justify-center py-12"><Loader2 className="animate-spin h-8 w-8 text-primary-600" /></div>
                ) : suggestions.length === 0 ? (
                    <div className="text-center py-12 bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700">
                        <CheckCircle className="mx-auto h-12 w-12 mb-4 text-green-500" />
                        <h2 className="text-xl font-semibold mb-2">You are all stocked up!</h2>
                        <p className="text-slate-500">No items due for reorder in the next 7 days.</p>
                    </div>
                ) : (
                    <div className="space-y-8">
                        {Object.values(byVendor).map((group: any) => (
                            <Card key={group.vendorId} className="p-6 border-l-4 border-l-primary-500">
                                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
                                    <div>
                                        <h2 className="text-xl font-bold text-slate-900 dark:text-white">{group.vendorName}</h2>
                                        <p className="text-sm text-slate-500">{group.items.length} items due</p>
                                    </div>
                                    <Button
                                        onClick={() => handleQuickOrder(group.vendorId, group.items)}
                                        disabled={processingVendor === group.vendorId}
                                        className="w-full sm:w-auto"
                                    >
                                        {processingVendor === group.vendorId ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : <ShoppingCart className="mr-2 h-4 w-4" />}
                                        Order All from {group.vendorName}
                                    </Button>
                                </div>
                                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {group.items.map((item: any) => (
                                        <div key={item.product?.id} className="py-4 flex gap-4 min-w-0">
                                            <div className="h-20 w-20 flex-shrink-0 bg-slate-100 rounded-lg overflow-hidden relative">
                                                {item.product?.image_url ? (
                                                    <img src={item.product.image_url} alt={item.product.name} className="h-full w-full object-cover" />
                                                ) : (
                                                    <div className="flex items-center justify-center h-full text-slate-400 text-xs">No Img</div>
                                                )}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex justify-between items-start">
                                                    <div>
                                                        <h3 className="font-medium text-slate-900 dark:text-white truncate pr-4" title={item.product?.name}>
                                                            {item.product?.name}
                                                        </h3>
                                                        <p className="text-sm text-slate-500 mt-1">
                                                            SKU: {item.product?.sku}
                                                        </p>
                                                    </div>
                                                    <div className="text-right">
                                                        <div className="font-bold text-slate-900 dark:text-white">
                                                            £{item.product?.our_price?.toFixed(2)}
                                                        </div>
                                                        <div className="text-xs text-slate-500">/unit</div>
                                                    </div>
                                                </div>

                                                <div className="mt-3 flex flex-wrap items-center gap-3">
                                                    <div className="flex items-center gap-2">
                                                        {item.is_overdue ? (
                                                            <Badge variant="destructive" className="bg-red-100 text-red-700 border-red-200">Overdue by {Math.abs(item.days_until_due)} days</Badge>
                                                        ) : (
                                                            <Badge variant="secondary" className="bg-amber-100 text-amber-700 border-amber-200">Due in {item.days_until_due} days</Badge>
                                                        )}
                                                    </div>
                                                    <div className="text-sm text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded">
                                                        Suggested Qty: <strong>{Math.round(item.average_quantity)}</strong> (Avg use: {item.average_days_between} days)
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </Card>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
