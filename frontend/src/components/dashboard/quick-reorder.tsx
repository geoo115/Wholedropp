"use client";

import { useState, useEffect } from 'react';
import { RefreshCw, Plus, ShoppingCart } from 'lucide-react';
import { Product, api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { useCart } from '@/context/cart-context';
import { toast } from 'sonner';
import { formatGBP } from '@/lib/utils';

interface FrequentItem {
    product: Product;
    lastOrderedDate: string;
    orderCount: number;
    avgQuantity: number;
}

interface QuickReorderProps {
    userId?: number;
    limit?: number;
    className?: string;
}

export function QuickReorder({ userId, limit = 5, className }: QuickReorderProps) {
    const [frequentItems, setFrequentItems] = useState<FrequentItem[]>([]);
    const [loading, setLoading] = useState(true);
    const { addToCart } = useCart();

    useEffect(() => {
        loadFrequentItems();
    }, [userId]);

    const loadFrequentItems = async () => {
        setLoading(true);
        try {
            const res = await api.getFrequentlyOrderedItems({ limit });

            if (res.success && res.data) {
                // Map backend response to component format
                const mapped: FrequentItem[] = res.data.map(item => ({
                    product: {
                        id: item.product_id,
                        name: item.product_name,
                        our_price: item.current_price,
                        image_url: item.image_url,
                        vendor_id: item.vendor_id,
                        vendor_name: item.vendor_name,
                    } as Product,
                    lastOrderedDate: item.last_ordered_at,
                    orderCount: item.order_count,
                    avgQuantity: item.avg_quantity
                }));
                setFrequentItems(mapped);
            } else {
                setFrequentItems([]);
            }
        } catch (error) {
            console.error('Failed to load frequent items:', error);
            setFrequentItems([]);
        } finally {
            setLoading(false);
        }
    };

    const handleReorder = (item: FrequentItem) => {
        addToCart(item.product, item.avgQuantity);
        toast.success(`${item.product.name} added to cart!`);
    };

    return (
        <div className={`bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 ${className}`}>
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                        <RefreshCw className="h-5 w-5 text-white" />
                    </div>
                    <div>
                        <h3 className="font-bold text-lg text-slate-900 dark:text-white">Quick Reorder</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Your frequently ordered items</p>
                    </div>
                </div>
            </div>

            {/* Items List */}
            {loading ? (
                <div className="space-y-3">
                    {Array.from({ length: limit }).map((_, i) => (
                        <div key={i} className="h-20 bg-slate-200 dark:bg-slate-800 rounded-xl animate-pulse" />
                    ))}
                </div>
            ) : frequentItems.length === 0 ? (
                <div className="text-center py-12">
                    <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto mb-4">
                        <ShoppingCart className="h-8 w-8 text-slate-400" />
                    </div>
                    <p className="text-slate-600 dark:text-slate-400 text-sm">
                        No order history yet. Your frequently ordered items will appear here.
                    </p>
                </div>
            ) : (
                <div className="space-y-3">
                    {frequentItems.map((item, index) => (
                        <div
                            key={item.product.id}
                            className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors group"
                            style={{ animationDelay: `${index * 50}ms` }}
                        >
                            <div className="flex items-center gap-4 flex-1">
                                {/* Product Image */}
                                <div className="w-14 h-14 rounded-lg bg-slate-200 dark:bg-slate-700 overflow-hidden flex-shrink-0">
                                    {item.product.image_url && (
                                        <img
                                            src={item.product.image_url}
                                            alt={item.product.name}
                                            className="w-full h-full object-cover"
                                        />
                                    )}
                                </div>

                                {/* Product Info */}
                                <div className="flex-1 min-w-0">
                                    <h4 className="font-semibold text-slate-900 dark:text-white truncate text-sm">
                                        {item.product.name}
                                    </h4>
                                    <div className="flex items-center gap-3 mt-1">
                                        <span className="text-xs text-slate-500 dark:text-slate-400">
                                            Ordered {item.orderCount}x
                                        </span>
                                        <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                        <span className="text-xs text-slate-500 dark:text-slate-400">
                                            Avg: {item.avgQuantity} units
                                        </span>
                                    </div>
                                </div>

                                {/* Price */}
                                <div className="text-right mr-4">
                                    <div className="font-bold text-slate-900 dark:text-white">
                                        {formatGBP(item.product.our_price)}
                                    </div>
                                    <div className="text-xs text-slate-500 dark:text-slate-400">per unit</div>
                                </div>
                            </div>

                            {/* Reorder Button */}
                            <Button
                                size="sm"
                                onClick={() => handleReorder(item)}
                                className="opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                                <Plus className="h-4 w-4 mr-1" />
                                Reorder
                            </Button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
