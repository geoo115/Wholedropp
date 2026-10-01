"use client";

import Link from "next/link";
import { Bookmark, ShoppingCart, Trash2, Clock, ArrowRight, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ImageWithFallback } from "@/components/ui/image-with-fallback";
import { formatGBP } from "@/lib/utils";
import { useSaveForLater, SavedItem } from "@/context/save-for-later-context";
import { useCart } from "@/context/cart-context";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface SavedForLaterSectionProps {
    className?: string;
}

/**
 * Saved for Later Section
 * 
 * Displays items the user has saved from their cart for later purchase.
 * Shows on the cart page below the main cart items.
 */
export function SavedForLaterSection({ className }: SavedForLaterSectionProps) {
    const { items, removeItem, moveToCart } = useSaveForLater();
    const { addToCart } = useCart();

    if (items.length === 0) return null;

    const handleMoveToCart = async (item: SavedItem) => {
        try {
            await addToCart(item.product, item.product.min_order_quantity || 1);
            moveToCart(item.product.id);
            toast.success(`${item.product.name} moved to cart`);
        } catch {
            toast.error("Please log in to add items to cart");
        }
    };

    const handleRemove = (item: SavedItem) => {
        removeItem(item.product.id);
        toast.success("Item removed from saved list");
    };

    return (
        <section className={cn("bg-white rounded-xl border border-slate-200 p-6", className)}>
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                    <Bookmark className="h-5 w-5 text-primary-600" />
                    <h2 className="text-lg font-bold text-slate-900">Saved for Later</h2>
                    <span className="text-sm text-slate-500">({items.length} item{items.length !== 1 ? "s" : ""})</span>
                </div>
            </div>

            {/* Items Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {items.map((item) => (
                    <SavedItemCard
                        key={item.id}
                        item={item}
                        onMoveToCart={() => handleMoveToCart(item)}
                        onRemove={() => handleRemove(item)}
                    />
                ))}
            </div>
        </section>
    );
}

interface SavedItemCardProps {
    item: SavedItem;
    onMoveToCart: () => void;
    onRemove: () => void;
}

function SavedItemCard({ item, onMoveToCart, onRemove }: SavedItemCardProps) {
    const product = item.product;
    const savedDate = new Date(item.savedAt);
    const daysAgo = Math.floor((Date.now() - item.savedAt) / (1000 * 60 * 60 * 24));

    return (
        <div className="group bg-slate-50 rounded-xl p-4 hover:bg-slate-100 transition-colors">
            <div className="flex gap-4">
                {/* Image */}
                <Link href={`/products/${product.id}`} className="shrink-0">
                    <div className="relative w-20 h-20 rounded-lg overflow-hidden bg-white border border-slate-200">
                        <ImageWithFallback
                            src={product.image_url || "/placeholder.webp"}
                            alt={product.name}
                            fill
                            className="object-cover group-hover:scale-105 transition-transform"
                            fallbackType="product"
                        />
                    </div>
                </Link>

                {/* Info */}
                <div className="flex-1 min-w-0">
                    <Link href={`/products/${product.id}`}>
                        <h3 className="font-medium text-slate-900 text-sm line-clamp-2 hover:text-primary-600 transition-colors">
                            {product.name}
                        </h3>
                    </Link>
                    <p className="text-xs text-slate-500 mt-1 truncate">{product.vendor_name}</p>

                    <div className="flex items-baseline gap-2 mt-2">
                        <span className="text-lg font-bold text-primary-600">
                            {formatGBP(product.our_price)}
                        </span>
                        {product.benchmark_price > product.our_price && (
                            <span className="text-xs text-slate-400 line-through">
                                {formatGBP(product.benchmark_price)}
                            </span>
                        )}
                    </div>

                    <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {daysAgo === 0 ? "Saved today" : `Saved ${daysAgo} day${daysAgo !== 1 ? "s" : ""} ago`}
                    </p>
                </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2 mt-4">
                <Button
                    size="sm"
                    onClick={onMoveToCart}
                    className="flex-1"
                >
                    <ShoppingCart className="h-3.5 w-3.5 mr-1" />
                    Move to Cart
                </Button>
                <Button
                    size="sm"
                    variant="ghost"
                    onClick={onRemove}
                    className="text-slate-400 hover:text-red-500"
                >
                    <Trash2 className="h-4 w-4" />
                </Button>
            </div>
        </div>
    );
}

/**
 * Compact version for sidebar/mini cart
 */
export function SavedForLaterMini({ className }: { className?: string }) {
    const { items, itemCount } = useSaveForLater();

    if (itemCount === 0) return null;

    return (
        <div className={cn("p-4 bg-slate-50 rounded-xl", className)}>
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                    <Bookmark className="h-4 w-4 text-slate-400" />
                    <span className="text-sm font-medium text-slate-700">Saved for Later</span>
                    <span className="px-1.5 py-0.5 text-xs font-medium bg-slate-200 text-slate-600 rounded">
                        {itemCount}
                    </span>
                </div>
                <Link href="/cart" className="text-xs text-primary-600 hover:underline flex items-center gap-1">
                    View all <ArrowRight className="h-3 w-3" />
                </Link>
            </div>

            <div className="space-y-2">
                {items.slice(0, 3).map((item) => (
                    <Link
                        key={item.id}
                        href={`/products/${item.product.id}`}
                        className="flex items-center gap-3 p-2 bg-white rounded-lg hover:bg-slate-50 transition-colors"
                    >
                        <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-slate-100">
                            <ImageWithFallback
                                src={item.product.image_url || "/placeholder.webp"}
                                alt={item.product.name}
                                fill
                                className="object-cover"
                                fallbackType="product"
                            />
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-slate-900 truncate">{item.product.name}</p>
                            <p className="text-xs text-slate-500">{formatGBP(item.product.our_price)}</p>
                        </div>
                    </Link>
                ))}
            </div>

            {items.length > 3 && (
                <p className="text-xs text-slate-400 text-center mt-3">
                    +{items.length - 3} more saved
                </p>
            )}
        </div>
    );
}
