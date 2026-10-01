"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const slides = [
    {
        id: 1,
        title: "Wholesale Coffee Beans",
        subtitle: "Premium roasts from top suppliers. Save up to 20% on bulk orders.",
        cta: "Shop Coffee",
        href: "/products?category=Coffee",
        image: "https://images.unsplash.com/photo-1497935586351-b67a49e012bf?q=80&w=2071&auto=format&fit=crop",
        color: "bg-amber-900",
        textColor: "text-amber-50"
    },
    {
        id: 2,
        title: "Eco-Friendly Packaging",
        subtitle: "Sustainable cups, lids, and containers. Fully compostable options available.",
        cta: "View Catalog",
        href: "/products?search=packaging",
        image: "https://images.unsplash.com/photo-1605642998829-459196b05423?q=80&w=2070&auto=format&fit=crop",
        color: "bg-emerald-800",
        textColor: "text-emerald-50"
    },
    {
        id: 3,
        title: "Oat Milk Special",
        subtitle: "Buy 10 cases, get 1 free. Stock up on barista-grade oat milk.",
        cta: "Claim Deal",
        href: "/products?search=oat+milk",
        image: "https://images.unsplash.com/photo-1603569283847-aa295f0d016a?q=80&w=1972&auto=format&fit=crop",
        color: "bg-slate-900",
        textColor: "text-white"
    }
];

export function MarketplaceHero() {
    const [currentSlide, setCurrentSlide] = useState(0);

    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentSlide((prev) => (prev + 1) % slides.length);
        }, 5000);
        return () => clearInterval(timer);
    }, []);

    const nextSlide = () => setCurrentSlide((prev) => (prev + 1) % slides.length);
    const prevSlide = () => setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);

    return (
        <section className="relative w-full overflow-hidden sm:rounded-2xl mx-auto container-width mt-6 sm:mt-8 shadow-sm">
            <div
                className="flex transition-transform duration-700 ease-in-out h-[400px] sm:h-[500px]"
                style={{ transform: `translateX(-${currentSlide * 100}%)` }}
            >
                {slides.map((slide) => (
                    <div key={slide.id} className={cn("w-full flex-shrink-0 relative flex items-center", slide.color)}>
                        {/* Background Image Overlay */}
                        <div className="absolute inset-0 z-0 opacity-40">
                            <Image
                                src={slide.image}
                                alt={slide.title}
                                fill
                                className="object-cover"
                                priority={slide.id === 1}
                            />
                        </div>
                        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent z-10" />

                        {/* Content */}
                        <div className="relative z-20 container mx-auto px-6 sm:px-12 lg:px-20 text-white max-w-2xl">
                            <span className="inline-block px-3 py-1 bg-white/20 backdrop-blur-sm rounded-full text-xs font-bold uppercase tracking-wider mb-4 border border-white/30">
                                Featured Deal
                            </span>
                            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black mb-6 tracking-tight leading-tight">
                                {slide.title}
                            </h1>
                            <p className="text-lg sm:text-xl text-white/90 mb-8 leading-relaxed max-w-lg">
                                {slide.subtitle}
                            </p>
                            <Link href={slide.href}>
                                <Button size="xl" className="bg-white text-slate-900 hover:bg-white/90 border-none font-bold text-lg px-8">
                                    {slide.cta}
                                    <ArrowRight className="ml-2 h-5 w-5" />
                                </Button>
                            </Link>
                        </div>
                    </div>
                ))}
            </div>

            {/* Controls */}
            <button
                onClick={prevSlide}
                className="absolute left-4 top-1/2 -translate-y-1/2 z-30 p-2 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-white transition-all hidden sm:flex"
            >
                <ChevronLeft className="h-6 w-6" />
            </button>
            <button
                onClick={nextSlide}
                className="absolute right-4 top-1/2 -translate-y-1/2 z-30 p-2 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-white transition-all hidden sm:flex"
            >
                <ChevronRight className="h-6 w-6" />
            </button>

            {/* Dots */}
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30 flex gap-2">
                {slides.map((_, idx) => (
                    <button
                        key={idx}
                        onClick={() => setCurrentSlide(idx)}
                        className={cn(
                            "w-2.5 h-2.5 rounded-full transition-all duration-300 border border-white/50",
                            currentSlide === idx ? "bg-white w-8" : "bg-white/30 hover:bg-white/50"
                        )}
                        aria-label={`Go to slide ${idx + 1}`}
                    />
                ))}
            </div>
        </section>
    );
}
