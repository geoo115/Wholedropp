"use client";

import { useState } from "react";
import { Star, ChevronLeft, ChevronRight, Quote } from "lucide-react";
import { cn } from "@/lib/utils";

interface Testimonial {
    id: number;
    quote: string;
    author: string;
    role: string;
    company: string;
    companyType: string;
    rating: number;
    savingsPercent: number;
    avatar?: string;
}

const testimonials: Testimonial[] = [
    {
        id: 1,
        quote: "We've cut our coffee costs by 35% since joining the platform. The group buying power is real, and the quality from verified vendors is consistently excellent.",
        author: "Sarah Mitchell",
        role: "Owner",
        company: "The Corner Cafe",
        companyType: "Coffee Shop",
        rating: 5,
        savingsPercent: 35,
    },
    {
        id: 2,
        quote: "The Net 30 payment terms have transformed our cash flow. We can stock up on inventory without the immediate financial pressure. Absolute game-changer.",
        author: "James Thompson",
        role: "Operations Director",
        company: "FreshBite Catering",
        companyType: "Catering Company",
        rating: 5,
        savingsPercent: 28,
    },
    {
        id: 3,
        quote: "Finally, a wholesale platform that understands UK businesses. The vendor vetting process gives us confidence in every order we place.",
        author: "Priya Patel",
        role: "Procurement Manager",
        company: "Urban Pantry Group",
        companyType: "Restaurant Chain",
        rating: 5,
        savingsPercent: 42,
    },
    {
        id: 4,
        quote: "Our packaging costs dropped by 30% overnight. The bulk buying discounts and next-day delivery mean we never run out of supplies.",
        author: "Michael O'Brien",
        role: "Founder",
        company: "EcoPack Solutions",
        companyType: "Eco-Friendly Retailer",
        rating: 5,
        savingsPercent: 30,
    },
];

interface TestimonialsProps {
    className?: string;
}

