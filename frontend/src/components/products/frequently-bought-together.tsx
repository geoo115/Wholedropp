"use client";

import { useState } from "react";
import { Plus, Check, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatGBP } from "@/lib/utils";
import { ImageWithFallback } from "@/components/ui/image-with-fallback";
import { useCart } from "@/context/cart-context";
import { toast } from "sonner";

interface BundleProduct {
    id: number;
    name: string;
    price: number;
    image?: string;
}

interface FrequentlyBoughtTogetherProps {
    currentProductId: number;
    products?: BundleProduct[];
    onAddBundle?: (productIds: number[]) => void;
}

// Mock related products
const mockProducts: BundleProduct[] = [
    { id: 101, name: "Coffee Filters (500pk)", price: 24.99 },
    { id: 102, name: "Takeaway Cups 12oz (500)", price: 34.99 },
    { id: 103, name: "Sugar Sachets (1000)", price: 18.99 },
    { id: 104, name: "UHT Milk Portions (120)", price: 12.99 },
];

export function FrequentlyBoughtTogether({ currentProductId, products = mockProducts }: FrequentlyBoughtTogetherProps) {
    const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set(products.map(p => p.id)));
    const [adding, setAdding] = useState(false);

    const toggleProduct = (id: number) => {
        const newSet = new Set(selectedIds);
        if (newSet.has(id)) {
            newSet.delete(id);
        } else {
            newSet.add(id);
        }
        setSelectedIds(newSet);
    };

    const selectedProducts = products.filter(p => selectedIds.has(p.id));
    const bundleTotal = selectedProducts.reduce((sum, p) => sum + p.price, 0);
    const bundleDiscount = bundleTotal * 0.1; // 10% bundle discount
    const finalPrice = bundleTotal - bundleDiscount;

    const handleAddBundle = async () => {
        setAdding(true);
        // Simulate adding to cart
        await new Promise(resolve => setTimeout(resolve, 500));
        toast.success(`${selectedProducts.length} items added to cart`);
        setAdding(false);
    };

    if (products.length === 0) return null;

    return (
        <div className="bg-gradient-to-br from-primary-50 to-white rounded-2xl border border-primary-100 overflow-hidden">
            {/* Header */}
            <div className="px-6 py-4 bg-gradient-to-r from-primary-600 to-primary-700 text-white">
                <h3 className="font-bold text-lg">Frequently Bought Together</h3>
                <p className="text-primary-100 text-sm">Save 10% when you buy as a bundle</p>
            </div>

            {/* Products */}
            <div className="p-6">
                <div className="flex flex-wrap items-center gap-4 mb-6">
                    {products.map((product, index) => (
                        <div key={product.id} className="flex items-center">
                            {index > 0 && <Plus className="h-5 w-5 text-slate-300 mx-2" />}
                            <button
                                onClick={() => toggleProduct(product.id)}
                                className={`relative rounded-xl border-2 p-2 transition-all ${selectedIds.has(product.id)
                                        ? "border-primary-500 bg-white shadow-md"
                                        : "border-slate-200 bg-slate-50 opacity-60"
                                    }`}
                            >
                                <div className="w-16 h-16 relative rounded-lg overflow-hidden bg-white">
                                    <ImageWithFallback
                                        src={product.image}
                                        alt={product.name}
                                        fill
                                        className="object-cover"
                                        fallbackType="product"
                                        fallbackText={product.name}
                                    />
                                </div>
                                {selectedIds.has(product.id) && (
                                    <div className="absolute -top-1 -right-1 w-5 h-5 bg-primary-500 rounded-full flex items-center justify-center">
                                        <Check className="h-3 w-3 text-white" />
                                    </div>
                                )}
                            </button>
                        </div>
                    ))}
                </div>

                {/* Product List */}
                <div className="space-y-2 mb-6">
                    {products.map((product) => (
                        <label
                            key={product.id}
                            className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 cursor-pointer transition-colors"
                        >
                            <input
                                type="checkbox"
                                checked={selectedIds.has(product.id)}
                                onChange={() => toggleProduct(product.id)}
                                className="w-4 h-4 text-primary-600 rounded border-slate-300 focus:ring-primary-500"
                            />
                            <span className="flex-1 text-sm text-slate-700">{product.name}</span>
                            <span className="font-semibold text-slate-900">{formatGBP(product.price)}</span>
                        </label>
                    ))}
                </div>

                {/* Bundle Summary */}
                {selectedProducts.length > 0 && (
                    <div className="bg-white rounded-xl border border-slate-200 p-4 mb-4">
                        <div className="flex items-center justify-between text-sm mb-2">
                            <span className="text-slate-600">Subtotal ({selectedProducts.length} items)</span>
                            <span className="text-slate-400 line-through">{formatGBP(bundleTotal)}</span>
                        </div>
                        <div className="flex items-center justify-between text-sm mb-3">
                            <span className="text-emerald-600 font-medium">Bundle Discount (10%)</span>
                            <span className="text-emerald-600 font-medium">-{formatGBP(bundleDiscount)}</span>
                        </div>
                        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                            <span className="font-bold text-slate-900">Bundle Total</span>
                            <div className="text-right">
                                <span className="text-2xl font-bold text-primary-600">{formatGBP(finalPrice)}</span>
                                <Badge variant="success" className="ml-2">Save {formatGBP(bundleDiscount)}</Badge>
                            </div>
                        </div>
                    </div>
                )}

                {/* Add All Button */}
                <Button
                    className="w-full"
                    size="lg"
                    onClick={handleAddBundle}
                    disabled={selectedProducts.length === 0 || adding}
                >
                    <ShoppingCart className="h-5 w-5 mr-2" />
                    {adding ? "Adding..." : `Add ${selectedProducts.length} Items to Cart`}
                </Button>
            </div>
        </div>
    );
}
