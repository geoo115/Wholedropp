'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { api, Product } from '@/lib/api';
import { Search, X, Clock, TrendingUp, ArrowRight, Loader2 } from 'lucide-react';
import { ImageWithFallback } from '@/components/ui/image-with-fallback';
import { formatGBP } from '@/lib/utils';
import { cn } from '@/lib/utils';
import Link from 'next/link';

interface SearchAutocompleteProps {
    initialValue?: string;
    onClose?: () => void;
    isMobile?: boolean;
}

interface RecentSearch {
    query: string;
    timestamp: number;
}

const RECENT_SEARCHES_KEY = 'recent_searches';
const MAX_RECENT_SEARCHES = 5;

export function SearchAutocomplete({ initialValue = '', onClose, isMobile = false }: SearchAutocompleteProps) {
    const [query, setQuery] = useState(initialValue);
    const [isOpen, setIsOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [products, setProducts] = useState<Product[]>([]);
    const [recentSearches, setRecentSearches] = useState<RecentSearch[]>([]);
    const [selectedIndex, setSelectedIndex] = useState(-1);
    const router = useRouter();
    const inputRef = useRef<HTMLInputElement>(null);
    const debounceRef = useRef<NodeJS.Timeout | undefined>(undefined);

    // Load recent searches from localStorage
    useEffect(() => {
        if (typeof window !== 'undefined') {
            const saved = localStorage.getItem(RECENT_SEARCHES_KEY);
            if (saved) {
                try {
                    setRecentSearches(JSON.parse(saved));
                } catch { }
            }
        }
    }, []);

    // Save recent search
    const saveRecentSearch = useCallback((searchQuery: string) => {
        if (!searchQuery.trim()) return;

        const newSearch: RecentSearch = {
            query: searchQuery.trim(),
            timestamp: Date.now()
        };

        setRecentSearches(prev => {
            // Remove duplicate if exists
            const filtered = prev.filter(s => s.query.toLowerCase() !== newSearch.query.toLowerCase());
            const updated = [newSearch, ...filtered].slice(0, MAX_RECENT_SEARCHES);

            if (typeof window !== 'undefined') {
                localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
            }

            return updated;
        });
    }, []);

    // Clear all recent searches
    const clearRecentSearches = useCallback(() => {
        setRecentSearches([]);
        if (typeof window !== 'undefined') {
            localStorage.removeItem(RECENT_SEARCHES_KEY);
        }
    }, []);

    // Fetch product suggestions
    const fetchSuggestions = useCallback(async (searchQuery: string) => {
        if (!searchQuery.trim()) {
            setProducts([]);
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        try {
            const response = await api.getProducts({
                search: searchQuery,
                page: 1,
                page_size: 5
            });

            if (response.success && response.data) {
                setProducts(response.data);
            }
        } catch (error) {
            console.error('Failed to fetch search suggestions:', error);
        } finally {
            setIsLoading(false);
        }
    }, []);

    // Debounced search
    useEffect(() => {
        if (debounceRef.current) {
            clearTimeout(debounceRef.current);
        }

        if (query.length > 0) {
            setIsLoading(true);
            debounceRef.current = setTimeout(() => {
                fetchSuggestions(query);
            }, 300);
        } else {
            setProducts([]);
            setIsLoading(false);
        }

        return () => {
            if (debounceRef.current) {
                clearTimeout(debounceRef.current);
            }
        };
    }, [query, fetchSuggestions]);

    // Handle search submission
    const handleSearch = useCallback((searchQuery: string) => {
        if (!searchQuery.trim()) return;

        saveRecentSearch(searchQuery);
        setIsOpen(false);
        router.push(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
        if (onClose) onClose();
    }, [router, saveRecentSearch, onClose]);

    // Keyboard navigation
    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (!isOpen) return;

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setSelectedIndex(prev =>
                prev < products.length - 1 ? prev + 1 : prev
            );
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setSelectedIndex(prev => prev > -1 ? prev - 1 : -1);
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (selectedIndex >= 0 && products[selectedIndex]) {
                router.push(`/products/${products[selectedIndex].id}`);
                setIsOpen(false);
                if (onClose) onClose();
            } else {
                handleSearch(query);
            }
        } else if (e.key === 'Escape') {
            setIsOpen(false);
            if (onClose) onClose();
        }
    };

    const showRecentSearches = isOpen && query.length === 0 && recentSearches.length > 0;
    const showProducts = isOpen && products.length > 0;
    const showNoResults = isOpen && query.length > 0 && !isLoading && products.length === 0;

    return (
        <div className={cn(
            "relative",
            isMobile && "w-full"
        )}>
            {/* Search Input */}
            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                <input
                    ref={inputRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onFocus={() => setIsOpen(true)}
                    onKeyDown={handleKeyDown}
                    placeholder="Search products..."
                    className={cn(
                        "w-full pl-10 pr-10 py-2.5 rounded-lg border border-slate-300",
                        "focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent",
                        "placeholder:text-slate-400",
                        isMobile ? "text-base" : "text-sm"
                    )}
                />

                {/* Loading Spinner or Clear Button */}
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    {isLoading ? (
                        <Loader2 className="h-5 w-5 text-slate-400 animate-spin" />
                    ) : query.length > 0 ? (
                        <button
                            onClick={() => {
                                setQuery('');
                                setProducts([]);
                                inputRef.current?.focus();
                            }}
                            className="hover:bg-slate-100 rounded-full p-1 transition-colors"
                        >
                            <X className="h-4 w-4 text-slate-400" />
                        </button>
                    ) : null}
                </div>
            </div>

            {/* Dropdown */}
            {isOpen && (
                <>
                    {/* Backdrop for mobile */}
                    {isMobile && (
                        <div
                            className="fixed inset-0 bg-black/20 z-40"
                            onClick={() => {
                                setIsOpen(false);
                                if (onClose) onClose();
                            }}
                        />
                    )}

                    {/* Results Container */}
                    <div className={cn(
                        "absolute top-full mt-2 w-full bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden z-50",
                        isMobile && "fixed left-0 right-0 top-16 mx-4 max-h-[70vh] overflow-y-auto"
                    )}>
                        {/* Recent Searches */}
                        {showRecentSearches && (
                            <div className="p-4 border-b border-slate-100">
                                <div className="flex items-center justify-between mb-3">
                                    <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                                        <Clock className="h-4 w-4" />
                                        Recent Searches
                                    </h3>
                                    <button
                                        onClick={clearRecentSearches}
                                        className="text-xs text-primary-600 hover:text-primary-700 font-medium"
                                    >
                                        Clear All
                                    </button>
                                </div>
                                <div className="space-y-1">
                                    {recentSearches.map((search, idx) => (
                                        <button
                                            key={idx}
                                            onClick={() => {
                                                setQuery(search.query);
                                                handleSearch(search.query);
                                            }}
                                            className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-50 transition-colors text-sm text-slate-600"
                                        >
                                            {search.query}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Product Results */}
                        {showProducts && (
                            <div className="p-2">
                                <div className="px-3 py-2 mb-2">
                                    <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                                        <TrendingUp className="h-4 w-4" />
                                        Top Results
                                    </h3>
                                </div>
                                <div className="space-y-1">
                                    {products.map((product, idx) => (
                                        <Link
                                            key={product.id}
                                            href={`/products/${product.id}`}
                                            onClick={() => {
                                                saveRecentSearch(query);
                                                setIsOpen(false);
                                                if (onClose) onClose();
                                            }}
                                            className={cn(
                                                "flex items-center gap-3 p-3 rounded-lg transition-colors",
                                                selectedIndex === idx ? "bg-primary-50" : "hover:bg-slate-50"
                                            )}
                                        >
                                            {/* Product Image */}
                                            <div className="relative w-12 h-12 shrink-0 rounded-lg overflow-hidden bg-slate-100">
                                                <ImageWithFallback
                                                    src={product.image_url || '/placeholder.webp'}
                                                    alt={product.name}
                                                    fill
                                                    className="object-cover"
                                                    fallbackType="product"
                                                />
                                            </div>

                                            {/* Product Info */}
                                            <div className="flex-1 min-w-0">
                                                <h4 className="text-sm font-medium text-slate-900 truncate">
                                                    {product.name}
                                                </h4>
                                                <p className="text-xs text-slate-500 truncate">
                                                    {product.vendor_name}
                                                </p>
                                            </div>

                                            {/* Price */}
                                            <div className="text-right shrink-0">
                                                <span className="text-sm font-bold text-primary-600">
                                                    {formatGBP(product.our_price)}
                                                </span>
                                            </div>
                                        </Link>
                                    ))}
                                </div>

                                {/* View All Results */}
                                <div className="mt-2 pt-2 border-t border-slate-100">
                                    <button
                                        onClick={() => handleSearch(query)}
                                        className="w-full px-3 py-2 rounded-lg hover:bg-primary-50 transition-colors text-sm font-medium text-primary-600 flex items-center justify-center gap-2"
                                    >
                                        View all {products.length}+ results
                                        <ArrowRight className="h-4 w-4" />
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* No Results */}
                        {showNoResults && (
                            <div className="p-8 text-center">
                                <div className="mb-3">
                                    <Search className="h-12 w-12 text-slate-300 mx-auto" />
                                </div>
                                <h4 className="text-sm font-semibold text-slate-900 mb-1">
                                    No products found
                                </h4>
                                <p className="text-xs text-slate-500">
                                    Try different keywords or browse all products
                                </p>
                            </div>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}
