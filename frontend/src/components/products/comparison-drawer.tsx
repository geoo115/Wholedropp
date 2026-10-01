'use client';

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Product } from '@/lib/api';
import { ImageWithFallback } from '@/components/ui/image-with-fallback';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatGBP } from '@/lib/utils';
import { ShoppingCart, X, Check } from 'lucide-react';
import { useCart } from '@/context/cart-context';
import { useComparison } from '@/context/comparison-context';
import { toast } from 'sonner';

interface ComparisonDrawerProps {
    products: Product[];
    open: boolean;
    onClose: () => void;
}

export function ComparisonDrawer({ products, open, onClose }: ComparisonDrawerProps) {
    const { addToCart } = useCart();
    const { removeFromComparison } = useComparison();

    if (products.length === 0) return null;

    const specs = [
        { key: 'our_price', label: 'Price', format: (p: Product) => formatGBP(p.our_price) },
        { key: 'vendor_name', label: 'Vendor', format: (p: Product) => p.vendor_name || 'N/A' },
        { key: 'category_name', label: 'Category', format: (p: Product) => p.category_name || 'N/A' },
        { key: 'unit', label: 'Unit', format: (p: Product) => p.unit },
        { key: 'units_per_case', label: 'Units/Case', format: (p: Product) => p.units_per_case.toString() },
        { key: 'stock_quantity', label: 'Stock', format: (p: Product) => (p.stock_quantity || 0).toString() },
        { key: 'min_order_quantity', label: 'Min Order', format: (p: Product) => (p.min_order_quantity || 1).toString() },
        { key: 'savings', label: 'Savings', format: (p: Product) => p.savings ? formatGBP(p.savings) : 'N/A' },
    ];

    const handleAddToCart = (product: Product) => {
        addToCart(product);
        toast.success(`${product.name} added to cart!`);
    };

    const handleRemove = (productId: number) => {
        removeFromComparison(productId);
        if (products.length <= 1) {
            onClose();
        }
    };

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Compare Products</DialogTitle>
                </DialogHeader>

                <div className="overflow-x-auto">
                    <table className="w-full border-collapse">
                        <thead>
                            <tr className="border-b-2 border-slate-200">
                                <th className="p-4 text-left font-semibold text-slate-700 w-48">Specification</th>
                                {products.map(product => (
                                    <th key={product.id} className="p-4 text-center min-w-[200px]">
                                        <div className="space-y-3">
                                            <div className="relative w-32 h-32 mx-auto rounded-lg overflow-hidden bg-slate-100 border border-slate-200">
                                                <ImageWithFallback
                                                    src={product.image_url || ''}
                                                    alt={product.name}
                                                    fill
                                                    className="object-cover"
                                                    fallbackType="product"
                                                    fallbackText={product.name}
                                                />
                                                <button
                                                    onClick={() => handleRemove(product.id)}
                                                    className="absolute top-2 right-2 bg-white rounded-full p-1 shadow-md hover:bg-red-50 transition-colors"
                                                >
                                                    <X className="h-4 w-4 text-red-500" />
                                                </button>
                                            </div>
                                            <div>
                                                <h3 className="font-semibold text-sm text-slate-900 line-clamp-2">
                                                    {product.name}
                                                </h3>
                                                {product.sku && (
                                                    <p className="text-xs text-slate-500 mt-1">SKU: {product.sku}</p>
                                                )}
                                            </div>
                                            <Button
                                                size="sm"
                                                className="w-full"
                                                onClick={() => handleAddToCart(product)}
                                                disabled={(product.stock_quantity || 0) === 0}
                                            >
                                                <ShoppingCart className="h-4 w-4 mr-2" />
                                                Add to Cart
                                            </Button>
                                        </div>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {specs.map((spec, idx) => (
                                <tr key={spec.key} className={idx % 2 === 0 ? 'bg-slate-50' : 'bg-white'}>
                                    <td className="p-4 font-medium text-slate-700">{spec.label}</td>
                                    {products.map(product => {
                                        const value = spec.format(product);
                                        const allValues = products.map(p => spec.format(p));
                                        const isDifferent = allValues.some(v => v !== value);

                                        return (
                                            <td key={product.id} className="p-4 text-center">
                                                <span className={isDifferent ? 'font-semibold text-primary-600' : 'text-slate-600'}>
                                                    {value}
                                                </span>
                                            </td>
                                        );
                                    })}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="flex justify-end gap-2 pt-4 border-t">
                    <Button variant="outline" onClick={onClose}>
                        Close
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
