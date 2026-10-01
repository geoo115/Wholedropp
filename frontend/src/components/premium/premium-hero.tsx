"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowRight, Sparkles, Shield, Truck, CreditCard, Building2, Package, Coffee, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AnimatedCounter } from "@/components/premium/animated-counter";
import { cn } from "@/lib/utils";

interface PremiumHeroProps {
    className?: string;
}

const rotatingWords = [
    { text: "Wholesale Prices", color: "from-emerald-600 to-teal-600" },
    { text: "Group Buying Power", color: "from-blue-600 to-indigo-600" },
    { text: "Verified UK Vendors", color: "from-purple-600 to-pink-600" },
    { text: "30-Day Payment Terms", color: "from-amber-600 to-orange-600" },
];

const floatingProducts = [
    {
        name: "Premium Coffee",
        price: "£12.99",
        saving: "32% off",
        icon: Coffee,
        delay: "0s",
        position: "top-16 right-8 lg:right-16",
        rotation: "rotate-6",
        gradient: "from-amber-500 to-orange-500"
    },
    {
        name: "Eco Packaging",
        price: "£8.50",
        saving: "25% off",
        icon: Package,
        delay: "0.8s",
        position: "top-52 right-2 lg:right-4",
        rotation: "-rotate-3",
        gradient: "from-emerald-500 to-teal-500"
    },
    {
        name: "Barista Blend",
        price: "£24.99",
        saving: "40% off",
        icon: Star,
        delay: "1.5s",
        position: "bottom-24 right-12 lg:right-24",
        rotation: "rotate-12",
        gradient: "from-purple-500 to-indigo-500"
    },
];

