"use client";

import Link from "next/link";
import { Product } from "@/lib/api";
import { formatGBP } from "@/lib/utils";
import { ImageWithFallback } from "@/components/ui/image-with-fallback";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Star, Store, ShoppingCart, Check, Heart, Eye } from "lucide-react";
import { useCart } from "@/context/cart-context";
import { useWishlist } from "@/context/wishlist-context";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type { ViewMode } from "./view-toggle";
import { motion, AnimatePresence } from "framer-motion";

interface ProductCardProps {
    product: Product;
    viewMode?: ViewMode;
    index?: number;
    onQuickView?: (product: Product) => void;
}

/**
 * Enhanced Product Card
 * 
 * Supports multiple view modes:
 * - grid: Standard card layout
 * - list: Horizontal layout with more details
 * - compact: Minimal horizontal layout
 */
export function EnhancedProductCard({ product, viewMode = "grid", index = 0, onQuickView }: ProductCardProps) {
    const { addToCart } = useCart();
    const { isInWishlist, toggleWishlist } = useWishlist();
    const [isAdding, setIsAdding] = useState(false);
    const [added, setAdded] = useState(false);

    const handleAddToCart = async (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsAdding(true);
        try {
            await addToCart(product, product.min_group_qty || product.min_order_quantity || 1);
            setAdded(true);
            toast.success(`${product.name} added to cart`);
            setTimeout(() => setAdded(false), 2000);
        } catch {
            toast.error("Please log in to add items to cart");
        } finally {
            setIsAdding(false);
        }
    };

    const handleWishlist = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        toggleWishlist(product.id);
        toast.success(isInWishlist(product.id) ? "Removed from wishlist" : "Added to wishlist");
    };

    const handleQuickView = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (onQuickView) {
            onQuickView(product);
        }
    };

    const savingsPercent = product.benchmark_price > 0
        ? Math.round(((product.benchmark_price - product.our_price) / product.benchmark_price) * 100)
        : 0;

    if (viewMode === "list") {
        return (
            <Link
                href={`/products/${product.id}`}
                className="group flex items-center gap-4 p-4 bg-white rounded-xl border border-slate-200 hover:shadow-lg hover:border-primary-200 transition-all duration-300"
                style={{ animationDelay: `${index * 50}ms` }}
            >
                {/* Image */}
                <div className="relative w-28 h-28 shrink-0 rounded-lg overflow-hidden bg-slate-100">
                    <ImageWithFallback
                        src={product.image_url || "/placeholder.webp"}
                        alt={product.name}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                        fallbackType="product"
                    />
                    {savingsPercent > 0 && (
                        <Badge variant="danger" className="absolute top-2 left-2 text-xs">
                            -{savingsPercent}%
                        </Badge>
                    )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4 mb-2">
                        <div>
                            <h3 className="font-semibold text-slate-900 group-hover:text-primary-600 transition-colors line-clamp-2">
                                {product.name}
                            </h3>
                            <div className="flex items-center gap-2 mt-1 text-sm text-slate-500">
                                <Store className="h-3.5 w-3.5" />
                                <span>{product.vendor_name}</span>
                                {product.category_name && (
                                    <>
                                        <span className="text-slate-300">•</span>
                                        <span>{product.category_name}</span>
                                    </>
                                )}
                            </div>
                        </div>
                        <button
                            onClick={handleWishlist}
                            className="p-2 rounded-full hover:bg-slate-100 transition-colors"
                        >
                            <Heart
                                className={cn(
                                    "h-5 w-5 transition-colors",
                                    isInWishlist(product.id)
                                        ? "fill-red-500 text-red-500"
                                        : "text-slate-400 hover:text-red-400"
                                )}
                            />
                        </button>
                    </div>

                    {product.description && (
                        <p className="text-sm text-slate-500 line-clamp-2 mb-3">
                            {product.description}
                        </p>
                    )}

                    <div className="flex items-center justify-between">
                        <div className="flex items-baseline gap-2">
                            <span className="text-xl font-bold text-primary-600">
                                {formatGBP(product.our_price)}
                            </span>
                            {product.benchmark_price > product.our_price && (
                                <span className="text-sm text-slate-400 line-through">
                                    {formatGBP(product.benchmark_price)}
                                </span>
                            )}
                            <span className="text-xs text-slate-500">/{product.unit}</span>
                        </div>

                        <Button
                            onClick={handleAddToCart}
                            disabled={isAdding || added}
                            size="sm"
                            className={cn("transition-all duration-300 min-w-[120px]", added && "bg-emerald-600 hover:bg-emerald-600 ring-4 ring-emerald-100")}
                        >
                            <AnimatePresence mode="wait" initial={false}>
                                {added ? (
                                    <motion.span
                                        key="added"
                                        initial={{ scale: 0.5, opacity: 0 }}
                                        animate={{ scale: 1, opacity: 1 }}
                                        exit={{ scale: 0.5, opacity: 0 }}
                                        className="flex items-center justify-center font-bold"
                                    >
                                        <Check className="h-4 w-4 mr-2" />
                                        Added
                                    </motion.span>
                                ) : isAdding ? (
                                    <motion.span
                                        key="loading"
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        className="flex items-center justify-center"
                                    >
                                        <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    </motion.span>
                                ) : (
                                    <motion.span
                                        key="default"
                                        initial={{ scale: 0.5, opacity: 0 }}
                                        animate={{ scale: 1, opacity: 1 }}
                                        exit={{ scale: 0.5, opacity: 0 }}
                                        className="flex items-center justify-center"
                                    >
                                        <ShoppingCart className="h-4 w-4 mr-2" />
                                        Add to Cart
                                    </motion.span>
                                )}
                            </AnimatePresence>
                        </Button>
                    </div>
                </div>
            </Link>
        );
    }

    if (viewMode === "compact") {
        return (
            <Link
                href={`/products/${product.id}`}
                className="group flex items-center gap-3 p-3 bg-white rounded-lg border border-slate-200 hover:bg-slate-50 transition-all"
            >
                <div className="relative w-12 h-12 shrink-0 rounded-lg overflow-hidden bg-slate-100">
                    <ImageWithFallback
                        src={product.image_url || "/placeholder.webp"}
                        alt={product.name}
                        fill
                        className="object-cover"
                        fallbackType="product"
                    />
                </div>
                <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-medium text-slate-900 truncate group-hover:text-primary-600">
                        {product.name}
                    </h3>
                    <p className="text-xs text-slate-500 truncate">{product.vendor_name}</p>
                </div>
                <span className="text-sm font-bold text-primary-600 shrink-0">
                    {formatGBP(product.our_price)}
                </span>
            </Link>
        );
    }

    // Mock social proof data
    const purchasedToday = product.id % 7 + 3; // Random 3-9
    const rating = 4.2 + (product.id % 8) / 10; // 4.2-4.9
    const inStock = product.id % 5 !== 0; // 80% in stock
    const isPopular = product.id % 3 === 0;

    // Default: Grid view
    return (
        <Link
            href={`/products/${product.id}`}
            className="group block bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden hover:shadow-premium-lg hover:shadow-primary-500/10 hover:border-primary-300 dark:hover:border-primary-600 hover:-translate-y-1.5 active:scale-[0.98] transition-all duration-500 relative animate-fade-in-up"
            style={{ animationDelay: `${index * 50}ms` }}
        >
            {/* Glow effect on hover */}
            <div className="absolute -inset-px bg-gradient-to-r from-primary-500/0 via-primary-500/10 to-cyan-500/0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-xl -z-10" />

            {/* Image Container */}
            <div className="relative aspect-square bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-700 dark:to-slate-800 overflow-hidden">
                <ImageWithFallback
                    src={product.image_url || "/placeholder.webp"}
                    alt={product.name}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                    fallbackType="product"
                />

                {/* Badges Container */}
                <div className="absolute top-3 left-3 flex flex-col gap-2 z-10">
                    {savingsPercent > 0 && (
                        <Badge variant="danger" className="text-xs font-bold shadow-lg backdrop-blur-sm bg-gradient-to-r from-red-600 to-rose-500">
                            -{savingsPercent}% OFF
                        </Badge>
                    )}
                    {isPopular && (
                        <Badge className="text-xs font-bold bg-gradient-to-r from-amber-500 to-orange-500 text-white border-0 shadow-lg">
                            🔥 Popular
                        </Badge>
                    )}
                    {!inStock && (
                        <Badge variant="secondary" className="text-xs font-semibold">
                            Low Stock
                        </Badge>
                    )}
                </div>

                {/* Wishlist Button */}
                <button
                    onClick={handleWishlist}
                    className="absolute top-3 right-3 p-2 bg-white/90 backdrop-blur-sm rounded-full shadow-sm hover:bg-white transition-all opacity-0 group-hover:opacity-100"
                >
                    <Heart
                        className={cn(
                            "h-4 w-4",
                            isInWishlist(product.id) ? "fill-red-500 text-red-500" : "text-slate-400"
                        )}
                    />
                </button>

                {/* Quick View Button */}
                {onQuickView && (
                    <button
                        onClick={handleQuickView}
                        className="absolute top-3 right-14 p-2 bg-white/90 backdrop-blur-sm rounded-full shadow-sm hover:bg-white transition-all opacity-0 group-hover:opacity-100"
                        aria-label="Quick view"
                    >
                        <Eye className="h-4 w-4 text-slate-700" />
                    </button>
                )}

                {/* Quick Add Button */}
                <div className="absolute bottom-3 inset-x-3 opacity-0 group-hover:opacity-100 transition-all translate-y-2 group-hover:translate-y-0">
                    <Button
                        onClick={handleAddToCart}
                        disabled={isAdding || added}
                        className={cn("w-full transition-all duration-300", added && "bg-emerald-600 hover:bg-emerald-600 ring-4 ring-emerald-100")}
                        size="sm"
                    >
                        <AnimatePresence mode="wait" initial={false}>
                            {added ? (
                                <motion.span
                                    key="added"
                                    initial={{ scale: 0.5, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    exit={{ scale: 0.5, opacity: 0 }}
                                    className="flex items-center justify-center font-bold"
                                >
                                    <Check className="h-4 w-4 mr-2" />
                                    Added
                                </motion.span>
                            ) : isAdding ? (
                                <motion.span
                                    key="loading"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="flex items-center justify-center"
                                >
                                    <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                </motion.span>
                            ) : (
                                <motion.span
                                    key="default"
                                    initial={{ scale: 0.5, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    exit={{ scale: 0.5, opacity: 0 }}
                                    className="flex items-center justify-center"
                                >
                                    <ShoppingCart className="h-4 w-4 mr-2" />
                                    Quick Add
                                </motion.span>
                            )}
                        </AnimatePresence>
                    </Button>
                </div>
            </div>

            {/* Info */}
            <div className="p-4 dark:bg-slate-800">
                <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                        <Store className="h-3.5 w-3.5" />
                        <span className="truncate">{product.vendor_name}</span>
                    </div>
                    {/* Rating Badge */}
                    <div className="flex items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-400">
                        <Star className="h-3 w-3 fill-current" />
                        <span>{rating.toFixed(1)}</span>
                    </div>
                </div>

                <h3 className="font-semibold text-slate-900 dark:text-white line-clamp-2 min-h-[2.5rem] group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                    {product.name}
                </h3>

                <div className="flex items-baseline gap-2 mt-3">
                    <span className="text-lg font-bold text-primary-600">
                        {formatGBP(product.our_price)}
                    </span>
                    {product.benchmark_price > product.our_price && (
                        <span className="text-sm text-slate-400 line-through">
                            {formatGBP(product.benchmark_price)}
                        </span>
                    )}
                </div>

                <div className="flex items-center justify-between mt-2">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        per {product.unit} • Min: {product.min_group_qty || product.min_order_quantity || 1}
                    </p>
                    {/* Social Proof */}
                    <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                        {purchasedToday} sold today
                    </p>
                </div>
            </div>
        </Link>
    );
}
