'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Category, api } from '@/lib/api';
import { ChevronDown, ChevronRight, Package, Sparkles, TrendingUp, Clock } from 'lucide-react';
import { ImageWithFallback } from '@/components/ui/image-with-fallback';
import { formatGBP } from '@/lib/utils';
import { cn } from '@/lib/utils';

interface MegaMenuProps {
    categories: Category[];
    trigger?: React.ReactNode;
}

interface CategoryWithProducts extends Category {
    parent_id?: number;
    featuredProducts?: Array<{
        id: number;
        name: string;
        image_url: string;
        our_price: number;
    }>;
}

export function MegaMenu({ categories, trigger }: MegaMenuProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [activeCategory, setActiveCategory] = useState<number | null>(null);
    const [categoryData, setCategoryData] = useState<CategoryWithProducts[]>([]);
    const menuRef = useRef<HTMLDivElement>(null);

    // Load category data with featured products
    useEffect(() => {
        const loadCategories = async () => {
            try {
                // For now, use categories as-is
                // In production, fetch featured products per category
                setCategoryData(categories.map(cat => ({ ...cat, featuredProducts: [] })));
            } catch (error) {
                console.error('Failed to load category data:', error);
            }
        };

        if (categories.length > 0) {
            loadCategories();
        }
    }, [categories]);

    // Close on outside click
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsOpen(false);
                setActiveCategory(null);
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen]);

    // Get top-level categories (those without parent_id)
    const topCategories = categoryData.filter(cat => !cat.parent_id);

    // Group by columns for mega menu layout
    const categoriesPerColumn = 8;
    const columns = [];
    for (let i = 0; i < topCategories.length; i += categoriesPerColumn) {
        columns.push(topCategories.slice(i, i + categoriesPerColumn));
    }

    return (
        <div className="relative" ref={menuRef}>
            {/* Trigger Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                onMouseEnter={() => setIsOpen(true)}
                className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all",
                    isOpen
                        ? "bg-primary-600 text-white"
                        : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
            >
                {trigger || (
                    <>
                        <Package className="h-5 w-5" />
                        <span>Categories</span>
                        <ChevronDown className={cn(
                            "h-4 w-4 transition-transform",
                            isOpen && "rotate-180"
                        )} />
                    </>
                )}
            </button>

            {/* Mega Menu Dropdown */}
            {isOpen && (
                <div
                    className="absolute top-full left-0 mt-2 w-[900px] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 z-50 animate-in fade-in slide-in-from-top-2 duration-200"
                    onMouseLeave={() => setIsOpen(false)}
                >
                    <div className="grid grid-cols-12 min-h-[400px]">
                        {/* Categories Grid - 9 columns */}
                        <div className="col-span-9 p-6 border-r border-slate-100 dark:border-slate-800">
                            <div className="mb-4">
                                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                                    <Package className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                                    Shop by Category
                                </h3>
                                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Browse our complete catalog</p>
                            </div>

                            <div className="grid grid-cols-3 gap-4">
                                {columns.map((column, colIdx) => (
                                    <div key={colIdx} className="space-y-1">
                                        {column.map((category) => {
                                            const subcategories = categoryData.filter(
                                                cat => cat.parent_id === category.id
                                            );
                                            const hasSubcategories = subcategories.length > 0;

                                            return (
                                                <div
                                                    key={category.id}
                                                    onMouseEnter={() => setActiveCategory(category.id)}
                                                >
                                                    <Link
                                                        href={`/products?category=${category.slug}`}
                                                        onClick={() => setIsOpen(false)}
                                                        className={cn(
                                                            "group flex items-center justify-between px-3 py-2 rounded-lg transition-all",
                                                            activeCategory === category.id
                                                                ? "bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300"
                                                                : "hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                                                        )}
                                                    >
                                                        <span className="text-sm font-medium">{category.name}</span>
                                                        {hasSubcategories && (
                                                            <ChevronRight className={cn(
                                                                "h-4 w-4 transition-opacity",
                                                                activeCategory === category.id ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                                                            )} />
                                                        )}
                                                    </Link>

                                                    {/* Subcategories */}
                                                    {hasSubcategories && activeCategory === category.id && (
                                                        <div className="ml-3 mt-1 space-y-1 animate-in fade-in slide-in-from-left-1 duration-150">
                                                            {subcategories.map((sub) => (
                                                                <Link
                                                                    key={sub.id}
                                                                    href={`/products?category=${sub.slug}`}
                                                                    onClick={() => setIsOpen(false)}
                                                                    className="block px-3 py-1.5 text-xs text-slate-600 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/30 rounded-md transition-colors"
                                                                >
                                                                    {sub.name}
                                                                </Link>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                ))}
                            </div>

                            {/* View All Link */}
                            <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800">
                                <Link
                                    href="/products"
                                    onClick={() => setIsOpen(false)}
                                    className="text-sm font-medium text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 flex items-center gap-1"
                                >
                                    View All Products
                                    <ChevronRight className="h-4 w-4" />
                                </Link>
                            </div>
                        </div>

                        {/* Featured/Trending - 3 columns */}
                        <div className="col-span-3 p-6 bg-gradient-to-br from-slate-50 to-white dark:from-slate-800 dark:to-slate-900">
                            {/* Trending Section */}
                            <div className="mb-6">
                                <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-3">
                                    <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                                    Trending Now
                                </h4>
                                <div className="space-y-3">
                                    <Link
                                        href="/products?sort=popular"
                                        onClick={() => setIsOpen(false)}
                                        className="block px-3 py-2 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-emerald-500 dark:hover:border-emerald-400 hover:shadow-sm transition-all"
                                    >
                                        <p className="text-sm font-medium text-slate-900 dark:text-white">Best Sellers</p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Top products this week</p>
                                    </Link>
                                    <Link
                                        href="/products?sort=newest"
                                        onClick={() => setIsOpen(false)}
                                        className="block px-3 py-2 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-500 dark:hover:border-blue-400 hover:shadow-sm transition-all"
                                    >
                                        <p className="text-sm font-medium text-slate-900 dark:text-white">New Arrivals</p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Just added products</p>
                                    </Link>
                                </div>
                            </div>

                            {/* Deals Section */}
                            <div>
                                <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-3">
                                    <Sparkles className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                                    Hot Deals
                                </h4>
                                <Link
                                    href="/deals"
                                    onClick={() => setIsOpen(false)}
                                    className="block relative overflow-hidden rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 p-4 hover:shadow-lg transition-all"
                                >
                                    <div className="relative z-10">
                                        <p className="text-white font-bold text-sm mb-1">Group Buying Deals</p>
                                        <p className="text-white/90 text-xs">Save up to 40% on bulk orders</p>
                                    </div>
                                    <div className="absolute top-0 right-0 text-white/10 transform translate-x-6 -translate-y-6">
                                        <Clock className="h-24 w-24" />
                                    </div>
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

// Mobile Accordion Variant - Simplified (no subcategories since Category lacks parent_id)
export function MobileMegaMenu({ categories }: { categories: Category[] }) {
    return (
        <div className="py-2">
            <h3 className="px-4 py-2 text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Package className="h-4 w-4" />
                Categories
            </h3>
            <div className="space-y-1">
                {categories.map((category) => (
                    <Link
                        key={category.id}
                        href={`/products?category=${category.slug}`}
                        className="block px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                    >
                        {category.name}
                    </Link>
                ))}
            </div>
        </div>
    );
}
