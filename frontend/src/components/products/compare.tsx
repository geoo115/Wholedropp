"use client";

import { useState, useEffect, createContext, useContext, ReactNode } from "react";
import {
    Scale,
    Plus,
    X,
    Check,
    ShoppingCart,
    Trash2,
    Package,
    ArrowRight
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useCart } from "@/context/cart-context";
import { formatGBP } from "@/lib/utils";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import Link from "next/link";

// Types
interface CompareProduct {
    id: number;
    name: string;
    image_url?: string;
    our_price: number;
    benchmark_price?: number;
    unit_size?: string;
    vendor_name?: string;
    vendor_id?: number;
    category?: string;
    min_order_qty?: number;
    stock_qty?: number;
    rating?: number;
}

interface CompareContextType {
    products: CompareProduct[];
    addToCompare: (product: CompareProduct) => void;
    removeFromCompare: (productId: number) => void;
    clearCompare: () => void;
    isInCompare: (productId: number) => boolean;
    canAdd: boolean;
}

const MAX_COMPARE = 4;

// Context
const CompareContext = createContext<CompareContextType | undefined>(undefined);

export function CompareProvider({ children }: { children: ReactNode }) {
    const [products, setProducts] = useState<CompareProduct[]>([]);

    const addToCompare = (product: CompareProduct) => {
        if (products.length >= MAX_COMPARE) {
            toast.error(`Maximum ${MAX_COMPARE} products for comparison`);
            return;
        }
        if (products.some(p => p.id === product.id)) {
            toast.error("Product already in comparison");
            return;
        }
        setProducts(prev => [...prev, product]);
        toast.success("Added to comparison");
    };

    const removeFromCompare = (productId: number) => {
        setProducts(prev => prev.filter(p => p.id !== productId));
    };

    const clearCompare = () => {
        setProducts([]);
    };

    const isInCompare = (productId: number) => {
        return products.some(p => p.id === productId);
    };

    return (
        <CompareContext.Provider value={{
            products,
            addToCompare,
            removeFromCompare,
            clearCompare,
            isInCompare,
            canAdd: products.length < MAX_COMPARE,
        }}>
            {children}
        </CompareContext.Provider>
    );
}

export function useCompare() {
    const context = useContext(CompareContext);
    if (!context) {
        throw new Error("useCompare must be used within CompareProvider");
    }
    return context;
}

// Add to Compare Button
interface AddToCompareButtonProps {
    product: CompareProduct;
    variant?: "icon" | "button";
    className?: string;
}

export function AddToCompareButton({ product, variant = "icon", className }: AddToCompareButtonProps) {
    const { addToCompare, removeFromCompare, isInCompare, canAdd } = useCompare();
    const inCompare = isInCompare(product.id);

    const handleClick = () => {
        if (inCompare) {
            removeFromCompare(product.id);
        } else {
            addToCompare(product);
        }
    };

    if (variant === "icon") {
        return (
            <Button
                variant={inCompare ? "primary" : "ghost"}
                size="sm"
                onClick={handleClick}
                disabled={!canAdd && !inCompare}
                className={cn("h-8 w-8 p-0", className)}
                title={inCompare ? "Remove from compare" : "Add to compare"}
            >
                <Scale className="h-4 w-4" />
            </Button>
        );
    }

    return (
        <Button
            variant={inCompare ? "outline" : "secondary"}
            size="sm"
            onClick={handleClick}
            disabled={!canAdd && !inCompare}
            className={cn(
                inCompare && "border-primary-500 text-primary-600",
                className
            )}
        >
            {inCompare ? (
                <>
                    <Check className="h-4 w-4 mr-1" />
                    In Compare
                </>
            ) : (
                <>
                    <Scale className="h-4 w-4 mr-1" />
                    Compare
                </>
            )}
        </Button>
    );
}

