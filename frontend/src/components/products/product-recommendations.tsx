"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef } from "react";
import { formatGBP } from "@/lib/utils";
import { ImageWithFallback } from "@/components/ui/image-with-fallback";
import { Badge } from "@/components/ui/badge";

interface RecommendedProduct {
    id: number;
    name: string;
    price: number;
    originalPrice?: number;
    image?: string;
    vendor?: string;
    rating?: number;
}

interface ProductRecommendationsProps {
    title?: string;
    products?: RecommendedProduct[];
    currentProductId?: number;
}

// Mock recommendations
const mockProducts: RecommendedProduct[] = [
    { id: 201, name: "Colombian Coffee Beans 1kg", price: 16.99, originalPrice: 22.99, vendor: "Origin Roasters", rating: 4.8 },
    { id: 202, name: "Brazilian Santos Beans 1kg", price: 14.99, vendor: "Bean Brothers", rating: 4.6 },
    { id: 203, name: "Espresso Blend Dark Roast 1kg", price: 18.50, originalPrice: 24.00, vendor: "Metro Wholesale", rating: 4.9 },
    { id: 204, name: "Decaf Coffee Beans 1kg", price: 19.99, vendor: "Premium Roasters", rating: 4.5 },
    { id: 205, name: "House Blend Medium Roast 1kg", price: 15.99, vendor: "Coffee Hub", rating: 4.7 },
    { id: 206, name: "Organic Fair Trade Coffee 1kg", price: 21.99, originalPrice: 28.99, vendor: "Ethical Beans", rating: 4.8 },
];

export function ProductRecommendations({
    title = "Customers Also Viewed",
    products = mockProducts,
    currentProductId
}: ProductRecommendationsProps) {
    const scrollRef = useRef<HTMLDivElement>(null);

    // Filter out current product
    const filteredProducts = products.filter(p => p.id !== currentProductId);

    const scroll = (direction: "left" | "right") => {
        if (scrollRef.current) {
            const scrollAmount = 300;
            scrollRef.current.scrollBy({
                left: direction === "left" ? -scrollAmount : scrollAmount,
                behavior: "smooth",
            });
        }
    };

    if (filteredProducts.length === 0) return null;

    return (
        <div className="relative">
            <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-slate-900">{title}</h3>
                <div className="flex gap-2">
                    <button
                        onClick={() => scroll("left")}
                        className="w-10 h-10 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center hover:bg-slate-50 transition-colors"
                    >
                        <ChevronLeft className="h-5 w-5 text-slate-600" />
                    </button>
                    <button
                        onClick={() => scroll("right")}
                        className="w-10 h-10 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center hover:bg-slate-50 transition-colors"
                    >
                        <ChevronRight className="h-5 w-5 text-slate-600" />
                    </button>
                </div>
            </div>

            <div
                ref={scrollRef}
                className="flex gap-4 overflow-x-auto scrollbar-hide pb-4 -mx-2 px-2"
                style={{ scrollSnapType: "x mandatory" }}
            >
                {filteredProducts.map((product) => {
                    const discount = product.originalPrice
                        ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
                        : 0;

                    return (
                        <Link
                            key={product.id}
                            href={`/products/${product.id}`}
                            className="flex-shrink-0 w-52 bg-white rounded-xl border border-slate-200 overflow-hidden hover:shadow-lg hover:border-primary-200 transition-all group"
                            style={{ scrollSnapAlign: "start" }}
                        >
                            <div className="aspect-square relative bg-slate-100">
                                <ImageWithFallback
                                    src={product.image}
                                    alt={product.name}
                                    fill
                                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                                    fallbackType="product"
                                    fallbackText={product.name}
                                />
                                {discount > 0 && (
                                    <Badge className="absolute top-2 left-2 bg-red-500 text-white border-0">
                                        -{discount}%
                                    </Badge>
                                )}
                            </div>
                            <div className="p-4">
                                <p className="text-xs text-primary-600 font-medium mb-1">{product.vendor}</p>
                                <h4 className="font-semibold text-slate-900 text-sm line-clamp-2 mb-2 group-hover:text-primary-600 transition-colors">
                                    {product.name}
                                </h4>
                                <div className="flex items-baseline gap-2">
                                    <span className="font-bold text-slate-900">{formatGBP(product.price)}</span>
                                    {product.originalPrice && (
                                        <span className="text-sm text-slate-400 line-through">
                                            {formatGBP(product.originalPrice)}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </Link>
                    );
                })}
            </div>
        </div>
    );
}
