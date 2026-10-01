'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Clock, X, Eye, ChevronRight } from 'lucide-react';
import { Product } from '@/lib/api';
import { ProductCard } from '@/components/product-card';
import { formatGBP } from '@/lib/utils';
import { ImageWithFallback } from '@/components/ui/image-with-fallback';
import { cn } from '@/lib/utils';

// Local storage key
const RECENTLY_VIEWED_KEY = 'recently_viewed_products';
const MAX_ITEMS = 10;

export interface RecentProduct {
    id: number;
    name: string;
    price: number;
    image_url?: string;
    vendor_name?: string;
    viewedAt: number;
}

/**
 * Add a product to recently viewed list
 * Call this from product detail pages
 */
export function addToRecentlyViewed(product: { id: number; name: string; price: number; image_url?: string; vendor_name?: string }) {
    if (typeof window === 'undefined') return;

    try {
        const stored = localStorage.getItem(RECENTLY_VIEWED_KEY);
        let items: RecentProduct[] = stored ? JSON.parse(stored) : [];

        // Remove if already exists
        items = items.filter((item) => item.id !== product.id);

        // Add to front with timestamp
        items.unshift({
            ...product,
            viewedAt: Date.now(),
        });

        // Keep only MAX_ITEMS
        items = items.slice(0, MAX_ITEMS);

        localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(items));
    } catch (error) {
        console.error('Failed to save recently viewed:', error);
    }
}

/**
 * Get recently viewed products from localStorage
 */
export function getRecentlyViewed(): RecentProduct[] {
    if (typeof window === 'undefined') return [];

    try {
        const stored = localStorage.getItem(RECENTLY_VIEWED_KEY);
        return stored ? JSON.parse(stored) : [];
    } catch {
        return [];
    }
}

/**
 * Clear recently viewed history
 */
export function clearRecentlyViewed() {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(RECENTLY_VIEWED_KEY);
}

// Original component for backward compatibility (props-based)
interface RecentlyViewedProps {
    products: Product[];
}

export function RecentlyViewed({ products }: RecentlyViewedProps) {
    if (products.length === 0) return null;

    return (
        <section className="py-12 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Recently Viewed</h2>
                <Link
                    href="/products"
                    className="text-sm font-medium text-primary-600 hover:text-primary-700 flex items-center gap-1"
                >
                    View All
                    <ChevronRight className="h-4 w-4" />
                </Link>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {products.map((product, index) => (
                    <ProductCard
                        key={product.id}
                        product={product}
                        index={index}
                    />
                ))}
            </div>
        </section>
    );
}

/**
 * Recently Viewed Rail Component (localStorage-based)
 * 
 * Displays products the user has recently viewed.
 * - Horizontal scroll on mobile
 * - Shows up to 10 items
 * - Clear history option
 */
interface RecentlyViewedRailProps {
    className?: string;
    excludeProductId?: number;
    maxItems?: number;
    title?: string;
}

export function RecentlyViewedRail({
    className,
    excludeProductId,
    maxItems = 6,
    title = 'Recently Viewed',
}: RecentlyViewedRailProps) {
    const [items, setItems] = useState<RecentProduct[]>([]);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
        const products = getRecentlyViewed();
        const filtered = excludeProductId
            ? products.filter((p) => p.id !== excludeProductId)
            : products;
        setItems(filtered.slice(0, maxItems));
    }, [excludeProductId, maxItems]);

    // Don't render until mounted (avoid hydration mismatch)
    if (!mounted) return null;
    if (items.length === 0) return null;

    const handleClear = () => {
        clearRecentlyViewed();
        setItems([]);
    };

    return (
        <section className={cn('py-8', className)}>
            <div className="container-width">
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-2">
                        <Clock className="h-5 w-5 text-slate-400" />
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h2>
                        <span className="text-sm text-slate-500 dark:text-slate-500">
                            ({items.length} item{items.length !== 1 ? 's' : ''})
                        </span>
                    </div>
                    <button
                        onClick={handleClear}
                        className="text-sm text-slate-500 hover:text-slate-700 flex items-center gap-1 transition-colors"
                    >
                        <X className="h-4 w-4" />
                        Clear
                    </button>
                </div>

                {/* Scrollable Rail */}
                <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide -mx-4 px-4 sm:mx-0 sm:px-0">
                    {items.map((product) => (
                        <Link
                            key={product.id}
                            href={`/products/${product.id}`}
                            className="group flex-shrink-0 w-[180px] bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden hover:shadow-lg hover:-translate-y-1 transition-all duration-300"
                        >
                            {/* Image */}
                            <div className="relative aspect-square bg-slate-100 dark:bg-slate-800">
                                <ImageWithFallback
                                    src={product.image_url || '/placeholder.webp'}
                                    alt={product.name}
                                    fill
                                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                                    fallbackType="product"
                                />
                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                                    <Eye className="h-6 w-6 text-white drop-shadow-md" />
                                </div>
                            </div>

                            {/* Info */}
                            <div className="p-3">
                                <h3 className="text-sm font-semibold text-slate-900 dark:text-white line-clamp-2 mb-1 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                                    {product.name}
                                </h3>
                                {product.vendor_name && (
                                    <p className="text-xs text-slate-500 dark:text-slate-500 truncate mb-2">
                                        {product.vendor_name}
                                    </p>
                                )}
                                <p className="text-sm font-bold text-slate-900 dark:text-white">
                                    {formatGBP(product.price)}
                                </p>
                            </div>
                        </Link>
                    ))}
                </div>
            </div>
        </section>
    );
}
