/**
 * AI Support Suggestions Component
 * 
 * Provides AI-powered suggestions before creating a support ticket
 * Reduces ticket volume by offering instant solutions
 */

"use client";

import { useState } from "react";
import { Sparkles, Search, ArrowRight, ExternalLink, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Suggestion {
    id: number;
    question: string;
    answer: string;
    articleUrl?: string;
    relevance: number;
}

interface AISuggestionsProps {
    query: string;
    onSelectSuggestion?: (suggestion: Suggestion) => void;
    className?: string;
}

export function AISuggestions({ query, onSelectSuggestion, className = "" }: AISuggestionsProps) {
    const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
    const [loading, setLoading] = useState(false);

    const mockSuggestions: Suggestion[] = [
        {
            id: 1,
            question: "How do I track my order?",
            answer: "You can track your order in real-time by going to Dashboard > Orders and clicking on your order number. You'll see the current status and estimated delivery time.",
            articleUrl: "/help/tracking-orders",
            relevance: 95,
        },
        {
            id: 2,
            question: "What payment methods do you accept?",
            answer: "We accept credit/debit cards, bank transfers, and offer NET-30 terms for eligible businesses. You can also use your credit account for instant approval.",
            articleUrl: "/help/payment-methods",
            relevance: 88,
        },
        {
            id: 3,
            question: "How do I request a refund?",
            answer: "To request a refund, go to your order details and click 'Request Refund'. Upload photos if there was damage, and our team will review within 24 hours.",
            articleUrl: "/help/refunds",
            relevance: 82,
        },
    ];

    // Simulate AI search
    useState(() => {
        if (query && query.length > 3) {
            setLoading(true);
            setTimeout(() => {
                setSuggestions(mockSuggestions);
                setLoading(false);
            }, 1000);
        } else {
            setSuggestions([]);
        }
    });

    if (!query || query.length < 3) {
        return (
            <div className={`p-8 text-center ${className}`}>
                <div className="w-16 h-16 bg-gradient-to-br from-purple-100 to-pink-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <Sparkles className="h-8 w-8 text-purple-600" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">AI-Powered Support</h3>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                    Type your question and our AI will suggest instant solutions based on our knowledge base
                </p>
            </div>
        );
    }

    return (
        <div className={className}>
            {/* Header */}
            <div className="flex items-center gap-2 mb-4 px-4 py-3 bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl border border-purple-200">
                <Sparkles className="h-5 w-5 text-purple-600 animate-pulse" />
                <p className="text-sm font-semibold text-purple-900">
                    {loading ? "Searching for solutions..." : `Found ${suggestions.length} suggestions`}
                </p>
            </div>

            {/* Loading State */}
            {loading && (
                <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                        <div key={i} className="p-4 bg-slate-50 border border-slate-200 rounded-xl animate-pulse">
                            <div className="h-4 bg-slate-200 rounded w-3/4 mb-2" />
                            <div className="h-3 bg-slate-200 rounded w-full mb-1" />
                            <div className="h-3 bg-slate-200 rounded w-2/3" />
                        </div>
                    ))}
                </div>
            )}

            {/* Suggestions */}
            {!loading && suggestions.length > 0 && (
                <div className="space-y-3">
                    {suggestions.map((suggestion) => (
                        <div
                            key={suggestion.id}
                            className="group p-4 bg-white border border-slate-200 rounded-xl hover:border-purple-300 hover:shadow-md transition-all cursor-pointer"
                            onClick={() => onSelectSuggestion?.(suggestion)}
                        >
                            {/* Relevance Badge */}
                            <div className="flex items-start justify-between gap-3 mb-2">
                                <h4 className="font-semibold text-slate-900 group-hover:text-purple-600 transition-colors flex items-center gap-2">
                                    <HelpCircle className="h-4 w-4 flex-shrink-0" />
                                    {suggestion.question}
                                </h4>
                                <span className="px-2 py-0.5 bg-purple-100 text-purple-700 text-xs font-bold rounded-full flex-shrink-0">
                                    {suggestion.relevance}% match
                                </span>
                            </div>

                            <p className="text-sm text-slate-600 mb-3 line-clamp-2">{suggestion.answer}</p>

                            <div className="flex items-center justify-between">
                                {suggestion.articleUrl && (
                                    <a
                                        href={suggestion.articleUrl}
                                        className="text-xs text-purple-600 hover:text-purple-700 font-medium flex items-center gap-1"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        Read full article
                                        <ExternalLink className="h-3 w-3" />
                                    </a>
                                )}
                                <button className="text-xs text-slate-500 hover:text-slate-700 font-medium flex items-center gap-1 ml-auto">
                                    Was this helpful?
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* No Results */}
            {!loading && suggestions.length === 0 && query.length > 3 && (
                <div className="p-8 text-center">
                    <Search className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                    <p className="text-sm text-slate-600 mb-4">
                        No suggestions found for "{query}"
                    </p>
                    <Button size="sm" variant="outline">
                        Create Support Ticket
                        <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                </div>
            )}

            {/* Footer CTA */}
            {!loading && suggestions.length > 0 && (
                <div className="mt-4 p-4 bg-slate-50 border border-slate-200 rounded-xl text-center">
                    <p className="text-sm text-slate-600 mb-3">Still need help?</p>
                    <Button size="sm" variant="outline" className="w-full">
                        Create Support Ticket
                        <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                </div>
            )}
        </div>
    );
}
