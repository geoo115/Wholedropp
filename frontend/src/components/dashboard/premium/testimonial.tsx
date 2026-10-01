/**
 * Premium Testimonial Component
 * 
 * Customer testimonial cards with:
 * - Quote text with styling
 * - Author name and role
 * - Optional avatar image
 * - Star rating display
 * - Hover effect
 */

"use client";

import { Star } from "lucide-react";
import Image from "next/image";

interface PremiumTestimonialProps {
    quote: string;
    author: string;
    role: string;
    company?: string;
    avatar?: string;
    rating?: number;
    className?: string;
}

export function PremiumTestimonial({
    quote,
    author,
    role,
    company,
    avatar,
    rating = 5,
    className = "",
}: PremiumTestimonialProps) {
    return (
        <div
            className={`
        bg-white rounded-2xl p-8 border border-slate-200
        hover:shadow-xl hover:border-primary-200
        transition-all duration-300 ease-premium
        ${className}
      `}
        >
            {/* Star Rating */}
            {rating > 0 && (
                <div className="flex gap-1 mb-4">
                    {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                            key={i}
                            className={`h-5 w-5 ${i < rating
                                    ? "text-amber-500 fill-amber-500"
                                    : "text-slate-300"
                                }`}
                        />
                    ))}
                </div>
            )}

            {/* Quote */}
            <blockquote className="text-lg text-slate-700 leading-relaxed mb-6 italic">
                "{quote}"
            </blockquote>

            {/* Author Info */}
            <div className="flex items-center gap-4">
                {avatar ? (
                    <div className="relative w-12 h-12 rounded-full overflow-hidden bg-slate-100 shrink-0">
                        <Image
                            src={avatar}
                            alt={author}
                            fill
                            className="object-cover"
                        />
                    </div>
                ) : (
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary-500 to-indigo-500 flex items-center justify-center text-white font-bold shrink-0">
                        {author.charAt(0)}
                    </div>
                )}

                <div>
                    <p className="font-semibold text-slate-900">{author}</p>
                    <p className="text-sm text-slate-500">
                        {role}
                        {company && ` • ${company}`}
                    </p>
                </div>
            </div>
        </div>
    );
}
