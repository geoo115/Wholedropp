"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { Search, Package, Store, ArrowRight, Loader2, Clock, X, TrendingUp, ChevronRight } from "lucide-react";
import { debounce, formatGBP, cn } from "@/lib/utils";
import { useRouter } from "next/navigation";

interface SearchModalProps {
    onClose: () => void;
}

interface Product {
    id: number;
    name: string;
    image_url: string;
    price: number;
    vendor_name: string;
    category: string;
}

export function SearchModal({ onClose }: SearchModalProps) {
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<Product[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [searched, setSearched] = useState(false);
    const [recentSearches, setRecentSearches] = useState<string[]>([]);
    const inputRef = useRef<HTMLInputElement>(null);
    const router = useRouter();

    // Load recent searches on mount
    useEffect(() => {
        const saved = localStorage.getItem("recent_searches");
        if (saved) {
            try {
                setRecentSearches(JSON.parse(saved).slice(0, 5));
            } catch (e) {
                console.error("Failed to parse recent searches", e);
            }
        }
        // Focus input on mount
        setTimeout(() => inputRef.current?.focus(), 100);
    }, []);

    const addToRecent = (term: string) => {
        const newRecent = [term, ...recentSearches.filter(s => s !== term)].slice(0, 5);
        setRecentSearches(newRecent);
        localStorage.setItem("recent_searches", JSON.stringify(newRecent));
    };

    const removeRecent = (e: React.MouseEvent, term: string) => {
        e.stopPropagation();
        const newRecent = recentSearches.filter(s => s !== term);
        setRecentSearches(newRecent);
        localStorage.setItem("recent_searches", JSON.stringify(newRecent));
    };

    const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") onClose();
    };

    useEffect(() => {
        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [onClose]);

    const performSearch = async (searchQuery: string) => {
        if (!searchQuery.trim()) {
            setResults([]);
            setSearched(false);
            return;
        }

        setIsLoading(true);
        setSearched(true);
        try {
            const res = await fetch(`/api/v1/products?search=${encodeURIComponent(searchQuery)}`);
            if (res.ok) {
                const data = await res.json();
                setResults(Array.isArray(data) ? data : []);
            } else {
                setResults([]);
            }
        } catch (error) {
            console.error("Search failed:", error);
            setResults([]);
        } finally {
            setIsLoading(false);
        }
    };

    // eslint-disable-next-line react-hooks/exhaustive-deps
    const debouncedSearch = useCallback(
        debounce((q: string) => performSearch(q), 300),
        []
    );

    useEffect(() => {
        if (query.length >= 2) {
            debouncedSearch(query);
        } else {
            setResults([]);
            setSearched(false);
        }
    }, [query, debouncedSearch]);

    const handleProductClick = (product: Product) => {
        addToRecent(query || product.name);
        router.push(`/products/${product.id}`);
        onClose();
    };

    const handleRecentClick = (term: string) => {
        setQuery(term);
        // Trigger search immediately
        performSearch(term);
    };

    return (
        <div className="fixed inset-0 z-[60] overflow-y-auto">
            <div
                className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300"
                onClick={onClose}
            />
            <div className="relative min-h-[20vh] sm:min-h-[40vh] flex items-start justify-center p-4 sm:pt-20">
                <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden animate-enter ring-1 ring-slate-900/5 flex flex-col max-h-[70vh]">
                    {/* Header / Input Area */}
                    <div className="relative border-b border-slate-100 bg-white z-10">
                        <Search className="absolute left-5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                        <input
                            ref={inputRef}
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="What are you looking for?"
                            className="w-full h-16 pl-14 pr-12 bg-transparent text-lg text-slate-800 placeholder:text-slate-400 focus:outline-none"
                        />
                        <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2">
                            {query && !isLoading && (
                                <button
                                    onClick={() => { setQuery(""); setResults([]); setSearched(false); inputRef.current?.focus(); }}
                                    className="p-1 rounded-full hover:bg-slate-100 text-slate-400 transition-colors"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            )}
                            {isLoading && <Loader2 className="h-5 w-5 animate-spin text-primary-500" />}
                            <div className="hidden sm:flex h-6 items-center px-2 text-xs font-semibold text-slate-400 bg-slate-50 border border-slate-200 rounded ml-2">
                                ESC
                            </div>
                        </div>
                    </div>

                    {/* Content Area */}
                    <div className="flex-1 overflow-y-auto custom-scrollbar bg-slate-50/30">
                        {/* Loading State - Skeleton */}
                        {isLoading && results.length === 0 && (
                            <div className="p-2 space-y-2">
                                {[1, 2, 3].map((i) => (
                                    <div key={i} className="flex items-center gap-4 px-4 py-3 bg-white rounded-xl border border-slate-100">
                                        <div className="w-12 h-12 rounded-lg bg-slate-100 animate-pulse" />
                                        <div className="flex-1 space-y-2">
                                            <div className="h-4 bg-slate-100 rounded w-1/3 animate-pulse" />
                                            <div className="h-3 bg-slate-100 rounded w-1/4 animate-pulse" />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Recent Searches & Initial State */}
                        {!searched && query.length < 2 && !isLoading && (
                            <div className="p-4 space-y-6">
                                {recentSearches.length > 0 && (
                                    <div>
                                        <div className="flex items-center justify-between px-2 mb-2">
                                            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Recent Searches</h3>
                                            <button
                                                onClick={() => { setRecentSearches([]); localStorage.removeItem("recent_searches"); }}
                                                className="text-xs text-slate-400 hover:text-red-500 transition-colors"
                                            >
                                                Clear all
                                            </button>
                                        </div>
                                        <div className="space-y-1">
                                            {recentSearches.map((term, i) => (
                                                <div
                                                    key={i}
                                                    onClick={() => handleRecentClick(term)}
                                                    className="group flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-white hover:shadow-sm hover:border-slate-100 border border-transparent transition-all cursor-pointer text-slate-600 hover:text-primary-700"
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <Clock className="h-4 w-4 text-slate-400 group-hover:text-primary-500 transition-colors" />
                                                        <span className="text-sm font-medium">{term}</span>
                                                    </div>
                                                    <button
                                                        onClick={(e) => removeRecent(e, term)}
                                                        className="opacity-0 group-hover:opacity-100 p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-red-500 transition-all"
                                                    >
                                                        <X className="h-3.5 w-3.5" />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                <div>
                                    <h3 className="px-2 text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Quick Access</h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                        <QuickLink href="/products" icon={Package} label="Browse All" sub="Full Catalog" />
                                        <QuickLink href="/deals" icon={Store} label="Deals" sub="Special Offers" />
                                        <QuickLink href="/trending" icon={TrendingUp} label="Trending" sub="Hot Items" />
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Search Results */}
                        {((searched && results.length > 0) || (results.length > 0 && query.length >= 2)) && (
                            <div className="p-2 pb-4">
                                <h3 className="px-4 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                                    Products ({results.length})
                                </h3>
                                <div className="space-y-1">
                                    {results.map((product) => (
                                        <button
                                            key={product.id}
                                            onClick={() => handleProductClick(product)}
                                            className="w-full flex items-center gap-4 px-4 py-3 rounded-xl hover:bg-white hover:shadow-md hover:border-slate-100 border border-transparent transition-all group text-left relative overflow-hidden"
                                        >
                                            <div className="absolute inset-0 bg-gradient-to-r from-primary-50/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                                            <div className="relative w-14 h-14 rounded-lg bg-slate-100 flex-shrink-0 overflow-hidden border border-slate-200 group-hover:border-primary-200 transition-colors">
                                                {product.image_url ? (
                                                    // eslint-disable-next-line @next/next/no-img-element
                                                    <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                                                        <Package className="h-6 w-6" />
                                                    </div>
                                                )}
                                            </div>
                                            <div className="relative flex-1 min-w-0">
                                                <p className="text-sm font-semibold text-slate-900 truncate group-hover:text-primary-700 transition-colors">
                                                    <HighlightMatch text={product.name} highlight={query} />
                                                </p>
                                                <p className="text-xs text-slate-500 truncate mt-0.5">
                                                    {product.vendor_name} <span className="text-slate-300 mx-1">•</span> {product.category}
                                                </p>
                                            </div>
                                            <div className="relative flex items-center gap-3">
                                                <span className="font-bold text-slate-900 group-hover:text-primary-700 bg-slate-100 group-hover:bg-white px-2 py-1 rounded-md text-sm transition-colors">
                                                    {formatGBP(product.price)}
                                                </span>
                                                <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-primary-500 -translate-x-2 opacity-0 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* No Results */}
                        {!isLoading && searched && results.length === 0 && (
                            <div className="flex flex-col items-center justify-center py-16 text-center">
                                <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                                    <Search className="h-8 w-8 text-slate-300" />
                                </div>
                                <h3 className="text-lg font-semibold text-slate-900">No results found</h3>
                                <p className="text-slate-500 max-w-xs mx-auto mt-1">
                                    We couldn't find any products matching <span className="font-medium text-slate-900">"{query}"</span>
                                </p>
                                <button
                                    onClick={() => { setQuery(""); inputRef.current?.focus(); }}
                                    className="mt-6 text-primary-600 hover:text-primary-700 font-medium text-sm hover:underline"
                                >
                                    Clear search and try again
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="bg-slate-50 px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
                        <div className="flex items-center gap-4">
                            <span className="flex items-center gap-1.5">
                                <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded font-medium text-slate-500 shadow-sm">↓</kbd>
                                <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded font-medium text-slate-500 shadow-sm">↑</kbd>
                                to navigate
                            </span>
                            <span className="flex items-center gap-1.5">
                                <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded font-medium text-slate-500 shadow-sm">↵</kbd>
                                to select
                            </span>
                        </div>
                        <div>
                            <span className="flex items-center gap-1.5">
                                <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded font-medium text-slate-500 shadow-sm">ESC</kbd>
                                to close
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

function QuickLink({ href, icon: Icon, label, sub }: { href: string; icon: any; label: string; sub: string }) {
    return (
        <Link
            href={href}
            className="flex items-center gap-3 px-3 py-3 rounded-xl bg-slate-50 hover:bg-white hover:shadow-md hover:border-slate-100 border border-transparent transition-all group"
        >
            <div className="w-10 h-10 rounded-lg bg-white group-hover:bg-primary-50 flex items-center justify-center text-slate-400 group-hover:text-primary-600 shadow-sm transition-colors">
                <Icon className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-700 group-hover:text-slate-900">{label}</p>
                <p className="text-[10px] sm:text-xs text-slate-500 truncate">{sub}</p>
            </div>
        </Link>
    );
}

function HighlightMatch({ text, highlight }: { text: string; highlight: string }) {
    if (!highlight.trim()) return <>{text}</>;

    // Escape regex special chars
    const escapeRegExp = (string: string) => string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const parts = text.split(new RegExp(`(${escapeRegExp(highlight)})`, 'gi'));

    return (
        <span>
            {parts.map((part, i) =>
                part.toLowerCase() === highlight.toLowerCase() ? (
                    <span key={i} className="text-primary-600 bg-primary-50 rounded-[2px] px-0.5">{part}</span>
                ) : (
                    part
                )
            )}
        </span>
    );
}
