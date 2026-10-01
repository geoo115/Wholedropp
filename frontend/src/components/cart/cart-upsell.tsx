"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Sparkles, ChevronRight, ShoppingCart, Plus, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ImageWithFallback } from "@/components/ui/image-with-fallback";
import { formatGBP } from "@/lib/utils";
import { api, Product } from "@/lib/api";
import { useCart } from "@/context/cart-context";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface CartUpsellProps {
    cartTotal: number;
    currentVendorIds?: number[];
    className?: string;
}

/**
 * Cart Upsell Section
 * 
 * Shows product recommendations to increase cart value:
 * - "Frequently bought together"
 * - "You might also like"
 * - "Complete your order" suggestions
 */
export function CartUpsell({ cartTotal, currentVendorIds = [], className }: CartUpsellProps) {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const { addToCart } = useCart();
    const [addingId, setAddingId] = useState<number | null>(null);
    const [addedIds, setAddedIds] = useState<number[]>([]);

    useEffect(() => {
        async function fetchUpsells() {
            try {
                // Fetch popular/trending products
                const res = await api.getProducts({ page_size: 6 });
                if (res.success && res.data) {
                    setProducts(res.data.slice(0, 4));
                }
            } catch (error) {
                console.error("Failed to fetch upsells:", error);
            } finally {
                setLoading(false);
            }
        }
        fetchUpsells();
    }, []);

    const handleAddToCart = async (product: Product) => {
        setAddingId(product.id);
        try {
            await addToCart(product, product.min_order_quantity || 1);
            setAddedIds((prev) => [...prev, product.id]);
            toast.success(`${product.name} added to cart`);
            setTimeout(() => {
                setAddedIds((prev) => prev.filter((id) => id !== product.id));
            }, 2000);
        } catch {
            toast.error("Please log in to add items");
        } finally {
            setAddingId(null);
        }
    };

    if (loading || products.length === 0) return null;

    return (
        <section className={cn("bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6", className)}>
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-amber-500" />
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">You Might Also Like</h2>
                </div>
                <Link
                    href="/products"
                    className="text-sm text-primary-600 hover:underline flex items-center gap-1"
                >
                    View all <ChevronRight className="h-4 w-4" />
                </Link>
            </div>

            {/* Products Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {products.map((product) => (
                    <UpsellCard
                        key={product.id}
                        product={product}
                        isAdding={addingId === product.id}
                        isAdded={addedIds.includes(product.id)}
                        onAdd={() => handleAddToCart(product)}
                    />
                ))}
            </div>
        </section>
    );
}

interface UpsellCardProps {
    product: Product;
    isAdding: boolean;
    isAdded: boolean;
    onAdd: () => void;
}

function UpsellCard({ product, isAdding, isAdded, onAdd }: UpsellCardProps) {
    return (
        <div className="group bg-slate-50 dark:bg-slate-950 rounded-xl overflow-hidden hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors">
            <Link href={`/products/${product.id}`}>
                <div className="relative aspect-square bg-white dark:bg-slate-900">
                    <ImageWithFallback
                        src={product.image_url || "/placeholder.webp"}
                        alt={product.name}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                        fallbackType="product"
                    />
                </div>
            </Link>

            <div className="p-3">
                <Link href={`/products/${product.id}`}>
                    <h3 className="text-sm font-medium text-slate-900 dark:text-white line-clamp-2 hover:text-primary-600 dark:hover:text-primary-400 transition-colors mb-1">
                        {product.name}
                    </h3>
                </Link>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate mb-2">{product.vendor_name}</p>

                <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-primary-600">
                        {formatGBP(product.our_price)}
                    </span>
                    <button
                        onClick={onAdd}
                        disabled={isAdding || isAdded}
                        className={cn(
                            "p-2 rounded-full transition-colors",
                            isAdded
                                ? "bg-emerald-100 text-emerald-600"
                                : "bg-primary-100 text-primary-600 hover:bg-primary-200"
                        )}
                    >
                        {isAdded ? (
                            <Check className="h-4 w-4" />
                        ) : isAdding ? (
                            <span className="h-4 w-4 border-2 border-primary-600 border-t-transparent rounded-full animate-spin block" />
                        ) : (
                            <Plus className="h-4 w-4" />
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}

/**
 * Free Shipping Progress Bar
 */
interface FreeShippingProgressProps {
    cartTotal: number;
    threshold?: number;
    className?: string;
}

export function FreeShippingProgress({
    cartTotal,
    threshold = 150,
    className,
}: FreeShippingProgressProps) {
    const remaining = Math.max(0, threshold - cartTotal);
    const progress = Math.min((cartTotal / threshold) * 100, 100);
    const qualified = remaining === 0;

    return (
        <div className={cn("bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/30 dark:to-teal-950/30 rounded-xl p-4 border border-emerald-100 dark:border-emerald-900/50", className)}>
            <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    {qualified ? (
                        <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                            <Check className="h-4 w-4" />
                            Free shipping unlocked!
                        </span>
                    ) : (
                        <>Add <strong className="text-emerald-600 dark:text-emerald-400">{formatGBP(remaining)}</strong> for free shipping</>
                    )}
                </span>
                <span className="text-xs text-slate-500">Min: {formatGBP(threshold)}</span>
            </div>

            <div className="h-2 bg-white dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                    className={cn(
                        "h-full rounded-full transition-all duration-500",
                        qualified
                            ? "bg-gradient-to-r from-emerald-400 to-teal-400"
                            : "bg-gradient-to-r from-amber-400 to-orange-400"
                    )}
                    style={{ width: `${progress}%` }}
                />
            </div>
        </div>
    );
}
