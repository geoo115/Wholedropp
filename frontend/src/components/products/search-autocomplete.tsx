"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { Search, Clock, TrendingUp, X, Loader2 } from "lucide-react";
import { api, Product } from "@/lib/api";
import { formatGBP } from "@/lib/utils";
import { ImageWithFallback } from "@/components/ui/image-with-fallback";

interface SearchAutocompleteProps {
    onSearch?: (query: string) => void;
    placeholder?: string;
}

const RECENT_SEARCHES_KEY = "recent_searches";
const MAX_RECENT = 5;

// Popular/trending searches (mock)
const popularSearches = ["Coffee", "Dairy", "Cleaning", "Bakery", "Office Supplies"];

export function SearchAutocomplete({ onSearch, placeholder = "Search products, SKUs..." }: SearchAutocompleteProps) {
    const [query, setQuery] = useState("");
    const [isOpen, setIsOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [results, setResults] = useState<Product[]>([]);
    const [recentSearches, setRecentSearches] = useState<string[]>([]);
    const inputRef = useRef<HTMLInputElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    // Load recent searches from localStorage
    useEffect(() => {
        const saved = localStorage.getItem(RECENT_SEARCHES_KEY);
        if (saved) {
            try {
                setRecentSearches(JSON.parse(saved));
            } catch {
                setRecentSearches([]);
            }
        }
    }, []);

    // Search with debounce
    useEffect(() => {
        if (query.length < 2) {
            setResults([]);
            return;
        }

        const timer = setTimeout(async () => {
            setLoading(true);
            try {
                const res = await api.getProducts({ search: query, page_size: 5 });
                if (res.success && res.data) {
                    setResults(res.data || []);
                }
            } catch (err) {
                console.error("Search failed:", err);
                setResults([]);
            } finally {
                setLoading(false);
            }
        }, 300);

        return () => clearTimeout(timer);
    }, [query]);

    // Close on outside click
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const saveRecentSearch = (term: string) => {
        const updated = [term, ...recentSearches.filter(s => s !== term)].slice(0, MAX_RECENT);
        setRecentSearches(updated);
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (query.trim()) {
            saveRecentSearch(query.trim());
            onSearch?.(query.trim());
            setIsOpen(false);
        }
    };

    const handleSelectRecent = (term: string) => {
        setQuery(term);
        onSearch?.(term);
        setIsOpen(false);
    };

    const clearRecentSearches = () => {
        setRecentSearches([]);
        localStorage.removeItem(RECENT_SEARCHES_KEY);
    };

    return (
        <div ref={containerRef} className="relative w-full max-w-xl">
            {/* Search Input */}
            <form onSubmit={handleSubmit} className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                <input
                    ref={inputRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onFocus={() => setIsOpen(true)}
                    placeholder={placeholder}
                    className="w-full pl-12 pr-12 py-3 rounded-xl border border-slate-200 bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all text-sm"
                />
                {query && (
                    <button
                        type="button"
                        onClick={() => { setQuery(""); setResults([]); }}
                        className="absolute right-4 top-1/2 -translate-y-1/2 p-1 hover:bg-slate-100 rounded-full transition-colors"
                    >
                        <X className="h-4 w-4 text-slate-400" />
                    </button>
                )}
                {loading && (
                    <Loader2 className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-primary-500" />
                )}
            </form>

            {/* Dropdown */}
            {isOpen && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl border border-slate-200 shadow-xl z-50 overflow-hidden animate-fade-in">
                    {/* Search Results */}
                    {query.length >= 2 && results.length > 0 && (
                        <div className="p-2">
                            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide px-3 py-2">
                                Products
                            </p>
                            {results.map((product) => (
                                <Link
                                    key={product.id}
                                    href={`/products/${product.id}`}
                                    onClick={() => { saveRecentSearch(query); setIsOpen(false); }}
                                    className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-slate-50 transition-colors"
                                >
                                    <div className="w-12 h-12 relative rounded-lg overflow-hidden bg-slate-100 flex-shrink-0">
                                        <ImageWithFallback
                                            src={product.image_url}
                                            alt={product.name}
                                            fill
                                            className="object-cover"
                                            fallbackType="product"
                                            fallbackText={product.name}
                                        />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="font-medium text-slate-900 truncate text-sm">{product.name}</p>
                                        <p className="text-xs text-slate-500">{product.vendor_name}</p>
                                    </div>
                                    <p className="font-bold text-primary-600">{formatGBP(product.our_price)}</p>
                                </Link>
                            ))}
                        </div>
                    )}

                    {/* No Results */}
                    {query.length >= 2 && !loading && results.length === 0 && (
                        <div className="px-4 py-8 text-center text-slate-500">
                            <p className="font-medium">No products found</p>
                            <p className="text-sm">Try a different search term</p>
                        </div>
                    )}

                    {/* Recent Searches */}
                    {query.length < 2 && recentSearches.length > 0 && (
                        <div className="p-2 border-b border-slate-100">
                            <div className="flex items-center justify-between px-3 py-2">
                                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide flex items-center gap-2">
                                    <Clock className="h-3.5 w-3.5" />
                                    Recent
                                </p>
                                <button
                                    onClick={clearRecentSearches}
                                    className="text-xs text-slate-400 hover:text-red-500 transition-colors"
                                >
                                    Clear
                                </button>
                            </div>
                            {recentSearches.map((term, i) => (
                                <button
                                    key={i}
                                    onClick={() => handleSelectRecent(term)}
                                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-50 transition-colors text-sm text-slate-700 flex items-center gap-2"
                                >
                                    <Clock className="h-4 w-4 text-slate-400" />
                                    {term}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Popular Searches */}
                    {query.length < 2 && (
                        <div className="p-2">
                            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide px-3 py-2 flex items-center gap-2">
                                <TrendingUp className="h-3.5 w-3.5" />
                                Popular
                            </p>
                            <div className="flex flex-wrap gap-2 px-3 py-2">
                                {popularSearches.map((term) => (
                                    <button
                                        key={term}
                                        onClick={() => handleSelectRecent(term)}
                                        className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-primary-100 hover:text-primary-700 text-sm font-medium text-slate-700 transition-colors"
                                    >
                                        {term}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
