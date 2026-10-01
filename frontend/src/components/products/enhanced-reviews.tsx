'use client';

import { useState } from 'react';
import { Star, ThumbsUp, CheckCircle, Filter, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface Review {
    id: number;
    author: string;
    avatar?: string;
    rating: number;
    date: string;
    verified: boolean;
    title: string;
    content: string;
    helpful: number;
    images?: string[];
}

interface EnhancedReviewsProps {
    averageRating: number;
    totalReviews: number;
    ratingBreakdown: { [key: number]: number }; // { 5: 120, 4: 45, 3: 10, 2: 3, 1: 2 }
    reviews: Review[];
}

type SortOption = 'recent' | 'highest' | 'lowest' | 'helpful';
type FilterRating = 'all' | 1 | 2 | 3 | 4 | 5;

export function EnhancedReviews({
    averageRating,
    totalReviews,
    ratingBreakdown,
    reviews: initialReviews
}: EnhancedReviewsProps) {
    const [sortBy, setSortBy] = useState<SortOption>('helpful');
    const [filterRating, setFilterRating] = useState<FilterRating>('all');
    const [visibleReviews, setVisibleReviews] = useState(5);
    const [helpfulClicked, setHelpfulClicked] = useState<Set<number>>(new Set());

    // Filter and sort reviews
    const filteredReviews = initialReviews
        .filter(review => filterRating === 'all' || review.rating === filterRating)
        .sort((a, b) => {
            switch (sortBy) {
                case 'recent':
                    return new Date(b.date).getTime() - new Date(a.date).getTime();
                case 'highest':
                    return b.rating - a.rating;
                case 'lowest':
                    return a.rating - b.rating;
                case 'helpful':
                    return b.helpful - a.helpful;
                default:
                    return 0;
            }
        });

    const displayedReviews = filteredReviews.slice(0, visibleReviews);

    const handleHelpful = (reviewId: number) => {
        setHelpfulClicked(prev => {
            const newSet = new Set(prev);
            if (newSet.has(reviewId)) {
                newSet.delete(reviewId);
            } else {
                newSet.add(reviewId);
            }
            return newSet;
        });
    };

    return (
        <div className="space-y-6">
            {/* Rating Summary */}
            <div className="bg-slate-50 rounded-xl p-6">
                <div className="grid md:grid-cols-2 gap-6">
                    {/* Overall Rating */}
                    <div className="text-center md:text-left">
                        <div className="flex items-baseline gap-2 justify-center md:justify-start">
                            <span className="text-5xl font-bold text-slate-900">{averageRating.toFixed(1)}</span>
                            <span className="text-slate-500">out of 5</span>
                        </div>
                        <div className="flex items-center gap-1 mt-2 justify-center md:justify-start">
                            {[...Array(5)].map((_, i) => (
                                <Star
                                    key={i}
                                    className={cn(
                                        "w-5 h-5",
                                        i < Math.floor(averageRating)
                                            ? "fill-yellow-400 text-yellow-400"
                                            : "text-slate-300"
                                    )}
                                />
                            ))}
                        </div>
                        <p className="text-sm text-slate-600 mt-1">
                            Based on {totalReviews} reviews
                        </p>
                    </div>

                    {/* Rating Breakdown */}
                    <div className="space-y-2">
                        {[5, 4, 3, 2, 1].map((rating) => {
                            const count = ratingBreakdown[rating] || 0;
                            const percentage = totalReviews > 0 ? (count / totalReviews) * 100 : 0;

                            // Explicitly cast rating to match FilterRating numbers
                            const numericRating = rating as 1 | 2 | 3 | 4 | 5;

                            return (
                                <button
                                    key={rating}
                                    onClick={() => setFilterRating(filterRating === numericRating ? 'all' : numericRating)}
                                    className={cn(
                                        "w-full flex items-center gap-2 text-sm hover:bg-white/50 rounded-lg p-1.5 transition-colors",
                                        filterRating === numericRating && "bg-white ring-2 ring-primary-500"
                                    )}
                                >
                                    <span className="flex items-center gap-0.5 w-12 shrink-0">
                                        <span className="font-medium">{rating}</span>
                                        <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                                    </span>
                                    <div className="flex-1 bg-slate-200 rounded-full h-2 overflow-hidden">
                                        <div
                                            className="bg-yellow-400 h-full transition-all duration-500"
                                            style={{ width: `${percentage}%` }}
                                        />
                                    </div>
                                    <span className="text-slate-600 w-12 text-right">{count}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Filters and Sort */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <Filter className="w-4 h-4 text-slate-500" />
                    <span className="text-sm font-medium text-slate-700">
                        {filterRating === 'all'
                            ? `All Reviews (${filteredReviews.length})`
                            : `${filterRating} Star Reviews (${filteredReviews.length})`
                        }
                    </span>
                </div>

                <div className="flex items-center gap-2">
                    <span className="text-sm text-slate-600">Sort by:</span>
                    <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as SortOption)}
                        className="text-sm border border-slate-300 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary-500"
                    >
                        <option value="helpful">Most Helpful</option>
                        <option value="recent">Most Recent</option>
                        <option value="highest">Highest Rating</option>
                        <option value="lowest">Lowest Rating</option>
                    </select>
                </div>
            </div>

            {/* Reviews List */}
            <div className="space-y-4">
                {displayedReviews.map((review) => (
                    <div key={review.id} className="bg-white border border-slate-200 rounded-xl p-6 hover:shadow-md transition-shadow">
                        {/* Review Header */}
                        <div className="flex items-start justify-between gap-4 mb-3">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-semibold text-sm shrink-0">
                                    {review.author[0]}
                                </div>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="font-semibold text-slate-900">{review.author}</span>
                                        {review.verified && (
                                            <span className="inline-flex items-center gap-1 text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">
                                                <CheckCircle className="w-3 h-3" />
                                                Verified Purchase
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-sm text-slate-500">{review.date}</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-1">
                                {[...Array(5)].map((_, i) => (
                                    <Star
                                        key={i}
                                        className={cn(
                                            "w-4 h-4",
                                            i < review.rating
                                                ? "fill-yellow-400 text-yellow-400"
                                                : "text-slate-300"
                                        )}
                                    />
                                ))}
                            </div>
                        </div>

                        {/* Review Content */}
                        <h4 className="font-semibold text-slate-900 mb-2">{review.title}</h4>
                        <p className="text-slate-600 leading-relaxed mb-3">{review.content}</p>

                        {/* Review Images */}
                        {review.images && review.images.length > 0 && (
                            <div className="flex gap-2 mb-3">
                                {review.images.map((image, idx) => (
                                    <div key={idx} className="relative w-20 h-20 rounded-lg overflow-hidden border border-slate-200">
                                        <img src={image} alt={`Review image ${idx + 1}`} className="w-full h-full object-cover" />
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Helpful Buttons */}
                        <div className="flex items-center gap-4 pt-3 border-t border-slate-100">
                            <span className="text-sm text-slate-600">Was this helpful?</span>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => handleHelpful(review.id)}
                                    className={cn(
                                        "flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors",
                                        helpfulClicked.has(review.id)
                                            ? "bg-primary-100 text-primary-700"
                                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                    )}
                                >
                                    <ThumbsUp className="w-4 h-4" />
                                    <span>{review.helpful + (helpfulClicked.has(review.id) ? 1 : 0)}</span>
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Load More */}
            {filteredReviews.length > visibleReviews && (
                <div className="text-center">
                    <Button
                        variant="outline"
                        onClick={() => setVisibleReviews(prev => prev + 5)}
                        className="gap-2"
                    >
                        Load More Reviews
                        <ChevronDown className="w-4 h-4" />
                    </Button>
                </div>
            )}

            {/* No Reviews Message */}
            {filteredReviews.length === 0 && (
                <div className="text-center py-8">
                    <p className="text-slate-500">No reviews match your filter. Try selecting a different rating.</p>
                    <Button
                        variant="ghost"
                        onClick={() => setFilterRating('all')}
                        className="mt-2"
                    >
                        View All Reviews
                    </Button>
                </div>
            )}
        </div>
    );
}
