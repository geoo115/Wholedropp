'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useCart } from '@/context/cart-context';
import { ShoppingCart, X, Trash2, ArrowRight, Package } from 'lucide-react';
import { CartSkeleton } from '@/components/skeletons/cart-skeleton';
import { ImageWithFallback } from '@/components/ui/image-with-fallback';
import { Button } from '@/components/ui/button';
import { formatGBP } from '@/lib/utils';
import { cn } from '@/lib/utils';

interface MiniCartProps {
    className?: string;
}

export function MiniCart({ className }: MiniCartProps) {
    const [isOpen, setIsOpen] = useState(false);
    const { items, subtotal, removeFromCart, totalItems, loading } = useCart();
    const dropdownRef = useRef<HTMLDivElement>(null);

    // Close on outside click
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen]);

    // Show max 3 items, then "X more" - filter out items without product
    const validItems = items.filter((item): item is typeof item & { product: NonNullable<typeof item.product> } => item.product !== undefined);
    const displayItems = validItems.slice(0, 3);
    const remainingCount = Math.max(0, validItems.length - 3);

    return (
        <div className={cn("relative", className)} ref={dropdownRef}>
            {/* Cart Icon Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                onMouseEnter={() => setIsOpen(true)}
                className="relative flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors group"
                aria-label="Shopping cart"
            >
                <div className="relative">
                    <ShoppingCart className="h-5 w-5 text-slate-700 dark:text-slate-300 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors" />

                    {/* Item Count Badge */}
                    {totalItems > 0 && (
                        <span className="absolute -top-2 -right-2 flex items-center justify-center w-5 h-5 text-xs font-bold text-white bg-primary-600 rounded-full border-2 border-white dark:border-slate-900">
                            {totalItems > 99 ? '99+' : totalItems}
                        </span>
                    )}
                </div>

                {/* Desktop: Show text */}
                <span className="hidden md:inline-block text-sm font-medium text-slate-700 dark:text-slate-300 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                    Cart
                </span>
            </button>

            {/* Dropdown */}
            {isOpen && (
                <div
                    className="absolute right-0 top-full mt-2 w-96 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 z-50 animate-in fade-in slide-in-from-top-2 duration-200"
                    onMouseLeave={() => setIsOpen(false)}
                >
                    {/* Header */}
                    <div className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-slate-800">
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <ShoppingCart className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                            Your Cart
                            {totalItems > 0 && (
                                <span className="ml-1 text-sm font-normal text-slate-500 dark:text-slate-400">
                                    ({totalItems} {totalItems === 1 ? 'item' : 'items'})
                                </span>
                            )}
                        </h3>
                        <button
                            onClick={() => setIsOpen(false)}
                            className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                            aria-label="Close cart"
                        >
                            <X className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                        </button>
                    </div>

                    {/* Cart Items or Empty State */}
                    {loading ? (
                        <div className="p-4">
                            <CartSkeleton />
                        </div>
                    ) : items.length === 0 ? (
                        <div className="p-8 text-center">
                            <div className="mb-4">
                                <div className="w-16 h-16 mx-auto bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center">
                                    <Package className="h-8 w-8 text-slate-300 dark:text-slate-600" />
                                </div>
                            </div>
                            <h4 className="font-semibold text-slate-900 dark:text-white mb-1">Your cart is empty</h4>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                                Add products to get started
                            </p>
                            <Link href="/products" onClick={() => setIsOpen(false)}>
                                <Button size="sm" className="w-full">
                                    Browse Products
                                </Button>
                            </Link>
                        </div>
                    ) : (
                        <>
                            {/* Items List */}
                            <div className="max-h-96 overflow-y-auto">
                                <div className="p-2 space-y-2">
                                    {displayItems.map((item) => (
                                        <div
                                            key={item.product!.id}
                                            className="flex gap-3 p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors group"
                                        >
                                            {/* Image */}
                                            <Link
                                                href={`/products/${item.product!.id}`}
                                                onClick={() => setIsOpen(false)}
                                                className="relative w-16 h-16 shrink-0 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800"
                                            >
                                                <ImageWithFallback
                                                    src={item.product!.image_url || '/placeholder.webp'}
                                                    alt={item.product!.name}
                                                    fill
                                                    className="object-cover"
                                                    fallbackType="product"
                                                />
                                            </Link>

                                            {/* Info */}
                                            <div className="flex-1 min-w-0">
                                                <Link
                                                    href={`/products/${item.product!.id}`}
                                                    onClick={() => setIsOpen(false)}
                                                    className="block"
                                                >
                                                    <h4 className="text-sm font-medium text-slate-900 dark:text-white line-clamp-2 hover:text-primary-600 dark:hover:text-primary-400 transition-colors">
                                                        {item.product!.name}
                                                    </h4>
                                                </Link>
                                                <div className="flex items-baseline gap-2 mt-1">
                                                    <span className="text-sm font-bold text-primary-600 dark:text-primary-400">
                                                        {formatGBP(item.product!.our_price)}
                                                    </span>
                                                    <span className="text-xs text-slate-500 dark:text-slate-400">
                                                        × {item.quantity}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Remove Button */}
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    removeFromCart(item.product!.id);
                                                }}
                                                className="opacity-0 group-hover:opacity-100 shrink-0 p-1.5 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all"
                                                aria-label="Remove item"
                                            >
                                                <Trash2 className="h-4 w-4 text-red-500 dark:text-red-400" />
                                            </button>
                                        </div>
                                    ))}

                                    {/* "X more items" indicator */}
                                    {remainingCount > 0 && (
                                        <div className="px-3 py-2 text-center">
                                            <Link
                                                href="/cart"
                                                onClick={() => setIsOpen(false)}
                                                className="text-sm text-primary-600 hover:text-primary-700 font-medium"
                                            >
                                                + {remainingCount} more {remainingCount === 1 ? 'item' : 'items'}
                                            </Link>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Footer */}
                            <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                                {/* Subtotal */}
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Subtotal:</span>
                                    <span className="text-lg font-bold text-slate-900 dark:text-white">{formatGBP(subtotal)}</span>
                                </div>

                                {/* CTAs */}
                                <div className="grid grid-cols-2 gap-2">
                                    <Link href="/cart" onClick={() => setIsOpen(false)}>
                                        <Button variant="outline" size="sm" className="w-full">
                                            View Cart
                                        </Button>
                                    </Link>
                                    <Link href="/checkout" onClick={() => setIsOpen(false)}>
                                        <Button size="sm" className="w-full">
                                            Checkout
                                            <ArrowRight className="h-4 w-4 ml-1" />
                                        </Button>
                                    </Link>
                                </div>

                                {/* Free Shipping Hint */}
                                <div className="text-center">
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        Free shipping on orders over <span className="font-semibold text-emerald-600 dark:text-emerald-400">{formatGBP(100)}</span>
                                    </p>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            )}
        </div>
    );
}