export function Testimonials({ className }: TestimonialsProps) {
    const [activeIndex, setActiveIndex] = useState(0);

    const nextSlide = () => {
        setActiveIndex((prev) => (prev + 1) % testimonials.length);
    };

    const prevSlide = () => {
        setActiveIndex((prev) => (prev - 1 + testimonials.length) % testimonials.length);
    };

    return (
        <section className={cn("py-20 bg-gradient-to-b from-white to-slate-50", className)}>
            <div className="container-width">
                {/* Section header */}
                <div className="text-center mb-16">
                    <span className="section-badge">Success Stories</span>
                    <h2 className="section-title">
                        Loved by Businesses Across the UK
                    </h2>
                    <p className="section-subtitle">
                        See how businesses like yours are saving thousands with group buying power.
                    </p>
                </div>

                {/* Testimonials carousel */}
                <div className="relative max-w-4xl mx-auto">
                    {/* Navigation buttons */}
                    <button
                        onClick={prevSlide}
                        className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 lg:-translate-x-16 z-10 w-12 h-12 rounded-full bg-white shadow-lg border border-slate-100 flex items-center justify-center text-slate-600 hover:text-primary-600 hover:border-primary-200 transition-all"
                        aria-label="Previous testimonial"
                    >
                        <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                        onClick={nextSlide}
                        className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 lg:translate-x-16 z-10 w-12 h-12 rounded-full bg-white shadow-lg border border-slate-100 flex items-center justify-center text-slate-600 hover:text-primary-600 hover:border-primary-200 transition-all"
                        aria-label="Next testimonial"
                    >
                        <ChevronRight className="h-5 w-5" />
                    </button>

                    {/* Testimonial card */}
                    <div className="overflow-hidden rounded-3xl bg-white shadow-xl border border-slate-100">
                        <div className="grid md:grid-cols-5">
                            {/* Left: Stats panel */}
                            <div className="md:col-span-2 bg-gradient-to-br from-primary-600 to-primary-700 p-8 text-white flex flex-col justify-center">
                                <div className="mb-6">
                                    <div className="text-6xl font-black mb-2">
                                        {testimonials[activeIndex].savingsPercent}%
                                    </div>
                                    <p className="text-primary-100 font-medium">Cost Savings Achieved</p>
                                </div>

                                <div className="flex items-center gap-1 mb-4">
                                    {[...Array(5)].map((_, i) => (
                                        <Star
                                            key={i}
                                            className={cn(
                                                "h-5 w-5",
                                                i < testimonials[activeIndex].rating
                                                    ? "text-amber-400 fill-amber-400"
                                                    : "text-primary-400"
                                            )}
                                        />
                                    ))}
                                </div>

                                <div className="text-sm text-primary-200">
                                    Verified Business
                                </div>
                            </div>

                            {/* Right: Quote content */}
                            <div className="md:col-span-3 p-8 md:p-10 flex flex-col justify-center">
                                <Quote className="h-10 w-10 text-primary-100 mb-4" />

                                <blockquote className="text-xl md:text-2xl text-slate-700 leading-relaxed mb-8 font-medium">
                                    {testimonials[activeIndex].quote}
                                </blockquote>

                                <div className="flex items-center gap-4">
                                    {/* Avatar placeholder */}
                                    <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary-100 to-primary-200 flex items-center justify-center">
                                        <span className="text-xl font-bold text-primary-600">
                                            {testimonials[activeIndex].author.charAt(0)}
                                        </span>
                                    </div>
                                    <div>
                                        <div className="font-semibold text-slate-900">
                                            {testimonials[activeIndex].author}
                                        </div>
                                        <div className="text-sm text-slate-500">
                                            {testimonials[activeIndex].role}, {testimonials[activeIndex].company}
                                        </div>
                                        <div className="text-xs text-slate-400 mt-0.5">
                                            {testimonials[activeIndex].companyType}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Dots indicator */}
                    <div className="flex items-center justify-center gap-2 mt-8">
                        {testimonials.map((_, idx) => (
                            <button
                                key={idx}
                                onClick={() => setActiveIndex(idx)}
                                className={cn(
                                    "w-2.5 h-2.5 rounded-full transition-all",
                                    idx === activeIndex
                                        ? "bg-primary-600 w-8"
                                        : "bg-slate-300 hover:bg-slate-400"
                                )}
                                aria-label={`Go to testimonial ${idx + 1}`}
                            />
                        ))}
                    </div>
                </div>

                {/* Bottom stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-16 max-w-4xl mx-auto">
                    {[
                        { value: "4.9/5", label: "Average Rating" },
                        { value: "500+", label: "Happy Businesses" },
                        { value: "£2M+", label: "Total Savings" },
                        { value: "98%", label: "Would Recommend" },
                    ].map((stat, idx) => (
                        <div key={idx} className="text-center p-6 bg-white rounded-2xl border border-slate-100">
                            <div className="text-2xl font-bold text-slate-900 mb-1">{stat.value}</div>
                            <div className="text-sm text-slate-500">{stat.label}</div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}

// Alternative: Grid layout testimonials
export function TestimonialsGrid({ className }: TestimonialsProps) {
    return (
        <section className={cn("py-20 bg-slate-50", className)}>
            <div className="container-width">
                <div className="text-center mb-12">
                    <span className="section-badge">Testimonials</span>
                    <h2 className="section-title">What Businesses Say</h2>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {testimonials.slice(0, 3).map((testimonial) => (
                        <div key={testimonial.id} className="testimonial-card">
                            <div className="flex items-center gap-1 mb-4">
                                {[...Array(5)].map((_, i) => (
                                    <Star
                                        key={i}
                                        className={cn(
                                            "h-4 w-4",
                                            i < testimonial.rating
                                                ? "text-amber-400 fill-amber-400"
                                                : "text-slate-200"
                                        )}
                                    />
                                ))}
                            </div>

                            <p className="text-slate-600 mb-6 leading-relaxed">
                                {testimonial.quote}
                            </p>

                            <div className="flex items-center gap-3 pt-4 border-t border-slate-100">
                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-100 to-primary-200 flex items-center justify-center">
                                    <span className="text-sm font-bold text-primary-600">
                                        {testimonial.author.charAt(0)}
                                    </span>
                                </div>
                                <div>
                                    <div className="font-semibold text-slate-900 text-sm">
                                        {testimonial.author}
                                    </div>
                                    <div className="text-xs text-slate-500">
                                        {testimonial.company}
                                    </div>
                                </div>
                                <div className="ml-auto">
                                    <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">
                                        -{testimonial.savingsPercent}% costs
                                    </span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
