"use client";

import { useEffect, useState } from "react";
import { api, FrequentItem, Product } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { TrendingUp, ShoppingCart, Package } from "lucide-react";
import { useCart } from "@/context/cart-context";
import { ImageWithFallback } from "@/components/ui/image-with-fallback";

export function SmartReorderWidget() {
    const { addToCart } = useCart();
    const [products, setProducts] = useState<FrequentItem[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadFrequentItems();
    }, []);

    const loadFrequentItems = async () => {
        try {
            const response = await api.getFrequentItems();
            if (response.success && response.data) {
                setProducts(response.data.slice(0, 3)); // Show top 3
            }
        } catch (err) {
            console.error("Failed to load frequent items", err);
        } finally {
            setLoading(false);
        }
    };

    const handleQuickAdd = async (item: FrequentItem) => {
        try {
            // Map FrequentItem to Product for addToCart
            const product: Product = {
                id: item.product_id,
                name: item.product_name,
                our_price: item.current_price,
                vendor_id: item.vendor_id,
                vendor_name: item.vendor_name,
                image_url: item.image_url,
                sku: "", // Missing in FrequentItem
                unit: "unit", // Default
                units_per_case: 1, // Default
                benchmark_price: 0,
                wholesale_cost: 0,
                min_group_qty: 1, // Default
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
            };
            await addToCart(product, 1);
        } catch (err) {
            alert("Failed to add to cart");
        }
    };
    //...
    if (products.length === 0) {
        return null; // Don't show if no frequent items
    }

    return (
        <div className="card p-6">
            <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-accent-100 flex items-center justify-center">
                    <TrendingUp className="h-4 w-4 text-accent-600" />
                </div>
                <h3 className="font-bold text-slate-900">Smart Reorder</h3>
            </div>
            <p className="text-sm text-slate-600 mb-4">Based on your order history</p>

            <div className="space-y-3">
                {products.map((item) => (
                    <div
                        key={item.product_id}
                        className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:border-primary-300 hover:bg-primary-50 transition-all group"
                    >
                        {item.image_url ? (
                            <div className="w-12 h-12 rounded-lg overflow-hidden flex-shrink-0 relative">
                                <ImageWithFallback
                                    src={item.image_url}
                                    alt={item.product_name}
                                    fill
                                    className="object-cover"
                                    fallbackType="product"
                                />
                            </div>
                        ) : (
                            <div className="w-12 h-12 rounded-lg bg-slate-100 flex items-center justify-center">
                                <Package className="h-6 w-6 text-slate-400" />
                            </div>
                        )}
                        <div className="flex-1 min-w-0">
                            <p className="font-medium text-slate-900 text-sm truncate">{item.product_name}</p>
                            <p className="text-xs text-slate-500">£{item.current_price.toFixed(2)}</p>
                        </div>
                        <Button
                            size="sm"
                            onClick={() => handleQuickAdd(item)}
                            className="opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                            <ShoppingCart className="h-3 w-3 mr-1" />
                            Add
                        </Button>
                    </div>
                ))}
            </div>
        </div>
    );
}
