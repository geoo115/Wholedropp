"use client";

import { useEffect, useState } from "react";
import { api, Product } from "@/lib/api";
import { Tag, TrendingDown, Clock, Package } from "lucide-react";
import Link from "next/link";
import { formatGBP } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export default function ClearancePage() {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadClearanceProducts();
    }, []);

    const loadClearanceProducts = async () => {
        try {
            const response = await api.getClearanceProducts();
            if (response.success && response.data) {
                setProducts(response.data);
            }
        } catch (err) {
            console.error("Failed to load clearance products", err);
        } finally {
            setLoading(false);
        }
    };

    const calculateDiscount = (original: number, current: number) => {
        return Math.round(((original - current) / original) * 100);
    };

    return (
        <div className="min-h-screen bg-slate-50">
            <div className="container-width max-w-7xl py-12">
                {/* Header */}
                <div className="mb-8">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-12 h-12 rounded-xl bg-red-100 flex items-center justify-center">
                            <Tag className="h-6 w-6 text-red-600" />
                        </div>
                        <div>
                            <h1 className="text-4xl font-bold font-display text-slate-900">Clearance Centre</h1>
                            <p className="text-lg text-slate-600 mt-1">
                                Limited stock items at heavily reduced prices
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-4 p-4 bg-gradient-to-r from-red-50 to-orange-50 border border-red-200 rounded-xl">
                        <Clock className="h-5 w-5 text-red-600 flex-shrink-0" />
                        <p className="text-sm text-red-800">
                            <strong>While stocks last!</strong> These items are being cleared to make room for new inventory.
                            Once they're gone, they're gone!
                        </p>
                    </div>
                </div>

                {/* Products Grid */}
                {loading ? (
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                            <div key={i} className="card p-6 animate-pulse">
                                <div className="aspect-square bg-slate-200 rounded-xl mb-4"></div>
                                <div className="h-6 bg-slate-200 rounded w-3/4 mb-2"></div>
                                <div className="h-4 bg-slate-200 rounded w-1/2"></div>
                            </div>
                        ))}
                    </div>
                ) : products.length === 0 ? (
                    <div className="card p-12 text-center">
                        <Package className="h-16 w-16 text-slate-300 mx-auto mb-4" />
                        <h3 className="font-bold text-slate-900 text-xl mb-2">No Clearance Items</h3>
                        <p className="text-slate-600">
                            There are no clearance items available at the moment. Check back soon!
                        </p>
                    </div>
                ) : (
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {products.map((product) => {
                            const discount = product.benchmark_price
                                ? calculateDiscount(product.benchmark_price, product.our_price)
                                : 0;

                            return (
                                <Link
                                    key={product.id}
                                    href={`/products/${product.id}`}
                                    className="card p-5 hover:shadow-xl transition-all group"
                                >
                                    {/* Badge */}
                                    {discount > 0 && (
                                        <Badge variant="danger" className="absolute top-3 right-3 shadow-lg font-bold z-10">
                                            {discount}% OFF
                                        </Badge>
                                    )}

                                    {/* Image */}
                                    <div className="aspect-square rounded-xl bg-slate-100 mb-4 overflow-hidden relative">
                                        {product.image_url ? (
                                            <img
                                                src={product.image_url}
                                                alt={product.name}
                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center">
                                                <Package className="h-16 w-16 text-slate-300" />
                                            </div>
                                        )}

                                        {/* Stock indicator */}
                                        {product.stock_quantity && product.stock_quantity < 10 && (
                                            <Badge variant="warning" size="xs" className="absolute bottom-2 left-2 z-10 bg-amber-500 text-white border-amber-600">
                                                Only {product.stock_quantity} left!
                                            </Badge>
                                        )}
                                    </div>

                                    {/* Details */}
                                    <h3 className="font-bold text-slate-900 mb-2 line-clamp-2 group-hover:text-primary-600 transition-colors">
                                        {product.name}
                                    </h3>

                                    {/* Price */}
                                    <div className="flex items-baseline gap-2 mb-2">
                                        <span className="text-2xl font-bold text-red-600">
                                            {formatGBP(product.our_price)}
                                        </span>
                                        {product.benchmark_price && (
                                            <span className="text-sm text-slate-400 line-through">
                                                {formatGBP(product.benchmark_price)}
                                            </span>
                                        )}
                                    </div>

                                    {/* Savings */}
                                    {product.benchmark_price && (
                                        <div className="flex items-center gap-2 text-sm text-green-600 font-semibold">
                                            <TrendingDown className="h-4 w-4" />
                                            <span>Save {formatGBP(product.benchmark_price - product.our_price)}</span>
                                        </div>
                                    )}
                                </Link>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
