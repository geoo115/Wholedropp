"use client";

import { Product } from "@/lib/api";
import { formatGBP } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ImageWithFallback } from "@/components/ui/image-with-fallback";
import { ShoppingCart, CheckCircle2, AlertTriangle, Package } from "lucide-react";
import { useState } from "react";
import { useCart } from "@/context/cart-context";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface WholesaleTableProps {
    products: Product[];
}

export function WholesaleTable({ products }: WholesaleTableProps) {
    const { addToCart } = useCart();
    const [quantities, setQuantities] = useState<Record<number, number>>({});
    const [addingState, setAddingState] = useState<Record<number, boolean>>({});

    const handleQuantityChange = (productId: number, val: string) => {
        const num = parseInt(val);
        if (!isNaN(num) && num >= 0) {
            setQuantities(prev => ({ ...prev, [productId]: num }));
        } else if (val === "") {
            setQuantities(prev => ({ ...prev, [productId]: 0 }));
        }
    };

    const handleAddToCart = async (product: Product) => {
        const qty = quantities[product.id] || product.min_order_quantity || 1;
        if (qty <= 0) return;

        setAddingState(prev => ({ ...prev, [product.id]: true }));
        try {
            await addToCart(product, qty);
            toast.success(`Added ${qty}x ${product.name}`);
            // Keep the entered quantity so the same line can be re-added quickly.
        } catch (err) {
            toast.error("Failed to add to cart");
        } finally {
            setTimeout(() => {
                setAddingState(prev => ({ ...prev, [product.id]: false }));
            }, 500);
        }
    };

    return (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 font-medium border-b border-slate-200 dark:border-slate-800">
                        <tr>
                            <th className="px-4 py-3 w-16">Image</th>
                            <th className="px-4 py-3">Product / SKU</th>
                            <th className="px-4 py-3 hidden md:table-cell">Vendor</th>
                            <th className="px-4 py-3 text-center w-24">Stock</th>
                            <th className="px-4 py-3 text-right">Price</th>
                            <th className="px-4 py-3 w-48 text-right">Order</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {products.map((product) => {
                            const stock = product.stock_quantity || 0;
                            const isLowStock = stock > 0 && stock < 20;
                            const isOutOfStock = stock <= 0;
                            const qty = quantities[product.id] ?? (product.min_order_quantity || 1);

                            return (
                                <tr key={product.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group">
                                    <td className="px-4 py-3">
                                        <div className="relative w-10 h-10 rounded-md overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                                            <ImageWithFallback
                                                src={product.image_url}
                                                alt={product.name}
                                                fill
                                                className="object-cover"
                                                sizes="40px"
                                                fallbackType="product"
                                            />
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <Link href={`/products/${product.id}`} className="font-medium text-slate-900 dark:text-white hover:text-primary-600 block line-clamp-1">
                                            {product.name}
                                        </Link>
                                        <div className="text-xs text-slate-500 font-mono mt-0.5">{product.sku}</div>
                                        {product.is_clearance && (
                                            <Badge variant="destructive" className="mt-1 text-[10px] h-4 px-1">Clearance</Badge>
                                        )}
                                    </td>
                                    <td className="px-4 py-3 hidden md:table-cell text-slate-600 dark:text-slate-400">
                                        <div className="flex items-center gap-1.5">
                                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
                                            {product.vendor_name}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-center">
                                        {isOutOfStock ? (
                                            <Badge variant="outline" className="text-slate-400 border-slate-200">Out of Stock</Badge>
                                        ) : (
                                            <div className={cn("inline-flex flex-col items-center", isLowStock && "text-amber-600 font-medium")}>
                                                <span>{stock}</span>
                                                {isLowStock && <span className="text-[10px]">Low</span>}
                                            </div>
                                        )}
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <div className="font-bold text-slate-900 dark:text-white">
                                            {formatGBP(product.our_price)}
                                        </div>
                                        {product.units_per_case > 1 && (
                                            <div className="text-xs text-slate-500">
                                                Pack of {product.units_per_case}
                                            </div>
                                        )}
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center justify-end gap-2">
                                            <Input
                                                type="number"
                                                min={product.min_order_quantity || 1}
                                                max={stock}
                                                value={qty}
                                                onChange={(e) => handleQuantityChange(product.id, e.target.value)}
                                                className="w-16 h-8 text-right px-2"
                                                disabled={isOutOfStock}
                                            />
                                            <Button
                                                size="sm"
                                                disabled={isOutOfStock || addingState[product.id]}
                                                onClick={() => handleAddToCart(product)}
                                                className={cn("h-8 w-8 p-0", addingState[product.id] && "bg-emerald-600 text-white")}
                                                variant={addingState[product.id] ? undefined : "outline"}
                                            >
                                                {addingState[product.id] ? <CheckCircle2 className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
                                            </Button>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
