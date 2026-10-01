/**
 * Global Search Component
 * 
 * Unified search across orders, products, vendors, and users
 * Triggered by Cmd+K or clicking search icon
 */

"use client";

import { useState, useEffect } from "react";
import { Search, Package, ShoppingCart, Store, User, X } from "lucide-react";
import { api } from "@/lib/api";

interface SearchResult {
    id: string;
    type: "product" | "order" | "vendor" | "user";
    title: string;
    subtitle?: string;
    url: string;
    icon?: React.ReactNode;
}

interface GlobalSearchProps {
    isOpen?: boolean;
    onClose?: () => void;
}

export function GlobalSearch({ isOpen = false, onClose }: GlobalSearchProps) {
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<SearchResult[]>([]);
    const [loading, setLoading] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(0);



    useEffect(() => {
        if (query.length > 2) {
            setLoading(true);
            searchAll(query);
        } else {
            setResults([]);
        }
    }, [query]);

    const searchAll = async (searchQuery: string) => {
        try {
            // Search products
            const productsRes = await api.getProducts({ search: searchQuery, page_size: 5 });

            const productResults: SearchResult[] = [];
            if (productsRes.success && productsRes.data) {
                productResults.push(...productsRes.data.map(p => ({
                    id: `product-${p.id}`,
                    type: 'product' as const,
                    title: p.name,
                    subtitle: `£${p.our_price.toFixed(2)} • ${p.vendor_name || 'Vendor'}`,
                    url: `/products/${p.id}`,
                    icon: <Package className="h-4 w-4" />
                })));
            }

            setResults(productResults);
        } catch (error) {
            console.error('Search failed:', error);
            setResults([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "k") {
                e.preventDefault();
                // Toggle search
            }

            if (!isOpen) return;

            if (e.key === "ArrowDown") {
                e.preventDefault();
                setSelectedIndex((prev) => Math.min(prev + 1, results.length - 1));
            } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setSelectedIndex((prev) => Math.max(prev - 1, 0));
            } else if (e.key === "Enter" && results[selectedIndex]) {
                window.location.href = results[selectedIndex].url;
            } else if (e.key === "Escape") {
                onClose?.();
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, results, selectedIndex]);

    if (!isOpen) return null;

    const getTypeColor = (type: SearchResult["type"]) => {
        const colors = {
            product: "text-blue-600 bg-blue-50",
            order: "text-emerald-600 bg-emerald-50",
            vendor: "text-purple-600 bg-purple-50",
            user: "text-amber-600 bg-amber-50",
        };
        return colors[type];
    };

    const getTypeLabel = (type: SearchResult["type"]) => {
        const labels = {
            product: "Product",
            order: "Order",
            vendor: "Vendor",
            user: "User",
        };
        return labels[type];
    };

    return (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh] bg-black/50 backdrop-blur-sm animate-fade-in">
            <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden animate-scale-in mx-4">
                {/* Search Input */}
                <div className="flex items-center gap-3 p-4 border-b border-slate-200">
                    <Search className="h-5 w-5 text-slate-400 flex-shrink-0" />
                    <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search products, orders, vendors..."
                        className="flex-1 text-lg outline-none placeholder:text-slate-400"
                        autoFocus
                    />
                    <button
                        onClick={onClose}
                        className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors"
                    >
                        <X className="h-5 w-5 text-slate-400" />
                    </button>
                </div>

                {/* Results */}
                <div className="max-h-[400px] overflow-y-auto">
                    {loading && (
                        <div className="p-8 text-center">
                            <div className="w-8 h-8 border-2 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto" />
                        </div>
                    )}

                    {!loading && query.length > 0 && results.length === 0 && (
                        <div className="p-8 text-center">
                            <Search className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                            <p className="text-sm text-slate-600">No results found for "{query}"</p>
                        </div>
                    )}

                    {!loading && results.length > 0 && (
                        <div className="py-2">
                            {results.map((result, index) => (
                                <a
                                    key={result.id}
                                    href={result.url}
                                    className={`flex items-center gap-4 px-4 py-3 hover:bg-slate-50 transition-colors ${index === selectedIndex ? "bg-slate-50" : ""
                                        }`}
                                    onMouseEnter={() => setSelectedIndex(index)}
                                >
                                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${getTypeColor(result.type)}`}>
                                        {result.icon}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${getTypeColor(result.type)}`}>
                                                {getTypeLabel(result.type)}
                                            </span>
                                            <h4 className="text-sm font-semibold text-slate-900 truncate">
                                                {result.title}
                                            </h4>
                                        </div>
                                        {result.subtitle && (
                                            <p className="text-xs text-slate-500 truncate">{result.subtitle}</p>
                                        )}
                                    </div>
                                </a>
                            ))}
                        </div>
                    )}

                    {query.length === 0 && (
                        <div className="p-8">
                            <p className="text-sm font-semibold text-slate-900 mb-4">Recent Searches</p>
                            <div className="space-y-2">
                                {["Oat Milk", "Order #12345", "Acme Wholesale"].map((term, i) => (
                                    <button
                                        key={i}
                                        onClick={() => setQuery(term)}
                                        className="w-full text-left px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 rounded-lg transition-colors"
                                    >
                                        {term}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
                    <span>Use ↑↓ to navigate, Enter to select, Esc to close</span>
                    <span className="flex items-center gap-1">
                        <kbd className="px-2 py-1 bg-white border border-slate-200 rounded">⌘</kbd>
                        <span>+</span>
                        <kbd className="px-2 py-1 bg-white border border-slate-200 rounded">K</kbd>
                        <span>to open</span>
                    </span>
                </div>
            </div>
        </div>
    );
}
