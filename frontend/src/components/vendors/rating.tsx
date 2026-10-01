"use client";

import { useState } from "react";
import { Star, StarHalf, ThumbsUp, MessageSquare, TrendingUp, Award, Shield, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

// Star Rating Display
interface StarRatingProps {
    rating: number;
    maxRating?: number;
    size?: "sm" | "md" | "lg";
    showValue?: boolean;
    className?: string;
}

export function StarRating({
    rating,
    maxRating = 5,
    size = "md",
    showValue = false,
    className
}: StarRatingProps) {
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    const emptyStars = maxRating - fullStars - (hasHalfStar ? 1 : 0);

    const sizeClasses = {
        sm: "h-3 w-3",
        md: "h-4 w-4",
        lg: "h-5 w-5",
    };

    return (
        <div className={cn("flex items-center gap-0.5", className)}>
            {[...Array(fullStars)].map((_, i) => (
                <Star key={`full-${i}`} className={cn(sizeClasses[size], "fill-amber-400 text-amber-400")} />
            ))}
            {hasHalfStar && (
                <StarHalf className={cn(sizeClasses[size], "fill-amber-400 text-amber-400")} />
            )}
            {[...Array(emptyStars)].map((_, i) => (
                <Star key={`empty-${i}`} className={cn(sizeClasses[size], "text-slate-200")} />
            ))}
            {showValue && (
                <span className={cn(
                    "ml-1 font-semibold text-slate-700",
                    size === "sm" ? "text-xs" : size === "md" ? "text-sm" : "text-base"
                )}>
                    {rating.toFixed(1)}
                </span>
            )}
        </div>
    );
}

// Interactive Star Rating Input
interface StarRatingInputProps {
    value: number;
    onChange: (value: number) => void;
    size?: "md" | "lg";
    className?: string;
}

export function StarRatingInput({ value, onChange, size = "lg", className }: StarRatingInputProps) {
    const [hoverValue, setHoverValue] = useState(0);

    const sizeClasses = {
        md: "h-6 w-6",
        lg: "h-8 w-8",
    };

    return (
        <div className={cn("flex items-center gap-1", className)}>
            {[1, 2, 3, 4, 5].map((star) => (
                <button
                    key={star}
                    type="button"
                    onMouseEnter={() => setHoverValue(star)}
                    onMouseLeave={() => setHoverValue(0)}
                    onClick={() => onChange(star)}
                    className="transition-transform hover:scale-110"
                >
                    <Star
                        className={cn(
                            sizeClasses[size],
                            "transition-colors",
                            (hoverValue || value) >= star
                                ? "fill-amber-400 text-amber-400"
                                : "text-slate-300"
                        )}
                    />
                </button>
            ))}
        </div>
    );
}

// Vendor Rating Summary Card
interface VendorRatingCardProps {
    vendorId: number;
    rating: number;
    totalReviews?: number;
    metrics?: {
        onTimeDelivery: number;
        productQuality: number;
        communication: number;
        valueForMoney: number;
    };
    badges?: string[];
    className?: string;
}

export function VendorRatingCard({
    vendorId,
    rating,
    totalReviews = 0,
    metrics,
    badges = [],
    className,
}: VendorRatingCardProps) {
    const defaultMetrics = {
        onTimeDelivery: 95,
        productQuality: 92,
        communication: 88,
        valueForMoney: 90,
    };

    const m = metrics || defaultMetrics;

    return (
        <Card className={className}>
            <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center gap-2">
                    <Award className="h-5 w-5 text-amber-500" />
                    Vendor Rating
                </CardTitle>
            </CardHeader>
            <CardContent>
                {/* Main Rating */}
                <div className="flex items-center gap-4 mb-6">
                    <div className="text-4xl font-bold text-slate-900">{rating.toFixed(1)}</div>
                    <div>
                        <StarRating rating={rating} size="lg" />
                        <p className="text-sm text-slate-500 mt-1">
                            Based on {totalReviews} review{totalReviews !== 1 ? "s" : ""}
                        </p>
                    </div>
                </div>

                {/* Metrics */}
                <div className="space-y-3 mb-4">
                    <MetricBar icon={Clock} label="On-Time Delivery" value={m.onTimeDelivery} />
                    <MetricBar icon={Star} label="Product Quality" value={m.productQuality} />
                    <MetricBar icon={MessageSquare} label="Communication" value={m.communication} />
                    <MetricBar icon={TrendingUp} label="Value for Money" value={m.valueForMoney} />
                </div>

                {/* Badges */}
                {badges.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-4 border-t border-slate-100">
                        {badges.map((badge) => (
                            <Badge key={badge} className="bg-emerald-100 text-emerald-700">
                                <Shield className="h-3 w-3 mr-1" />
                                {badge}
                            </Badge>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

function MetricBar({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: number }) {
    return (
        <div className="flex items-center gap-3">
            <Icon className="h-4 w-4 text-slate-400 flex-shrink-0" />
            <div className="flex-1">
                <div className="flex justify-between text-sm mb-1">
                    <span className="text-slate-600">{label}</span>
                    <span className="font-semibold text-slate-900">{value}%</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                        className={cn(
                            "h-full rounded-full transition-all",
                            value >= 90 ? "bg-emerald-500" : value >= 70 ? "bg-amber-500" : "bg-red-500"
                        )}
                        style={{ width: `${value}%` }}
                    />
                </div>
            </div>
        </div>
    );
}

// Quick Review Form
interface QuickReviewFormProps {
    vendorId: number;
    orderId?: number;
    onSubmit?: (review: { rating: number; comment: string }) => void;
    className?: string;
}

export function QuickReviewForm({ vendorId, orderId, onSubmit, className }: QuickReviewFormProps) {
    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (rating === 0) {
            toast.error("Please select a rating");
            return;
        }

        setSubmitting(true);

        // In real app, would call API
        await new Promise(resolve => setTimeout(resolve, 1000));

        onSubmit?.({ rating, comment });
        toast.success("Thank you for your feedback!");
        setRating(0);
        setComment("");
        setSubmitting(false);
    };

    return (
        <Card className={className}>
            <CardHeader>
                <CardTitle className="text-lg">Rate Your Experience</CardTitle>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit}>
                    <div className="mb-4">
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                            How would you rate this vendor?
                        </label>
                        <StarRatingInput value={rating} onChange={setRating} />
                    </div>

                    <div className="mb-4">
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                            Comments (optional)
                        </label>
                        <textarea
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            placeholder="Share your experience..."
                            rows={3}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary-500 resize-none"
                        />
                    </div>

                    <Button type="submit" className="w-full" disabled={submitting || rating === 0}>
                        {submitting ? "Submitting..." : "Submit Review"}
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
}

// Compact Rating Badge (for product cards, vendor listings)
interface RatingBadgeProps {
    rating: number;
    reviewCount?: number;
    size?: "sm" | "md";
    className?: string;
}

export function RatingBadge({ rating, reviewCount, size = "sm", className }: RatingBadgeProps) {
    if (rating === 0) return null;

    return (
        <div className={cn(
            "inline-flex items-center gap-1 px-2 py-1 rounded-full bg-amber-50",
            className
        )}>
            <Star className={cn(
                "fill-amber-400 text-amber-400",
                size === "sm" ? "h-3 w-3" : "h-4 w-4"
            )} />
            <span className={cn(
                "font-semibold text-amber-700",
                size === "sm" ? "text-xs" : "text-sm"
            )}>
                {rating.toFixed(1)}
            </span>
            {reviewCount !== undefined && (
                <span className={cn(
                    "text-amber-600",
                    size === "sm" ? "text-xs" : "text-sm"
                )}>
                    ({reviewCount})
                </span>
            )}
        </div>
    );
}

// Vendor Trust Indicators
interface TrustIndicatorsProps {
    verified?: boolean;
    yearsActive?: number;
    ordersFulfilled?: number;
    responseTime?: string;
    className?: string;
}

export function TrustIndicators({
    verified = true,
    yearsActive = 3,
    ordersFulfilled = 500,
    responseTime = "< 2 hours",
    className,
}: TrustIndicatorsProps) {
    return (
        <div className={cn("flex flex-wrap gap-3", className)}>
            {verified && (
                <Badge className="bg-emerald-100 text-emerald-700">
                    <Shield className="h-3 w-3 mr-1" />
                    Verified Vendor
                </Badge>
            )}
            <Badge className="bg-blue-100 text-blue-700">
                <Clock className="h-3 w-3 mr-1" />
                {yearsActive}+ years
            </Badge>
            <Badge className="bg-purple-100 text-purple-700">
                <ThumbsUp className="h-3 w-3 mr-1" />
                {ordersFulfilled}+ orders
            </Badge>
            <Badge className="bg-amber-100 text-amber-700">
                <MessageSquare className="h-3 w-3 mr-1" />
                Responds {responseTime}
            </Badge>
        </div>
    );
}
