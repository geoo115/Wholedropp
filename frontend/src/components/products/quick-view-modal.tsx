'use client';

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Product } from '@/lib/api';
import { ImageWithFallback } from '@/components/ui/image-with-fallback';
import { ShoppingCart, Heart, Share2, Package, Check, TrendingDown, Truck, Shield, CheckCircle2 } from 'lucide-react';
import { formatGBP } from '@/lib/utils';
import { useCart } from '@/context/cart-context';
import { useWishlist } from '@/context/wishlist-context';
import { toast } from 'sonner';
import { useState } from 'react';
import Link from 'next/link';

interface QuickViewModalProps {
    product: Product | null;
    open: boolean;
    onClose: () => void;
}

export function QuickViewModal({ product, open, onClose }: QuickViewModalProps) {
    const { addToCart } = useCart();
    const { isInWishlist, toggleWishlist } = useWishlist();
    const [isAdded, setIsAdded] = useState(false);
    const [quantity, setQuantity] = useState(1);

    if (!product) return null;

    const handleAddToCart = () => {
        addToCart(product, quantity);
        setIsAdded(true);
        toast.success(`${quantity}x ${product.name} added to cart!`);
        setTimeout(() => setIsAdded(false), 2000);
    };

    const handleWishlist = () => {
        toggleWishlist(product.id);
        toast.success(
            isInWishlist(product.id)
                ? 'Removed from wishlist'
                : 'Added to wishlist'
        );
    };

    const handleShare = async () => {
        if (navigator.share) {
            try {
                await navigator.share({
                    title: product.name,
                    text: product.description,
                    url: window.location.href
                });
            } catch (error) {
                console.error('Share failed:', error);
            }
        } else {
            navigator.clipboard.writeText(window.location.href);
            toast.success('Link copied to clipboard!');
        }
    };

    const stock = product.stock_quantity || 0;
    const inStock = stock > 0;
    const hasDiscount = product.benchmark_price && product.our_price < product.benchmark_price;
    const discountPercent = hasDiscount
        ? Math.round(((product.benchmark_price - product.our_price) / product.benchmark_price) * 100)
        : 0;

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto p-0 bg-white">
                <DialogHeader className="sr-only">
                    <DialogTitle>Product Details - {product.name}</DialogTitle>
                </DialogHeader>

                <div className="grid md:grid-cols-2 gap-0">
                    {/* Left: Image Section */}
                    <div className="relative bg-gradient-to-br from-slate-50 to-slate-100 p-6">
                        <div className="relative aspect-square rounded-2xl overflow-hidden bg-white shadow-inner">
                            <ImageWithFallback
                                src={product.image_url || ''}
                                alt={product.name}
                                fill
                                className="object-cover"
                                fallbackType="product"
                                fallbackText={product.name}
                            />

                            {/* Stock Badge */}
                            <div className="absolute top-4 left-4 z-10">
                                {stock === 0 ? (
                                    <Badge variant="danger" className="shadow-lg font-bold">Out of Stock</Badge>
                                ) : stock < 10 ? (
                                    <Badge variant="warning" className="shadow-lg font-bold bg-amber-500 text-white border-0">
                                        Only {stock} left
                                    </Badge>
                                ) : (
                                    <Badge className="shadow-lg font-bold bg-emerald-500 text-white border-0">
                                        <span className="flex items-center gap-1">
                                            <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                                            In Stock
                                        </span>
                                    </Badge>
                                )}
                            </div>

                            {/* Discount Badge */}
                            {hasDiscount && discountPercent >= 5 && (
                                <div className="absolute top-4 right-4 z-10">
                                    <Badge className="bg-gradient-to-r from-red-500 to-rose-600 text-white shadow-lg border-0 font-bold">
                                        <TrendingDown className="h-3 w-3 mr-1" />
                                        {discountPercent}% OFF
                                    </Badge>
                                </div>
                            )}
                        </div>

                        {/* Trust Badges */}
                        <div className="flex justify-center gap-4 mt-4">
                            <div className="flex items-center gap-1.5 text-xs text-slate-600">
                                <Shield className="h-4 w-4 text-emerald-500" />
                                <span>Verified Supplier</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-xs text-slate-600">
                                <Truck className="h-4 w-4 text-blue-500" />
                                <span>Next-Day Delivery</span>
                            </div>
                        </div>
                    </div>

                    {/* Right: Details Section */}
                    <div className="p-8 space-y-6 bg-white">
                        {/* Vendor & Category */}
                        <div className="flex flex-wrap items-center gap-2">
                            <Link
                                href={`/products?vendor=${product.vendor_id}`}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary-50 text-primary-700 rounded-full text-sm font-semibold hover:bg-primary-100 transition-colors"
                                onClick={onClose}
                            >
                                {product.vendor_name}
                                <CheckCircle2 className="h-3.5 w-3.5 text-primary-500" />
                            </Link>
                            {product.category_name && (
                                <Badge variant="outline" className="text-sm">{product.category_name}</Badge>
                            )}
                        </div>

                        {/* Product Title */}
                        <div>
                            <h2 className="text-2xl font-black text-slate-900 mb-2 leading-tight">
                                {product.name}
                            </h2>
                            {product.sku && (
                                <p className="text-sm text-slate-500 font-medium">SKU: {product.sku}</p>
                            )}
                        </div>

                        {/* Price Section */}
                        <div className="bg-slate-50 rounded-2xl p-5">
                            <div className="flex items-baseline gap-3 mb-1">
                                <span className="text-3xl font-black text-slate-900">
                                    {formatGBP(product.our_price)}
                                </span>
                                {hasDiscount && (
                                    <span className="text-lg text-slate-400 line-through font-medium">
                                        {formatGBP(product.benchmark_price)}
                                    </span>
                                )}
                            </div>
                            <span className="text-sm text-slate-600">
                                per {product.unit?.toLowerCase() || 'unit'}
                            </span>

                            {hasDiscount && (
                                <div className="flex items-center gap-2 mt-3 text-emerald-600">
                                    <Check className="h-5 w-5" />
                                    <span className="font-bold">
                                        You save {formatGBP(product.benchmark_price - product.our_price)} ({discountPercent}%)
                                    </span>
                                </div>
                            )}
                        </div>

                        {/* Description */}
                        {product.description && (
                            <div>
                                <h3 className="font-bold text-slate-900 mb-2">Description</h3>
                                <p className="text-slate-600 leading-relaxed text-sm">
                                    {product.description}
                                </p>
                            </div>
                        )}

                        {/* Specifications */}
                        <div className="border-t border-slate-100 pt-5">
                            <h3 className="font-bold text-slate-900 mb-4">Specifications</h3>
                            <dl className="grid grid-cols-2 gap-4 text-sm">
                                <div className="bg-slate-50 rounded-xl p-3">
                                    <dt className="text-slate-500 text-xs uppercase tracking-wide mb-1">Unit</dt>
                                    <dd className="font-bold text-slate-900">{product.unit || 'Each'}</dd>
                                </div>
                                <div className="bg-slate-50 rounded-xl p-3">
                                    <dt className="text-slate-500 text-xs uppercase tracking-wide mb-1">Case Size</dt>
                                    <dd className="font-bold text-slate-900">{product.units_per_case || '—'}</dd>
                                </div>
                                {product.min_order_quantity && product.min_order_quantity > 1 && (
                                    <div className="bg-slate-50 rounded-xl p-3">
                                        <dt className="text-slate-500 text-xs uppercase tracking-wide mb-1">Min Order</dt>
                                        <dd className="font-bold text-slate-900">{product.min_order_quantity} units</dd>
                                    </div>
                                )}
                                {product.ean_barcode && (
                                    <div className="bg-slate-50 rounded-xl p-3">
                                        <dt className="text-slate-500 text-xs uppercase tracking-wide mb-1">EAN</dt>
                                        <dd className="font-bold text-slate-900 text-xs">{product.ean_barcode}</dd>
                                    </div>
                                )}
                            </dl>
                        </div>

                        {/* Quantity Selector */}
                        <div className="flex items-center gap-4">
                            <span className="text-sm font-medium text-slate-600">Quantity:</span>
                            <div className="flex items-center gap-2 border border-slate-200 rounded-xl overflow-hidden">
                                <button
                                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                                    className="w-10 h-10 flex items-center justify-center text-slate-600 hover:bg-slate-100 transition-colors font-bold"
                                >
                                    −
                                </button>
                                <span className="w-12 text-center font-bold text-slate-900">{quantity}</span>
                                <button
                                    onClick={() => setQuantity(quantity + 1)}
                                    className="w-10 h-10 flex items-center justify-center text-slate-600 hover:bg-slate-100 transition-colors font-bold"
                                >
                                    +
                                </button>
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex gap-3 pt-2">
                            <Button
                                className={`flex-1 h-12 font-bold text-base shadow-lg hover:shadow-xl transition-all ${isAdded
                                        ? 'bg-gradient-to-r from-emerald-500 to-green-600'
                                        : 'bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800'
                                    }`}
                                onClick={handleAddToCart}
                                disabled={!inStock || isAdded}
                            >
                                {isAdded ? (
                                    <>
                                        <Check className="h-5 w-5 mr-2" />
                                        Added to Cart
                                    </>
                                ) : (
                                    <>
                                        <ShoppingCart className="h-5 w-5 mr-2" />
                                        Add to Cart
                                    </>
                                )}
                            </Button>

                            <Button
                                variant="outline"
                                size="lg"
                                className="h-12 w-12 p-0 border-2 hover:border-red-200 hover:bg-red-50"
                                onClick={handleWishlist}
                            >
                                <Heart
                                    className={`h-5 w-5 transition-all ${isInWishlist(product.id)
                                        ? 'fill-red-500 text-red-500 scale-110'
                                        : 'text-slate-600'
                                        }`}
                                />
                            </Button>

                            <Button
                                variant="outline"
                                size="lg"
                                className="h-12 w-12 p-0 border-2 hover:border-blue-200 hover:bg-blue-50"
                                onClick={handleShare}
                            >
                                <Share2 className="h-5 w-5 text-slate-600" />
                            </Button>
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