// Floating Compare Bar
export function CompareBar() {
    const { products, clearCompare } = useCompare();

    if (products.length === 0) return null;

    return (
        <div className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-slate-200 shadow-lg p-4">
            <div className="container-width flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                        <Scale className="h-5 w-5 text-primary-600" />
                        <span className="font-semibold text-slate-900">
                            Compare ({products.length}/{MAX_COMPARE})
                        </span>
                    </div>

                    <div className="flex items-center gap-2">
                        {products.map((p) => (
                            <div
                                key={p.id}
                                className="relative w-12 h-12 rounded-lg bg-slate-100 border-2 border-white shadow-sm overflow-hidden"
                            >
                                {p.image_url ? (
                                    <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center">
                                        <Package className="h-5 w-5 text-slate-400" />
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <Button variant="ghost" size="sm" onClick={clearCompare}>
                        Clear
                    </Button>
                    <Link href="/compare">
                        <Button disabled={products.length < 2}>
                            Compare Now
                            <ArrowRight className="h-4 w-4 ml-2" />
                        </Button>
                    </Link>
                </div>
            </div>
        </div>
    );
}

// Full Comparison Table
export function CompareTable({ className }: { className?: string }) {
    const { products, removeFromCompare, clearCompare } = useCompare();
    const { addToCart } = useCart();

    if (products.length === 0) {
        return (
            <Card className={cn("text-center py-16", className)}>
                <CardContent>
                    <Scale className="h-16 w-16 mx-auto text-slate-300 mb-4" />
                    <h2 className="text-xl font-semibold text-slate-900 mb-2">
                        No products to compare
                    </h2>
                    <p className="text-slate-500 mb-6">
                        Add products to compare them side by side
                    </p>
                    <Link href="/products">
                        <Button>Browse Products</Button>
                    </Link>
                </CardContent>
            </Card>
        );
    }

    // Find best values for highlighting
    const lowestPrice = Math.min(...products.map(p => p.our_price));
    const highestRating = Math.max(...products.map(p => p.rating || 0));

    interface CompareRow {
        label: string;
        key: string;
        format: (v: any) => ReactNode;
        highlight?: (v: any) => boolean;
    }

    const rows: CompareRow[] = [
        { label: "Price", key: "our_price", format: (v: number) => formatGBP(v), highlight: (v: number) => v === lowestPrice },
        { label: "Booker Price", key: "benchmark_price", format: (v: number) => v ? formatGBP(v) : "N/A" },
        { label: "Unit Size", key: "unit_size", format: (v: string) => v || "N/A" },
        { label: "Vendor", key: "vendor_name", format: (v: string) => v || "Unknown" },
        { label: "Min Order", key: "min_order_qty", format: (v: number) => v || 1 },
        { label: "Stock", key: "stock_qty", format: (v: number) => v ?? "In Stock" },
        { label: "Rating", key: "rating", format: (v: number) => v ? `${v.toFixed(1)} ⭐` : "N/A", highlight: (v: number) => v === highestRating && v > 0 },
    ];

    return (
        <div className={className}>
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-slate-900">
                    Comparing {products.length} Products
                </h2>
                <Button variant="ghost" onClick={clearCompare}>
                    <Trash2 className="h-4 w-4 mr-2" />
                    Clear All
                </Button>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full">
                    <thead>
                        <tr>
                            <th className="text-left p-4 bg-slate-50 rounded-tl-xl w-40" />
                            {products.map((product) => (
                                <th key={product.id} className="p-4 bg-slate-50 text-center min-w-[200px]">
                                    <div className="relative">
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => removeFromCompare(product.id)}
                                            className="absolute -top-2 -right-2 h-6 w-6 p-0 rounded-full bg-white shadow-sm"
                                        >
                                            <X className="h-3 w-3" />
                                        </Button>

                                        <div className="w-20 h-20 mx-auto mb-3 rounded-lg bg-white border overflow-hidden">
                                            {product.image_url ? (
                                                <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center">
                                                    <Package className="h-8 w-8 text-slate-300" />
                                                </div>
                                            )}
                                        </div>

                                        <Link href={`/products/${product.id}`}>
                                            <p className="font-semibold text-slate-900 text-sm hover:text-primary-600 line-clamp-2">
                                                {product.name}
                                            </p>
                                        </Link>
                                    </div>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row, i) => (
                            <tr key={row.key} className={i % 2 === 0 ? "bg-white" : "bg-slate-50/50"}>
                                <td className="p-4 font-medium text-slate-700 text-sm">
                                    {row.label}
                                </td>
                                {products.map((product) => {
                                    const value = (product as any)[row.key];
                                    const isHighlighted = row.highlight?.(value);

                                    return (
                                        <td key={product.id} className="p-4 text-center">
                                            <span className={cn(
                                                "text-sm",
                                                isHighlighted ? "font-bold text-emerald-600" : "text-slate-900"
                                            )}>
                                                {row.format(value)}
                                                {isHighlighted && row.key === "our_price" && (
                                                    <Badge className="ml-2 bg-emerald-100 text-emerald-700">Best</Badge>
                                                )}
                                            </span>
                                        </td>
                                    );
                                })}
                            </tr>
                        ))}

                        {/* Action Row */}
                        <tr>
                            <td className="p-4" />
                            {products.map((product) => (
                                <td key={product.id} className="p-4 text-center">
                                    <Button
                                        size="sm"
                                        onClick={() => {
                                            addToCart(product as any, 1);
                                            toast.success("Added to cart");
                                        }}
                                        className="w-full"
                                    >
                                        <ShoppingCart className="h-4 w-4 mr-2" />
                                        Add to Cart
                                    </Button>
                                </td>
                            ))}
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    );
}
