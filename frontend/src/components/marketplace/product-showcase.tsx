"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Product } from "@/lib/api";
import { ProductCard } from "@/components/product-card";
import { Button } from "@/components/ui/button";

interface ProductShowcaseProps {
    title?: string;
    subtitle?: string;
    products: Product[];
    href: string;
    showHeader?: boolean;
}

export function ProductShowcase({ title, subtitle, products, href, showHeader = true }: ProductShowcaseProps) {
    if (products.length === 0) return null;

    return (
        <section className="container-width py-12">
            {showHeader && title && (
                <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
                    <div>
                        <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">{title}</h2>
                        {subtitle && <p className="text-slate-600 dark:text-slate-400">{subtitle}</p>}
                    </div>
                    <Link href={href}>
                        <Button variant="outline" className="hidden sm:flex">
                            View All <ArrowRight className="ml-2 h-4 w-4" />
                        </Button>
                    </Link>
                </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-6">
                {products.map((product, index) => (
                    <ProductCard key={product.id} product={product} index={index} />
                ))}
            </div>

            {showHeader && title && (
                <div className="mt-8 sm:hidden text-center">
                    <Link href={href}>
                        <Button variant="outline" className="w-full">
                            View All {title}
                        </Button>
                    </Link>
                </div>
            )}
        </section>
    );
}

