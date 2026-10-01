"use client";

import { useState, useEffect, useCallback } from 'react';
import { ProductCardSkeleton } from '@/components/skeletons/product-card-skeleton';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { Product, Vendor, Category } from '@/lib/api';
import { SortDropdown, SortOption } from '@/components/products/sort-dropdown';
import { ActiveFilters } from '@/components/products/active-filters';
import { PaginationControls } from '@/components/pagination-controls';
import { QuickViewModal } from '@/components/products/quick-view-modal';
import { ComparisonBar } from '@/components/products/comparison-bar';
import { ViewToggle, ViewMode, getViewMode, saveViewMode } from '@/components/products/view-toggle';
import { EnhancedProductCard } from '@/components/products/enhanced-product-card';
import { WholesaleTable } from '@/components/products/WholesaleTable';
import { RecentlyViewedRail } from '@/components/products/recently-viewed';
import { FilterSidebar, MobileFilterDrawer } from '@/components/products/filter-sidebar';
import { Package, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ProductsClientProps {
    initialProducts: Product[];
    initialTotalProducts: number;
    categories: Category[];
    vendors: Vendor[];
    currentPage: number;
    limit: number;
    isLoading?: boolean;
}

export function ProductsClient({
    initialProducts,
    initialTotalProducts,
    categories,
    vendors,
    currentPage,
    limit,
    isLoading = false
}: ProductsClientProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const [products, setProducts] = useState(initialProducts);
    const [totalProducts, setTotalProducts] = useState(initialTotalProducts);
    const [sortBy, setSortBy] = useState<SortOption>('relevance');
    const [viewMode, setViewMode] = useState<ViewMode>('grid');
    const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
    const [isQuickViewOpen, setIsQuickViewOpen] = useState(false);
    const [showComparison, setShowComparison] = useState(true);

    // Load view mode preference from localStorage
    useEffect(() => {
        const saved = getViewMode();
        setViewMode(saved);
    }, []);

    // Save view mode preference
    const handleViewModeChange = (mode: ViewMode) => {
        setViewMode(mode);
        saveViewMode(mode);
    };

    // Get current filters from URL
    const categoryFilter = searchParams.get('category');
    const vendorFilter = searchParams.get('vendor');
    const searchFilter = searchParams.get('search');

    // Build active filters array
    const activeFilters = [
        categoryFilter && {
            key: 'category',
            label: 'Category',
            value: categories.find(c => c.slug === categoryFilter)?.name || categoryFilter
        },
        vendorFilter && {
            key: 'vendor',
            label: 'Vendor',
            value: vendors.find(v => v.id === parseInt(vendorFilter))?.name || vendorFilter
        },
        searchFilter && {
            key: 'search',
            label: 'Search',
            value: searchFilter
        }
    ].filter(Boolean) as Array<{ key: string; label: string; value: string }>;

    // Update URL params
    const updateParams = useCallback((updates: Record<string, string | null>) => {
        const params = new URLSearchParams(searchParams.toString());

        Object.entries(updates).forEach(([key, value]) => {
            if (value === null) {
                params.delete(key);
            } else {
                params.set(key, value);
            }
        });

        router.push(`${pathname}?${params.toString()}`);
    }, [searchParams, pathname, router]);

    // Handle filter removal
    const handleRemoveFilter = (key: string) => {
        updateParams({ [key]: null });
    };

    // Handle clear all filters
    const handleClearAll = () => {
        router.push(pathname);
    };

    // Handle sort change
    const handleSortChange = (newSort: SortOption) => {
        setSortBy(newSort);
        // In a real implementation, this would refetch with sort param
        // For now, we'll sort client-side
        const sorted = [...products].sort((a, b) => {
            switch (newSort) {
                case 'price_asc':
                    return (a.our_price || 0) - (b.our_price || 0);
                case 'price_desc':
                    return (b.our_price || 0) - (a.our_price || 0);
                case 'newest':
                    return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
                case 'rating':
                case 'best_selling':
                    return 0; // Not available in Product type
                default:
                    return 0;
            }
        });
        setProducts(sorted);
    };

    // Handle quick view
    const handleQuickView = (product: Product) => {
        setQuickViewProduct(product);
        setIsQuickViewOpen(true);
    };

    const totalPages = Math.ceil(totalProducts / limit);
    const startItem = ((currentPage - 1) * limit) + 1;
    const endItem = Math.min(currentPage * limit, totalProducts);


    const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);

    // Initial filter state from URL
    const initialFilters = {
        categories: categoryFilter ? [categories.find(c => c.slug === categoryFilter)?.id.toString() || ''] : [],
        vendors: vendorFilter ? [vendorFilter] : [],
        priceRange: null,
        inStock: false,
        onSale: false
    };

    const handleFiltersChange = (newFilters: any) => {
        const updates: Record<string, string | null> = {};

        // Handle Categories
        if (newFilters.categories.length > 0) {
            // For now just taking the first one since our URL structure supports one category
            const cat = categories.find(c => c.id.toString() === newFilters.categories[0]);
            if (cat) updates.category = cat.slug;
        } else {
            updates.category = null;
        }

        // Handle Vendors
        if (newFilters.vendors.length > 0) {
            updates.vendor = newFilters.vendors[0];
        } else {
            updates.vendor = null;
        }

        updateParams(updates);
    };

    const activeCount = activeFilters.length;

    return (
        <div className="flex-1 w-full animate-fade-in-up animation-delay-200">
            <div className="flex flex-col lg:flex-row gap-8">
                {/* Desktop Sidebar */}
                <div className="hidden lg:block w-64 flex-shrink-0">
                    <FilterSidebar
                        categories={categories.map(c => ({ id: c.id.toString(), label: c.name, count: c.product_count }))}
                        vendors={vendors.map(v => ({ id: v.id.toString(), label: v.name, count: v.total_orders }))} // using orders as dummy count
                        activeFilters={initialFilters}
                        onFiltersChange={handleFiltersChange}
                    />
                </div>

                <div className="flex-1">
                    {/* Active Filters Bar */}
                    {activeFilters.length > 0 && (
                        <ActiveFilters
                            filters={activeFilters}
                            onRemove={handleRemoveFilter}
                            onClearAll={handleClearAll}
                        />
                    )}

                    {/* Toolbar - Glassmorphism */}
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8 bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl p-4 rounded-2xl border border-slate-200/50 dark:border-slate-700/50 shadow-premium dark:shadow-none">
                        <div className="flex items-center gap-2 w-full sm:w-auto">
                            <Button
                                variant="outline"
                                size="sm"
                                className="lg:hidden"
                                onClick={() => setIsMobileFiltersOpen(true)}
                            >
                                <SlidersHorizontal className="h-4 w-4 mr-2" />
                                Filters
                                {activeCount > 0 && (
                                    <span className="ml-2 px-1.5 py-0.5 text-[10px] font-semibold bg-primary-100 text-primary-700 rounded-full">
                                        {activeCount}
                                    </span>
                                )}
                            </Button>
                            <h2 className="font-bold text-slate-900 flex items-center gap-2 text-sm sm:text-base">
                                {categoryFilter
                                    ? <>Category: <span className="text-primary-600">{categories.find(c => c.slug === categoryFilter)?.name}</span></>
                                    : searchFilter ? <>Search: <span className="text-primary-600">"{searchFilter}"</span></> : "All Products"
                                }
                            </h2>
                            <div className="hidden xl:inline-block ml-4 overflow-hidden">
                                <span className="text-sm text-slate-500 font-medium animate-slide-in-right">
                                    {totalProducts > 0 ? `Showing ${startItem}-${endItem} of ${totalProducts}` : '0 items'}
                                </span>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 sm:gap-4 w-full sm:w-auto justify-between sm:justify-end">
                            {/* View Mode Toggle */}
                            <ViewToggle
                                mode={viewMode}
                                onChange={handleViewModeChange}
                                className="hidden md:flex"
                            />

                            {/* Sort Dropdown */}
                            <SortDropdown value={sortBy} onChange={handleSortChange} />
                        </div>
                    </div>

                    {/* Products Grid/List */}
                    {isLoading ? (
                        <div className={
                            viewMode === 'grid'
                                ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-6'
                                : 'space-y-4'
                        }>
                            {[...Array(8)].map((_, i) => (
                                <ProductCardSkeleton key={i} />
                            ))}
                        </div>
                    ) : products.length === 0 ? (
                        <div className="card p-12 sm:p-16 text-center border-dashed border-2 bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 dark:border-slate-700">
                            <div className="p-6 bg-white rounded-full w-fit mx-auto mb-6 shadow-sm">
                                <Package className="h-12 w-12 text-slate-300" />
                            </div>
                            <h3 className="text-xl font-bold text-slate-900 mb-2">No products found</h3>
                            <p className="text-slate-500 max-w-sm mx-auto mb-8">
                                We couldn't find any products matching your criteria. Try different keywords or browse all categories.
                            </p>
                            <div className="flex flex-col sm:flex-row gap-3 justify-center">
                                <Button variant="outline" size="lg" onClick={handleClearAll}>Clear All Filters</Button>
                            </div>
                        </div>
                    ) : (
                        <>
                            <div className={
                                viewMode === 'grid'
                                    ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4 gap-6'
                                    : viewMode === 'list'
                                        ? 'space-y-6'
                                        : viewMode === 'table'
                                            ? ''
                                            : 'grid grid-cols-1 md:grid-cols-2 gap-4'
                            }>
                                {viewMode === 'table' ? (
                                    <WholesaleTable products={products} />
                                ) : (
                                    products.map((product, index) => (
                                        <EnhancedProductCard
                                            key={product.id}
                                            product={product}
                                            viewMode={viewMode}
                                            index={index}
                                            onQuickView={handleQuickView}
                                        />
                                    ))
                                )}
                            </div>

                            {/* Pagination */}
                            {totalProducts > limit && (
                                <div className="mt-12">
                                    <PaginationControls
                                        totalPages={totalPages}
                                        currentPage={currentPage}
                                        hasPrevPage={currentPage > 1}
                                        hasNextPage={currentPage < totalPages}
                                    />
                                </div>
                            )}

                            {/* Recently Viewed Rail */}
                            <RecentlyViewedRail className="mt-12 border-t border-slate-200 pt-8" />
                        </>
                    )}
                </div>
            </div>

            {/* Quick View Modal */}
            <QuickViewModal
                product={quickViewProduct}
                open={isQuickViewOpen}
                onClose={() => {
                    setIsQuickViewOpen(false);
                    setQuickViewProduct(null);
                }}
            />

            {/* Comparison Bar */}
            <ComparisonBar products={products} />

            {/* Mobile Filter Drawer */}
            <MobileFilterDrawer
                isOpen={isMobileFiltersOpen}
                onClose={() => setIsMobileFiltersOpen(false)}
                categories={categories.map(c => ({ id: c.id.toString(), label: c.name, count: c.product_count }))}
                vendors={vendors.map(v => ({ id: v.id.toString(), label: v.name, count: v.total_orders }))}
                activeFilters={initialFilters}
                onFiltersChange={handleFiltersChange}
            />
        </div>
    );
}