// Mobile variant - slide-in from side
export function MobileCartSlideIn() {
    const [isOpen, setIsOpen] = useState(false);
    const { items, subtotal, removeFromCart, totalItems } = useCart();

    return (
        <>
            {/* Trigger Button */}
            <button
                onClick={() => setIsOpen(true)}
                className="relative p-2"
                aria-label="Open cart"
            >
                <ShoppingCart className="h-6 w-6 text-slate-700" />
                {totalItems > 0 && (
                    <span className="absolute -top-1 -right-1 flex items-center justify-center w-5 h-5 text-xs font-bold text-white bg-primary-600 rounded-full">
                        {totalItems > 99 ? '99+' : totalItems}
                    </span>
                )}
            </button>

            {/* Overlay */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/30 z-50 animate-in fade-in duration-200"
                    onClick={() => setIsOpen(false)}
                />
            )}

            {/* Slide-in Panel */}
            <div className={cn(
                "fixed top-0 right-0 h-full w-full max-w-sm bg-white dark:bg-slate-900 shadow-2xl z-50 transform transition-transform duration-300",
                isOpen ? "translate-x-0" : "translate-x-full"
            )}>
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-800">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                        Cart ({totalItems})
                    </h2>
                    <button
                        onClick={() => setIsOpen(false)}
                        className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                    >
                        <X className="h-5 w-5 text-slate-700 dark:text-slate-300" />
                    </button>
                </div>

                {/* Content - same as desktop */}
                {items.length === 0 ? (
                    <div className="p-8 text-center">
                        <Package className="h-16 w-16 mx-auto mb-4 text-slate-300 dark:text-slate-600" />
                        <h3 className="font-semibold text-slate-900 dark:text-white mb-2">Your cart is empty</h3>
                        <Link href="/products" onClick={() => setIsOpen(false)}>
                            <Button className="w-full">Browse Products</Button>
                        </Link>
                    </div>
                ) : (
                    <>
                        <div className="flex-1 overflow-y-auto p-4 space-y-3">
                            {items.filter(item => item.product).map((item) => (
                                <div key={item.product!.id} className="flex gap-3 p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                                    <ImageWithFallback
                                        src={item.product!.image_url || '/placeholder.webp'}
                                        alt={item.product!.name}
                                        width={64}
                                        height={64}
                                        className="rounded-lg object-cover"
                                        fallbackType="product"
                                    />
                                    <div className="flex-1">
                                        <h4 className="text-sm font-medium text-slate-900 dark:text-white line-clamp-2">
                                            {item.product!.name}
                                        </h4>
                                        <div className="flex items-center justify-between mt-2">
                                            <span className="text-sm font-bold text-primary-600 dark:text-primary-400">
                                                {formatGBP(item.product!.our_price)} × {item.quantity}
                                            </span>
                                            <button
                                                onClick={() => removeFromCart(item.product!.id)}
                                                className="p-1 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                                            >
                                                <Trash2 className="h-4 w-4 text-red-500 dark:text-red-400" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                            <div className="flex justify-between text-lg font-bold text-slate-900 dark:text-white">
                                <span>Subtotal:</span>
                                <span>{formatGBP(subtotal)}</span>
                            </div>
                            <Link href="/checkout" onClick={() => setIsOpen(false)}>
                                <Button className="w-full" size="lg">
                                    Checkout
                                </Button>
                            </Link>
                        </div>
                    </>
                )}
            </div>
        </>
    );
}
