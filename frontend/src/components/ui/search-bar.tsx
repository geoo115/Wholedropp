"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Search, X, Clock, TrendingUp, Package, ArrowRight, Loader2 } from "lucide-react";
import { cn, debounce } from "@/lib/utils";
import { api } from "@/lib/api";

interface SearchSuggestion {
  id: string;
  type: "product" | "category" | "vendor" | "recent" | "trending";
  text: string;
  subtitle?: string;
  image?: string;
}

interface SearchBarProps {
  placeholder?: string;
  variant?: "default" | "hero" | "compact";
  className?: string;
  onSearch?: (query: string) => void;
  suggestions?: SearchSuggestion[];
  isLoading?: boolean;
  showRecent?: boolean;
  showTrending?: boolean;
}

// Mock data for suggestions
const mockRecentSearches: SearchSuggestion[] = [
  { id: "r1", type: "recent", text: "Wireless headphones" },
  { id: "r2", type: "recent", text: "Office supplies" },
  { id: "r3", type: "recent", text: "Kitchen appliances" },
];

const mockTrendingSearches: SearchSuggestion[] = [
  { id: "t1", type: "trending", text: "Standing desk" },
  { id: "t2", type: "trending", text: "4K Monitor" },
  { id: "t3", type: "trending", text: "Ergonomic chair" },
  { id: "t4", type: "trending", text: "USB-C Hub" },
];