export function PremiumHero({ className }: PremiumHeroProps) {
    const [currentWordIndex, setCurrentWordIndex] = useState(0);
    const [isVisible, setIsVisible] = useState(true);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
        const interval = setInterval(() => {
            setIsVisible(false);
            setTimeout(() => {
                setCurrentWordIndex((prev) => (prev + 1) % rotatingWords.length);
                setIsVisible(true);
            }, 200);
        }, 3000);

        return () => clearInterval(interval);
    }, []);

    return (
        <section className={cn("relative overflow-hidden min-h-[90vh] flex items-center", className)}>
            {/* Enhanced animated gradient mesh background */}
            <div className="absolute inset-0 -z-10">
                {/* Base gradient */}
                <div className="absolute inset-0 bg-gradient-to-br from-slate-50 via-blue-50/40 to-indigo-100/60" />

                {/* Animated gradient orbs */}
                <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-gradient-to-br from-blue-300/30 to-indigo-400/20 rounded-full blur-3xl animate-blob" />
                <div className="absolute top-1/3 right-1/4 w-[500px] h-[500px] bg-gradient-to-br from-purple-300/25 to-pink-300/20 rounded-full blur-3xl animate-blob animation-delay-2000" />
                <div className="absolute bottom-0 left-1/3 w-[700px] h-[500px] bg-gradient-to-br from-emerald-200/30 to-teal-300/20 rounded-full blur-3xl animate-blob animation-delay-4000" />
                <div className="absolute top-1/2 right-0 w-[400px] h-[400px] bg-gradient-to-br from-amber-200/20 to-orange-300/15 rounded-full blur-3xl animate-pulse-slow" />

                {/* Animated gradient mesh lines */}
                <div className="absolute inset-0 opacity-[0.03]"
                    style={{
                        backgroundImage: `
                            linear-gradient(to right, #6366f1 1px, transparent 1px),
                            linear-gradient(to bottom, #6366f1 1px, transparent 1px)
                        `,
                        backgroundSize: '60px 60px',
                    }}
                />

                {/* Radial gradient overlay for depth */}
                <div className="absolute inset-0 bg-gradient-radial from-transparent via-transparent to-white/40" />
            </div>

            {/* Floating particles */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                {mounted && [...Array(20)].map((_, i) => (
                    <div
                        key={i}
                        className="absolute w-1 h-1 bg-gradient-to-r from-indigo-400 to-purple-400 rounded-full opacity-40 animate-float-particle"
                        style={{
                            left: `${Math.random() * 100}%`,
                            top: `${Math.random() * 100}%`,
                            animationDelay: `${Math.random() * 5}s`,
                            animationDuration: `${8 + Math.random() * 4}s`,
                        }}
                    />
                ))}
            </div>

            {/* Enhanced floating product cards (desktop only) */}
            <div className="hidden xl:block absolute inset-y-0 right-0 w-2/5">
                {floatingProducts.map((product, idx) => (
                    <div
                        key={idx}
                        className={cn(
                            "absolute w-56 bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-white/60 p-4 animate-float",
                            "hover:scale-105 transition-transform duration-500 cursor-pointer",
                            product.position,
                            product.rotation
                        )}
                        style={{
                            animationDelay: product.delay,
                            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.15), 0 8px 24px -8px rgba(0, 0, 0, 0.1)'
                        }}
                    >
                        <div className="flex items-start gap-3">
                            <div className={cn(
                                "w-12 h-12 rounded-xl bg-gradient-to-br flex items-center justify-center shadow-lg",
                                product.gradient
                            )}>
                                <product.icon className="w-6 h-6 text-white" />
                            </div>
                            <div className="flex-1">
                                <p className="font-semibold text-slate-800 text-sm">{product.name}</p>
                                <div className="flex items-center gap-2 mt-1">
                                    <span className="text-lg font-bold text-slate-900">{product.price}</span>
                                    <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                                        {product.saving}
                                    </span>
                                </div>
                            </div>
                        </div>
                        {/* Mini rating */}
                        <div className="flex items-center gap-1 mt-3 pt-3 border-t border-slate-100">
                            {[...Array(5)].map((_, i) => (
                                <Star key={i} className="w-3 h-3 fill-amber-400 text-amber-400" />
                            ))}
                            <span className="text-xs text-slate-500 ml-1">Bulk available</span>
                        </div>
                    </div>
                ))}
            </div>

            <div className="container-width py-12 lg:py-20">
                <div className="max-w-4xl">
                    {/* Enhanced pre-launch badge with shimmer */}
                    <div className="inline-flex items-center gap-3 px-6 py-3 rounded-full bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-indigo-500/10 border border-indigo-200/50 text-indigo-700 text-sm font-semibold mb-8 animate-fade-in-down backdrop-blur-sm relative overflow-hidden">
                        {/* Shimmer effect */}
                        <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/20 to-transparent" />

                        <div className="relative flex items-center justify-center">
                            <span className="absolute w-3 h-3 rounded-full bg-emerald-400 animate-ping opacity-75" />
                            <span className="relative w-2.5 h-2.5 rounded-full bg-emerald-500" />
                        </div>
                        <span>Pre-Launch Access — 50+ Verified Vendors Ready</span>
                        <Sparkles className="h-4 w-4 text-amber-500 animate-pulse" />
                    </div>

                    {/* Main headline with enhanced rotating text */}
                    <h1 className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-black text-slate-900 tracking-tight leading-[1.05] mb-6 animate-fade-in-up">
                        Unlock{" "}
                        <span className="relative inline-block">
                            <span
                                className={cn(
                                    "bg-gradient-to-r bg-clip-text text-transparent transition-all duration-500 ease-out",
                                    rotatingWords[currentWordIndex].color,
                                    isVisible ? "opacity-100 translate-y-0 blur-0" : "opacity-0 -translate-y-4 blur-sm"
                                )}
                            >
                                {rotatingWords[currentWordIndex].text}
                            </span>
                            {/* Animated underline */}
                            <span className="absolute -bottom-2 left-0 right-0 h-1.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 rounded-full animate-pulse-slow" />
                        </span>
                        <br />
                        <span className="text-slate-700">for Your Business</span>
                    </h1>

                    {/* Enhanced subheadline */}
                    <p className="text-lg sm:text-xl lg:text-2xl text-slate-600 max-w-2xl mb-10 leading-relaxed animate-fade-in-up stagger-1">
                        The UK&apos;s first buying group platform connecting businesses with wholesale suppliers.
                        <span className="relative inline-block mx-1">
                            <span className="text-slate-900 font-bold">Save 15-40%</span>
                            <span className="absolute -bottom-0.5 left-0 right-0 h-0.5 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full" />
                        </span>
                        on everything from coffee to packaging.
                    </p>

                    {/* Enhanced CTA buttons */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 mb-12 animate-fade-in-up stagger-2">
                        <Link href="/join-buyer">
                            <Button size="xl" className="relative overflow-hidden btn-premium group h-14 px-8 text-base shadow-2xl shadow-primary-500/25 hover:shadow-primary-500/40 transition-shadow">
                                {/* Shine effect */}
                                <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/20 to-transparent" />
                                <Building2 className="mr-2 h-5 w-5" />
                                Join as a Business
                                <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                            </Button>
                        </Link>
                        <Link href="/become-seller">
                            <Button variant="outline" size="xl" className="h-14 px-8 text-base border-2 hover:bg-slate-50 hover:border-slate-300 hover:shadow-lg transition-all group">
                                Become a Vendor
                                <ArrowRight className="ml-2 h-5 w-5 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                            </Button>
                        </Link>
                    </div>

                    {/* Enhanced trust indicators with icons */}
                    <div className="flex flex-wrap items-center gap-6 text-sm text-slate-600 animate-fade-in-up stagger-3">
                        <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/60 backdrop-blur-sm border border-slate-200/50 shadow-sm">
                            <Shield className="h-4 w-4 text-emerald-600" />
                            <span className="font-medium">Verified UK Vendors</span>
                        </div>
                        <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/60 backdrop-blur-sm border border-slate-200/50 shadow-sm">
                            <CreditCard className="h-4 w-4 text-blue-600" />
                            <span className="font-medium">Net 30 Payment Terms</span>
                        </div>
                        <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/60 backdrop-blur-sm border border-slate-200/50 shadow-sm">
                            <Truck className="h-4 w-4 text-purple-600" />
                            <span className="font-medium">Next-Day Delivery</span>
                        </div>
                    </div>

                    {/* Enhanced stats row with cards */}
                    <div className="flex flex-wrap items-stretch gap-4 sm:gap-6 mt-16 animate-fade-in-up stagger-4">
                        <div className="flex-1 min-w-[120px] p-5 rounded-2xl bg-white/70 backdrop-blur-sm border border-white/50 shadow-lg hover:shadow-xl transition-shadow">
                            <div className="text-3xl sm:text-4xl font-black text-slate-900">
                                <AnimatedCounter target={50} suffix="+" />
                            </div>
                            <p className="text-sm text-slate-500 font-medium mt-1">Verified Vendors</p>
                        </div>
                        <div className="flex-1 min-w-[120px] p-5 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100/50 shadow-lg hover:shadow-xl transition-shadow">
                            <div className="text-3xl sm:text-4xl font-black text-emerald-600">
                                <AnimatedCounter target={30} suffix="%" />
                            </div>
                            <p className="text-sm text-slate-500 font-medium mt-1">Average Savings</p>
                        </div>
                        <div className="flex-1 min-w-[120px] p-5 rounded-2xl bg-white/70 backdrop-blur-sm border border-white/50 shadow-lg hover:shadow-xl transition-shadow">
                            <div className="text-3xl sm:text-4xl font-black text-slate-900">
                                <AnimatedCounter target={5} suffix=".0K+" />
                            </div>
                            <p className="text-sm text-slate-500 font-medium mt-1">Products Available</p>
                        </div>
                        <div className="flex-1 min-w-[120px] p-5 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100/50 shadow-lg hover:shadow-xl transition-shadow">
                            <div className="text-3xl sm:text-4xl font-black text-slate-900">
                                £<AnimatedCounter target={0} suffix="" />
                            </div>
                            <p className="text-sm text-slate-500 font-medium mt-1">Platform Fees</p>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
