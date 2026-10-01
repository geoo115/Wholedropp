"use client";

import { useState, useEffect } from "react";
import { Star, ThumbsUp, CheckCircle2, Camera, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";

interface Review {
    id: number;
    author: string;
    business: string;
    rating: number;
    date: string;
    title: string;
    content: string;
    helpful: number;
    verified: boolean;
    images?: string[];
}

interface ProductReviewsProps {
    productId: number;
    averageRating?: number;
    totalReviews?: number;
}

// Mock reviews
const mockReviews: Review[] = [
    {
        id: 1,
        author: "Sarah M.",
        business: "Sunrise Café",
        rating: 5,
        date: "2 weeks ago",
        title: "Excellent quality, great value",
        content: "We've been ordering this regularly for our café. The quality is consistently excellent and our customers love it. The bulk pricing makes it very competitive compared to other suppliers.",
        helpful: 12,
        verified: true,
    },
    {
        id: 2,
        author: "James T.",
        business: "Corner Shop Express",
        rating: 4,
        date: "1 month ago",
        title: "Good product, fast delivery",
        content: "Delivery was next-day as promised. Product quality is good. Only minor issue was packaging could be more secure for shipping.",
        helpful: 8,
        verified: true,
    },
    {
        id: 3,
        author: "Emma W.",
        business: "The Local Deli",
        rating: 5,
        date: "1 month ago",
        title: "Best supplier we've found",
        content: "After trying many suppliers, this is by far the best. Great product, competitive pricing with volume discounts, and the NET30 terms really help with cash flow.",
        helpful: 15,
        verified: true,
    },
];

export function ProductReviews({ productId, averageRating = 4.7, totalReviews = 156 }: ProductReviewsProps) {
    const [showAll, setShowAll] = useState(false);
    const [reviews, setReviews] = useState<Review[]>([]);
    const [loading, setLoading] = useState(true);
    const [ratingBreakdown, setRatingBreakdown] = useState<{ stars: number; percentage: number }[]>([]);
    const [actualAvgRating, setActualAvgRating] = useState(averageRating);
    const [actualTotalReviews, setActualTotalReviews] = useState(totalReviews);

    useEffect(() => {
        loadReviews();
    }, [productId]);

    const loadReviews = async () => {
        setLoading(true);
        try {
            const res = await api.getProductReviews(productId, { page: 1, limit: 10 });

            if (res.success && res.data) {
                const mappedReviews: Review[] = res.data.reviews.map(r => ({
                    id: r.id,
                    author: r.author,
                    business: '', // Backend doesn't provide business name
                    rating: r.rating,
                    date: r.date,
                    title: r.title,
                    content: r.content,
                    helpful: r.helpful,
                    verified: r.verified,
                }));
                setReviews(mappedReviews);
                setActualAvgRating(res.data.average_rating);
                setActualTotalReviews(res.data.total_reviews);

                // Convert rating breakdown to percentage
                const total = res.data.total_reviews;
                const breakdown = Object.entries(res.data.rating_breakdown).map(([stars, count]) => ({
                    stars: parseInt(stars),
                    percentage: total > 0 ? Math.round((count as number / total) * 100) : 0
                })).sort((a, b) => b.stars - a.stars);
                setRatingBreakdown(breakdown);
            }
        } catch (error) {
            console.error('Failed to load reviews:', error);
            // Keep default values on error
        } finally {
            setLoading(false);
        }
    };

    const displayedReviews = showAll ? reviews : reviews.slice(0, 2);

    const renderStars = (rating: number) => {
        return (
            <div className="flex gap-0.5">
                {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                        key={star}
                        className={`h-4 w-4 ${star <= rating ? "text-yellow-400 fill-yellow-400" : "text-slate-200"
                            }`}
                    />
                ))}
            </div>
        );
    };



    return (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            {/* Header */}
            <div className="p-6 border-b border-slate-100">
                <div className="flex items-start justify-between">
                    <div>
                        <h3 className="text-xl font-bold text-slate-900">Customer Reviews</h3>
                        <div className="flex items-center gap-3 mt-2">
                            <span className="text-4xl font-bold text-slate-900">{actualAvgRating.toFixed(1)}</span>
                            <div>
                                {renderStars(Math.round(actualAvgRating))}
                                <p className="text-sm text-slate-500 mt-1">Based on {actualTotalReviews} verified orders</p>
                            </div>
                        </div>
                    </div>
                    <Button variant="secondary" size="sm">
                        <Camera className="h-4 w-4 mr-2" />
                        Write Review
                    </Button>
                </div>

                {/* Rating Breakdown */}
                <div className="mt-4 space-y-2">
                    {ratingBreakdown.map(({ stars, percentage }) => (
                        <div key={stars} className="flex items-center gap-3 text-sm">
                            <span className="w-12 text-slate-600">{stars} star</span>
                            <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-yellow-400 rounded-full"
                                    style={{ width: `${percentage}%` }}
                                />
                            </div>
                            <span className="w-10 text-right text-slate-500">{percentage}%</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Reviews List */}
            <div className="divide-y divide-slate-100">
                {displayedReviews.map((review) => (
                    <div key={review.id} className="p-6">
                        <div className="flex items-start justify-between mb-3">
                            <div>
                                <div className="flex items-center gap-2">
                                    <span className="font-semibold text-slate-900">{review.author}</span>
                                    {review.verified && (
                                        <Badge variant="success" size="xs" className="gap-1">
                                            <CheckCircle2 className="h-3 w-3" />
                                            Verified Buyer
                                        </Badge>
                                    )}
                                </div>
                                <p className="text-sm text-slate-500">{review.business} • {review.date}</p>
                            </div>
                            {renderStars(review.rating)}
                        </div>

                        <h4 className="font-semibold text-slate-900 mb-2">{review.title}</h4>
                        <p className="text-slate-600 leading-relaxed text-sm">{review.content}</p>

                        <div className="flex items-center gap-4 mt-4">
                            <button className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-primary-600 transition-colors">
                                <ThumbsUp className="h-4 w-4" />
                                Helpful ({review.helpful})
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {/* Show More */}
            {!loading && reviews.length > 2 && (
                <div className="p-4 border-t border-slate-100 bg-slate-50">
                    <button
                        onClick={() => setShowAll(!showAll)}
                        className="w-full flex items-center justify-center gap-2 text-sm font-semibold text-primary-600 hover:text-primary-700"
                    >
                        {showAll ? (
                            <>Show Less <ChevronUp className="h-4 w-4" /></>
                        ) : (
                            <>Show All {actualTotalReviews} Reviews <ChevronDown className="h-4 w-4" /></>
                        )}
                    </button>
                </div>
            )}
        </div>
    );
}