export function SearchBar({
  placeholder = "Search products, vendors, categories...",
  variant = "default",
  className,
  onSearch,
  suggestions: externalSuggestions,
  isLoading = false,
  showRecent = true,
  showTrending = true,
}: SearchBarProps) {
  const [query, setQuery] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [trendingSearches, setTrendingSearches] = useState<SearchSuggestion[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  // Load trending searches on mount
  useEffect(() => {
    loadTrendingSearches();
  }, []);

  const loadTrendingSearches = async () => {
    try {
      const res = await api.getTrendingSearches({ limit: 5 });
      if (res.success && res.data) {
        const trending: SearchSuggestion[] = res.data.map((text, i) => ({
          id: `trending-${i}`,
          type: 'trending',
          text
        }));
        setTrendingSearches(trending);
      }
    } catch (error) {
      console.error('Failed to load trending searches:', error);
    }
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsFocused(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Debounced search
  const debouncedSearch = useCallback(
    debounce((searchQuery: string) => {
      if (searchQuery.length >= 2) {
        // Simulate API call with mock data
        const mockResults: SearchSuggestion[] = [
          { id: "p1", type: "product", text: `${searchQuery} Pro`, subtitle: "Electronics" },
          { id: "p2", type: "product", text: `${searchQuery} Max`, subtitle: "Best seller" },
          { id: "c1", type: "category", text: `${searchQuery} Category`, subtitle: "25 products" },
          { id: "v1", type: "vendor", text: `${searchQuery} Vendor`, subtitle: "Verified seller" },
        ];
        setSuggestions(mockResults);
      } else {
        setSuggestions([]);
      }
    }, 300),
    []
  );

  useEffect(() => {
    if (externalSuggestions) {
      setSuggestions(externalSuggestions);
    } else {
      debouncedSearch(query);
    }
  }, [query, externalSuggestions, debouncedSearch]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      setIsFocused(false);
      if (onSearch) {
        onSearch(query);
      } else {
        router.push(`/products?search=${encodeURIComponent(query)}`);
      }
    }
  };

  const handleSuggestionClick = (suggestion: SearchSuggestion) => {
    setQuery(suggestion.text);
    setIsFocused(false);
    if (onSearch) {
      onSearch(suggestion.text);
    } else {
      router.push(`/products?search=${encodeURIComponent(suggestion.text)}`);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const items = getSuggestionItems();

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setSelectedIndex((prev) => (prev < items.length - 1 ? prev + 1 : prev));
        break;
      case "ArrowUp":
        e.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : -1));
        break;
      case "Enter":
        if (selectedIndex >= 0 && items[selectedIndex]) {
          e.preventDefault();
          handleSuggestionClick(items[selectedIndex]);
        }
        break;
      case "Escape":
        setIsFocused(false);
        inputRef.current?.blur();
        break;
    }
  };

  const getSuggestionItems = (): SearchSuggestion[] => {
    if (query.length >= 2) {
      return suggestions;
    }
    const items: SearchSuggestion[] = [];
    if (showRecent) items.push(...mockRecentSearches);
    if (showTrending) items.push(...trendingSearches);
    return items;
  };

  const showDropdown = isFocused && (query.length >= 2 || showRecent || showTrending);
  const items = getSuggestionItems();

  const variantClasses = {
    default: "h-11",
    hero: "h-14 text-lg",
    compact: "h-9 text-sm",
  };

  const iconSizes = {
    default: "h-5 w-5",
    hero: "h-6 w-6",
    compact: "h-4 w-4",
  };

  return (
    <div ref={containerRef} className={cn("relative w-full", className)}>
      <form onSubmit={handleSubmit}>
        <div className="relative">
          {/* Search Icon */}
          <Search className={cn(
            "absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 transition-colors",
            isFocused && "text-primary-500",
            iconSizes[variant]
          )} />

          {/* Input */}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className={cn(
              "w-full pl-12 pr-12 bg-white border border-slate-200 rounded-xl transition-all",
              "focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100",
              "placeholder:text-slate-400",
              variantClasses[variant],
              isFocused && showDropdown && "rounded-b-none border-b-transparent"
            )}
          />

          {/* Loading / Clear Button */}
          <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2">
            {isLoading && (
              <Loader2 className={cn("animate-spin text-slate-400", iconSizes[variant])} />
            )}
            {query && !isLoading && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  inputRef.current?.focus();
                }}
                className="p-1 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className={iconSizes[variant]} />
              </button>
            )}
          </div>
        </div>
      </form>

      {/* Dropdown */}
      {showDropdown && (
        <div className={cn(
          "absolute top-full left-0 right-0 bg-white border border-t-0 border-slate-200 rounded-b-xl shadow-lg z-50 max-h-[400px] overflow-y-auto",
          "animate-fade-in"
        )}>
          {/* Recent Searches */}
          {query.length < 2 && showRecent && mockRecentSearches.length > 0 && (
            <div className="p-2">
              <div className="flex items-center justify-between px-3 py-2">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Recent Searches
                </span>
                <button className="text-xs text-primary-600 hover:underline">
                  Clear
                </button>
              </div>
              {mockRecentSearches.map((item, index) => (
                <SuggestionItem
                  key={item.id}
                  suggestion={item}
                  isSelected={selectedIndex === index}
                  onClick={() => handleSuggestionClick(item)}
                />
              ))}
            </div>
          )}

          {/* Trending Searches */}
          {query.length < 2 && showTrending && trendingSearches.length > 0 && (
            <div className="p-2 border-t border-slate-100">
              <div className="px-3 py-2">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Trending Now
                </span>
              </div>
              {trendingSearches.map((item, index) => (
                <SuggestionItem
                  key={item.id}
                  suggestion={item}
                  isSelected={selectedIndex === (showRecent ? mockRecentSearches.length : 0) + index}
                  onClick={() => handleSuggestionClick(item)}
                />
              ))}
            </div>
          )}

          {/* Search Results */}
          {query.length >= 2 && (
            <div className="p-2">
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-primary-500" />
                </div>
              ) : suggestions.length > 0 ? (
                <>
                  {suggestions.map((item, index) => (
                    <SuggestionItem
                      key={item.id}
                      suggestion={item}
                      isSelected={selectedIndex === index}
                      onClick={() => handleSuggestionClick(item)}
                    />
                  ))}
                  <button
                    onClick={() => handleSubmit({ preventDefault: () => { } } as React.FormEvent)}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 text-primary-600 hover:bg-primary-50 rounded-lg transition-colors mt-2"
                  >
                    <span className="font-medium">See all results for &quot;{query}&quot;</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </>
              ) : (
                <div className="py-8 text-center text-slate-500">
                  No results found for &quot;{query}&quot;
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// Suggestion Item Component
function SuggestionItem({
  suggestion,
  isSelected,
  onClick,
}: {
  suggestion: SearchSuggestion;
  isSelected: boolean;
  onClick: () => void;
}) {
  const getIcon = () => {
    switch (suggestion.type) {
      case "recent":
        return <Clock className="h-4 w-4 text-slate-400" />;
      case "trending":
        return <TrendingUp className="h-4 w-4 text-orange-500" />;
      case "product":
        return <Package className="h-4 w-4 text-primary-500" />;
      default:
        return <Search className="h-4 w-4 text-slate-400" />;
    }
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors text-left",
        isSelected ? "bg-primary-50 text-primary-700" : "hover:bg-slate-50"
      )}
    >
      {getIcon()}
      <div className="flex-1 min-w-0">
        <p className={cn(
          "font-medium truncate",
          isSelected ? "text-primary-700" : "text-slate-900"
        )}>
          {suggestion.text}
        </p>
        {suggestion.subtitle && (
          <p className="text-sm text-slate-500 truncate">
            {suggestion.subtitle}
          </p>
        )}
      </div>
      <ArrowRight className={cn(
        "h-4 w-4 flex-shrink-0 transition-opacity",
        isSelected ? "opacity-100 text-primary-500" : "opacity-0"
      )} />
    </button>
  );
}

// Quick Search (Compact version for navbar)
export function QuickSearch({ className }: { className?: string }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className={cn(
          "flex items-center gap-2 px-4 py-2 bg-slate-100 rounded-xl text-slate-500 hover:bg-slate-200 transition-colors",
          className
        )}
      >
        <Search className="h-4 w-4" />
        <span className="text-sm">Search...</span>
        <kbd className="hidden lg:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-xs font-medium bg-white rounded border border-slate-200 text-slate-400">
          ⌘K
        </kbd>
      </button>

      {/* Search Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh] px-4">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setIsOpen(false)}
          />
          <div className="relative w-full max-w-2xl animate-scale-in">
            <SearchBar
              variant="hero"
              placeholder="Search for anything..."
            />
          </div>
        </div>
      )}
    </>
  );
}
