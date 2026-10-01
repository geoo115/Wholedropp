"use client";

import { useState, useEffect } from "react";
import { ChevronDown, X, SlidersHorizontal, Check, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface FilterOption {
    id: string;
    label: string;
    count?: number;
}

export interface PriceRange {
    min: number;
    max: number;
}

export interface ActiveFilters {
    categories: string[];
    vendors: string[];
    priceRange: PriceRange | null;
    inStock: boolean;
    onSale: boolean;
}

interface FilterSidebarProps {
    categories: FilterOption[];
    vendors: FilterOption[];
    priceMin?: number;
    priceMax?: number;
    activeFilters: ActiveFilters;
    onFiltersChange: (filters: ActiveFilters) => void;
    className?: string;
}

/**
 * Advanced Filter Sidebar
 * 
 * Collapsible sections with:
 * - Category checkboxes
 * - Vendor checkboxes
 * - Price range slider
 * - In stock toggle
 * - On sale toggle
 */
export function FilterSidebar({
    categories,
    vendors,
    priceMin = 0,
    priceMax = 1000,
    activeFilters,
    onFiltersChange,
    className,
}: FilterSidebarProps) {
    const [expandedSections, setExpandedSections] = useState<string[]>(["categories", "price"]);

    const toggleSection = (section: string) => {
        setExpandedSections((prev) =>
            prev.includes(section) ? prev.filter((s) => s !== section) : [...prev, section]
        );
    };

    const toggleCategory = (id: string) => {
        const newCategories = activeFilters.categories.includes(id)
            ? activeFilters.categories.filter((c) => c !== id)
            : [...activeFilters.categories, id];
        onFiltersChange({ ...activeFilters, categories: newCategories });
    };

    const toggleVendor = (id: string) => {
        const newVendors = activeFilters.vendors.includes(id)
            ? activeFilters.vendors.filter((v) => v !== id)
            : [...activeFilters.vendors, id];
        onFiltersChange({ ...activeFilters, vendors: newVendors });
    };

    const setPriceRange = (range: PriceRange | null) => {
        onFiltersChange({ ...activeFilters, priceRange: range });
    };

    const toggleInStock = () => {
        onFiltersChange({ ...activeFilters, inStock: !activeFilters.inStock });
    };

    const toggleOnSale = () => {
        onFiltersChange({ ...activeFilters, onSale: !activeFilters.onSale });
    };

    const clearAllFilters = () => {
        onFiltersChange({
            categories: [],
            vendors: [],
            priceRange: null,
            inStock: false,
            onSale: false,
        });
    };

    const activeCount =
        activeFilters.categories.length +
        activeFilters.vendors.length +
        (activeFilters.priceRange ? 1 : 0) +
        (activeFilters.inStock ? 1 : 0) +
        (activeFilters.onSale ? 1 : 0);

    return (
        <aside className={cn("w-64 shrink-0", className)}>
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden sticky top-24">
                {/* Header */}
                <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <SlidersHorizontal className="h-4 w-4 text-slate-400" />
                        <span className="font-semibold text-slate-900 dark:text-white">Filters</span>
                        {activeCount > 0 && (
                            <span className="px-2 py-0.5 text-xs font-medium bg-primary-100 text-primary-700 rounded-full">
                                {activeCount}
                            </span>
                        )}
                    </div>
                    {activeCount > 0 && (
                        <button
                            onClick={clearAllFilters}
                            className="text-xs text-slate-500 hover:text-red-500 flex items-center gap-1 transition-colors"
                        >
                            <RefreshCw className="h-3 w-3" />
                            Clear
                        </button>
                    )}
                </div>

                {/* Quick Toggles */}
                <div className="p-4 border-b border-slate-100 dark:border-slate-800 space-y-3">
                    <label className="flex items-center justify-between cursor-pointer group">
                        <span className="text-sm text-slate-700 group-hover:text-slate-900">In Stock Only</span>
                        <button
                            onClick={toggleInStock}
                            className={cn(
                                "w-10 h-6 rounded-full transition-colors relative",
                                activeFilters.inStock ? "bg-primary-600" : "bg-slate-200 dark:bg-slate-700"
                            )}
                        >
                            <span
                                className={cn(
                                    "absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm transition-transform",
                                    activeFilters.inStock ? "translate-x-5" : "translate-x-1"
                                )}
                            />
                        </button>
                    </label>

                    <label className="flex items-center justify-between cursor-pointer group">
                        <span className="text-sm text-slate-700 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white">On Sale</span>
                        <button
                            onClick={toggleOnSale}
                            className={cn(
                                "w-10 h-6 rounded-full transition-colors relative",
                                activeFilters.onSale ? "bg-primary-600" : "bg-slate-200 dark:bg-slate-700"
                            )}
                        >
                            <span
                                className={cn(
                                    "absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm transition-transform",
                                    activeFilters.onSale ? "translate-x-5" : "translate-x-1"
                                )}
                            />
                        </button>
                    </label>
                </div>

                {/* Categories Section */}
                <FilterSection
                    title="Categories"
                    expanded={expandedSections.includes("categories")}
                    onToggle={() => toggleSection("categories")}
                    count={activeFilters.categories.length}
                >
                    <div className="space-y-1 max-h-48 overflow-y-auto">
                        {categories.map((cat) => (
                            <label
                                key={cat.id}
                                className="flex items-center gap-3 px-1 py-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer group"
                            >
                                <div
                                    className={cn(
                                        "w-4 h-4 rounded border-2 flex items-center justify-center transition-colors",
                                        activeFilters.categories.includes(cat.id)
                                            ? "bg-primary-600 border-primary-600"
                                            : "border-slate-300 dark:border-slate-600 group-hover:border-slate-400 dark:group-hover:border-slate-500"
                                    )}
                                >
                                    {activeFilters.categories.includes(cat.id) && (
                                        <Check className="h-3 w-3 text-white" />
                                    )}
                                </div>
                                <input
                                    type="checkbox"
                                    checked={activeFilters.categories.includes(cat.id)}
                                    onChange={() => toggleCategory(cat.id)}
                                    className="sr-only"
                                />
                                <span className="flex-1 text-sm text-slate-700 dark:text-slate-300">{cat.label}</span>
                                {cat.count !== undefined && (
                                    <span className="text-xs text-slate-400">{cat.count}</span>
                                )}
                            </label>
                        ))}
                    </div>
                </FilterSection>

                {/* Price Range Section */}
                <FilterSection
                    title="Price Range"
                    expanded={expandedSections.includes("price")}
                    onToggle={() => toggleSection("price")}
                    count={activeFilters.priceRange ? 1 : 0}
                >
                    <PriceRangeFilter
                        min={priceMin}
                        max={priceMax}
                        value={activeFilters.priceRange}
                        onChange={setPriceRange}
                    />
                </FilterSection>

                {/* Vendors Section */}
                {vendors.length > 0 && (
                    <FilterSection
                        title="Suppliers"
                        expanded={expandedSections.includes("vendors")}
                        onToggle={() => toggleSection("vendors")}
                        count={activeFilters.vendors.length}
                    >
                        <div className="space-y-1 max-h-48 overflow-y-auto">
                            {vendors.map((vendor) => (
                                <label
                                    key={vendor.id}
                                    className="flex items-center gap-3 px-1 py-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer group"
                                >
                                    <div
                                        className={cn(
                                            "w-4 h-4 rounded border-2 flex items-center justify-center transition-colors",
                                            activeFilters.vendors.includes(vendor.id)
                                                ? "bg-primary-600 border-primary-600"
                                                : "border-slate-300 dark:border-slate-600 group-hover:border-slate-400 dark:group-hover:border-slate-500"
                                        )}
                                    >
                                        {activeFilters.vendors.includes(vendor.id) && (
                                            <Check className="h-3 w-3 text-white" />
                                        )}
                                    </div>
                                    <input
                                        type="checkbox"
                                        checked={activeFilters.vendors.includes(vendor.id)}
                                        onChange={() => toggleVendor(vendor.id)}
                                        className="sr-only"
                                    />
                                    <span className="flex-1 text-sm text-slate-700 dark:text-slate-300 truncate">{vendor.label}</span>
                                    {vendor.count !== undefined && (
                                        <span className="text-xs text-slate-400 dark:text-slate-500">{vendor.count}</span>
                                    )}
                                </label>
                            ))}
                        </div>
                    </FilterSection>
                )}
            </div>
        </aside>
    );
}

/**
 * Collapsible Filter Section
 */
function FilterSection({
    title,
    expanded,
    onToggle,
    count,
    children,
}: {
    title: string;
    expanded: boolean;
    onToggle: () => void;
    count?: number;
    children: React.ReactNode;
}) {
    return (
        <div className="border-b border-slate-100 dark:border-slate-800 last:border-b-0">
            <button
                onClick={onToggle}
                className="w-full px-4 py-3 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
                <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-slate-900 dark:text-white">{title}</span>
                    {count !== undefined && count > 0 && (
                        <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-primary-100 dark:bg-primary-900/40 text-primary-700 dark:text-primary-400 rounded">
                            {count}
                        </span>
                    )}
                </div>
                <ChevronDown
                    className={cn(
                        "h-4 w-4 text-slate-400 transition-transform",
                        expanded && "rotate-180"
                    )}
                />
            </button>
            {expanded && <div className="px-4 pb-4">{children}</div>}
        </div>
    );
}

/**
 * Price Range Filter
 */
function PriceRangeFilter({
    min,
    max,
    value,
    onChange,
}: {
    min: number;
    max: number;
    value: PriceRange | null;
    onChange: (range: PriceRange | null) => void;
}) {
    const [localMin, setLocalMin] = useState(value?.min ?? min);
    const [localMax, setLocalMax] = useState(value?.max ?? max);

    useEffect(() => {
        setLocalMin(value?.min ?? min);
        setLocalMax(value?.max ?? max);
    }, [value, min, max]);

    const handleApply = () => {
        if (localMin === min && localMax === max) {
            onChange(null);
        } else {
            onChange({ min: localMin, max: localMax });
        }
    };

    const presets = [
        { label: "Under £50", min: 0, max: 50 },
        { label: "£50 - £100", min: 50, max: 100 },
        { label: "£100 - £250", min: 100, max: 250 },
        { label: "Over £250", min: 250, max: max },
    ];

    return (
        <div className="space-y-4">
            {/* Quick Presets */}
            <div className="flex flex-wrap gap-2">
                {presets.map((preset) => (
                    <button
                        key={preset.label}
                        onClick={() => onChange({ min: preset.min, max: preset.max })}
                        className={cn(
                            "px-3 py-1 text-xs rounded-full border transition-colors",
                            value?.min === preset.min && value?.max === preset.max
                                ? "bg-primary-50 dark:bg-primary-900/30 border-primary-200 dark:border-primary-700 text-primary-700 dark:text-primary-300"
                                : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600"
                        )}
                    >
                        {preset.label}
                    </button>
                ))}
            </div>

            {/* Custom Range */}
            <div className="flex items-center gap-2">
                <div className="flex-1">
                    <label className="text-xs text-slate-500 mb-1 block">Min</label>
                    <input
                        value={localMin}
                        onChange={(e) => setLocalMin(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-primary-100 dark:focus:ring-primary-900 focus:border-primary-300 dark:focus:border-primary-600 outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                        placeholder={`£${min}`}
                    />
                </div>
                <span className="text-slate-300 mt-5">—</span>
                <div className="flex-1">
                    <label className="text-xs text-slate-500 mb-1 block">Max</label>
                    <input
                        type="number"
                        value={localMax}
                        onChange={(e) => setLocalMax(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-primary-100 dark:focus:ring-primary-900 focus:border-primary-300 dark:focus:border-primary-600 outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                        placeholder={`£${max}`}
                    />
                </div>
            </div>

            <Button size="sm" variant="outline" onClick={handleApply} className="w-full">
                Apply Price Range
            </Button>
        </div>
    );
}

/**
 * Mobile Filter Drawer
 */
interface MobileFilterDrawerProps extends FilterSidebarProps {
    isOpen: boolean;
    onClose: () => void;
}

export function MobileFilterDrawer({
    isOpen,
    onClose,
    ...filterProps
}: MobileFilterDrawerProps) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 lg:hidden">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                onClick={onClose}
            />

            {/* Drawer */}
            <div className="absolute inset-y-0 left-0 w-full max-w-sm bg-white dark:bg-slate-900 shadow-xl animate-slide-in-left">
                <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-800">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">Filters</h2>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                    >
                        <X className="h-5 w-5 text-slate-500" />
                    </button>
                </div>

                <div className="h-[calc(100vh-130px)] overflow-y-auto">
                    <FilterSidebar {...filterProps} className="w-full" />
                </div>

                <div className="absolute bottom-0 left-0 right-0 p-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
                    <Button onClick={onClose} className="w-full">
                        Apply Filters
                    </Button>
                </div>
            </div>
        </div>
    );
}
