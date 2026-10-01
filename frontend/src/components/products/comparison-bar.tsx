'use client';

import { useComparison } from '@/context/comparison-context';
import { Button } from '@/components/ui/button';
import { X, ArrowRight } from 'lucide-react';
import { ImageWithFallback } from '@/components/ui/image-with-fallback';
import { Product } from '@/lib/api';
import { useState } from 'react';
import { ComparisonDrawer } from './comparison-drawer';

interface ComparisonBarProps {
    products: Product[];
}

export function ComparisonBar({ products }: ComparisonBarProps) {
    const { comparison, removeFromComparison, clearComparison } = useComparison();
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);

    if (comparison.length === 0) return null;

    const comparisonProducts = products.filter(p => comparison.includes(p.id));

    return (
        <>
            <div className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t-2 border-primary-500 shadow-2xl animate-slide-up">
                <div className="container-width py-4">
                    <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-4 flex-1">
                            <div className="flex flex-col">
                                <span className="text-sm font-semibold text-slate-900">
                                    Compare Products
                                </span>
                                <span className="text-xs text-slate-500">
                                    {comparison.length} of 4 selected
                                </span>
                            </div>

                            <div className="flex gap-2 flex-1 overflow-x-auto">
                                {comparisonProducts.map(product => (
                                    <div
                                        key={product.id}
                                        className="relative flex-shrink-0 w-16 h-16 rounded-lg border-2 border-slate-200 overflow-hidden bg-white"
                                    >
                                        <ImageWithFallback
                                            src={product.image_url || ''}
                                            alt={product.name}
                                            fill
                                            className="object-cover"
                                            fallbackType="product"
                                            fallbackText={product.name}
                                        />
                                        <button
                                            onClick={() => removeFromComparison(product.id)}
                                            className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5 hover:bg-red-600 transition-colors"
                                        >
                                            <X className="h-3 w-3" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={clearComparison}
                            >
                                Clear All
                            </Button>
                            <Button
                                size="sm"
                                onClick={() => setIsDrawerOpen(true)}
                                disabled={comparison.length < 2}
                            >
                                Compare Now
                                <ArrowRight className="h-4 w-4 ml-2" />
                            </Button>
                        </div>
                    </div>
                </div>
            </div>

            <ComparisonDrawer
                products={comparisonProducts}
                open={isDrawerOpen}
                onClose={() => setIsDrawerOpen(false)}
            />
        </>
    );
}
