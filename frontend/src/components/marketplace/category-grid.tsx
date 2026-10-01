"use client";

import Link from "next/link";
import { Coffee, Milk, Package, Utensils, SprayCan, ChefHat, Zap, TrendingUp, ArrowRight, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface Category {
    id: string;
    name: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
    color: string;
    iconBg: string;
    glowColor: string;
    productCount: number;
    savingsPercent: number;
    featured?: boolean;
}

const categories: Category[] = [
    {
        id: "coffee",
        name: "Coffee & Tea",
        description: "Beans, ground, equipment",
        icon: Coffee,
        color: "text-amber-500",
        iconBg: "from-amber-500 to-orange-600",
        glowColor: "shadow-amber-500/25",
        productCount: 450,
        savingsPercent: 35,
        featured: true,
    },
    {
        id: "dairy",
        name: "Dairy & Milk",
        description: "Fresh, UHT, alternatives",
        icon: Milk,
        color: "text-sky-500",
        iconBg: "from-sky-400 to-blue-600",
        glowColor: "shadow-sky-500/25",
        productCount: 280,
        savingsPercent: 25,
    },
    {
        id: "packaging",
        name: "Packaging",
        description: "Cups, containers, bags",
        icon: Package,
        color: "text-emerald-500",
        iconBg: "from-emerald-400 to-teal-600",
        glowColor: "shadow-emerald-500/25",
        productCount: 620,
        savingsPercent: 40,
    },
    {
        id: "bakery",
        name: "Bakery",
        description: "Flour, yeast, ingredients",
        icon: ChefHat,
        color: "text-orange-500",
        iconBg: "from-orange-400 to-red-500",
        glowColor: "shadow-orange-500/25",
        productCount: 380,
        savingsPercent: 30,
    },
    {
        id: "cleaning",
        name: "Cleaning",
        description: "Sanitizers, chemicals, supplies",
        icon: SprayCan,
        color: "text-cyan-500",
        iconBg: "from-cyan-400 to-blue-500",
        glowColor: "shadow-cyan-500/25",
        productCount: 520,
        savingsPercent: 28,
    },
    {
        id: "pantry",
        name: "Pantry Staples",
        description: "Oils, sauces, seasonings",
        icon: Utensils,
        color: "text-rose-500",
        iconBg: "from-rose-400 to-pink-600",
        glowColor: "shadow-rose-500/25",
        productCount: 890,
        savingsPercent: 32,
    },
    {
        id: "equipment",
        name: "Equipment",
        description: "Machines, tools, parts",
        icon: Zap,
        color: "text-violet-500",
        iconBg: "from-violet-400 to-purple-600",
        glowColor: "shadow-violet-500/25",
        productCount: 340,
        savingsPercent: 22,
    },
    {
        id: "trending",
        name: "Trending Now",
        description: "Best sellers this week",
        icon: TrendingUp,
        color: "text-red-500",
        iconBg: "from-red-500 to-orange-500",
        glowColor: "shadow-red-500/25",
        productCount: 150,
        savingsPercent: 45,
    },
];

interface CategoryGridProps {
    className?: string;
    showHeader?: boolean;
    variant?: 'default' | 'compact';
}

export function CategoryGrid({ className, showHeader = true, variant = 'default' }: CategoryGridProps) {
    const isCompact = variant === 'compact';
    return (
        <section className={cn(isCompact ? "py-8" : "py-16 sm:py-20", "bg-gradient-to-b from-slate-50 via-white to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950", className)}>
            <div className="container-width">
                {showHeader && (
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-12 gap-4">
                        <div>
                            <span className="section-badge inline-flex items-center gap-1.5">
                                <Sparkles className="h-3.5 w-3.5" />
                                Categories
                            </span>
                            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white mt-2">
                                Shop by Category
                            </h2>
                            <p className="text-slate-600 dark:text-slate-400 mt-2 max-w-lg">
                                Everything your business needs, at wholesale prices
                            </p>
                        </div>
                        <Link
                            href="/products"
                            className="inline-flex items-center px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-primary-600 to-primary-500 rounded-full hover:from-primary-700 hover:to-primary-600 shadow-lg shadow-primary-500/25 hover:shadow-xl hover:shadow-primary-500/30 transition-all group"
                        >
                            Browse All Products
                            <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                        </Link>
                    </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
                    {categories.map((cat, index) => (
                        <Link
                            key={cat.id}
                            href={cat.id === "trending" ? "/deals" : `/products?category=${cat.id}`}
                            className={cn(
                                "group relative flex flex-col p-5 sm:p-6 rounded-2xl transition-all duration-500",
                                // Glassmorphism base
                                "bg-white/70 dark:bg-slate-900/70 backdrop-blur-sm border border-white/50 dark:border-slate-800",
                                // Hover effects - lift, glow, and glass enhancement
                                "hover:-translate-y-2 hover:shadow-2xl",
                                cat.glowColor,
                                // Featured card styling
                                index === 0 && "sm:col-span-2 sm:row-span-2 bg-gradient-to-br from-white to-amber-50/50 dark:from-slate-900 dark:to-amber-900/10"
                            )}
                            style={{
                                boxShadow: "0 4px 24px -4px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.9)"
                            }}
                        >
                            {/* Animated gradient border on hover */}
                            <div className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 -z-10"
                                style={{
                                    background: `linear-gradient(135deg, ${cat.iconBg.includes('amber') ? '#f59e0b' : cat.iconBg.includes('sky') ? '#0ea5e9' : cat.iconBg.includes('emerald') ? '#10b981' : cat.iconBg.includes('orange') ? '#f97316' : cat.iconBg.includes('cyan') ? '#06b6d4' : cat.iconBg.includes('rose') ? '#f43f5e' : cat.iconBg.includes('violet') ? '#8b5cf6' : '#ef4444'}22, transparent 50%)`,
                                }}
                            />

                            {/* Savings badge with pulse effect */}
                            <div className="absolute top-3 right-3 z-10">
                                <span className={cn(
                                    "inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold",
                                    "bg-gradient-to-r from-emerald-500 to-teal-500 text-white",
                                    "shadow-lg shadow-emerald-500/25",
                                    "group-hover:scale-105 group-hover:shadow-xl group-hover:shadow-emerald-500/30 transition-all"
                                )}>
                                    Up to {cat.savingsPercent}% off
                                </span>
                            </div>

                            <div className="relative z-10 flex-1 flex flex-col">
                                {/* Icon with gradient background and glow */}
                                <div className={cn(
                                    "relative w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center mb-4",
                                    "bg-gradient-to-br shadow-lg",
                                    cat.iconBg,
                                    cat.glowColor,
                                    "group-hover:scale-110 group-hover:rotate-3 transition-all duration-500",
                                    index === 0 && "w-20 h-20 sm:w-24 sm:h-24"
                                )}>
                                    {/* Icon glow effect */}
                                    <div className="absolute inset-0 rounded-2xl bg-white/20 dark:bg-white/10 group-hover:bg-white/30 dark:group-hover:bg-white/20 transition-colors" />
                                    <cat.icon className={cn(
                                        "relative h-7 w-7 sm:h-8 sm:w-8 text-white drop-shadow-sm",
                                        "group-hover:scale-110 transition-transform duration-300",
                                        index === 0 && "h-10 w-10 sm:h-12 sm:w-12"
                                    )} />
                                </div>

                                {/* Content */}
                                <h3 className={cn(
                                    "font-bold text-slate-900 dark:text-white mb-1",
                                    "group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r",
                                    `group-hover:${cat.iconBg}`,
                                    "transition-all duration-300",
                                    index === 0 ? "text-xl sm:text-2xl" : "text-base sm:text-lg"
                                )}>
                                    {cat.name}
                                </h3>
                                <p className="text-sm text-slate-500 dark:text-slate-400 mb-4 group-hover:text-slate-600 dark:group-hover:text-slate-300 transition-colors">
                                    {cat.description}
                                </p>

                                {/* Product count with animated arrow */}
                                <div className="flex items-center justify-between mt-auto pt-4 border-t border-slate-100/80 dark:border-slate-800/80 group-hover:border-slate-200/80 dark:group-hover:border-slate-700/80">
                                    <span className="text-sm font-medium text-slate-500 dark:text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200 transition-colors">
                                        {cat.productCount}+ products
                                    </span>
                                    <div className="flex items-center gap-1 text-sm font-semibold text-primary-600 dark:text-primary-400 opacity-0 group-hover:opacity-100 translate-x-2 group-hover:translate-x-0 transition-all duration-300">
                                        <span>Explore</span>
                                        <ArrowRight className="h-4 w-4" />
                                    </div>
                                </div>
                            </div>

                            {/* Featured badge for first card */}
                            {index === 0 && (
                                <div className="absolute top-3 left-3 z-10">
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-lg shadow-amber-500/25">
                                        <Sparkles className="h-3 w-3" />
                                        Featured
                                    </span>
                                </div>
                            )}
                        </Link>
                    ))}
                </div>
            </div>
        </section>
    );
}

// Compact version for other pages with enhanced styling
export function CategoryGridCompact({ className }: CategoryGridProps) {
    return (
        <section className={cn("py-8", className)}>
            <div className="container-width">
                <div className="flex items-center gap-3 overflow-x-auto pb-2 hide-scrollbar">
                    {categories.map((cat) => (
                        <Link
                            key={cat.id}
                            href={cat.id === "trending" ? "/deals" : `/products?category=${cat.id}`}
                            className={cn(
                                "flex-shrink-0 flex items-center gap-3 px-4 py-3",
                                "bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm rounded-xl border border-white/50 dark:border-slate-800",
                                "hover:shadow-lg transition-all group",
                                cat.glowColor
                            )}
                        >
                            <div className={cn(
                                "w-10 h-10 rounded-lg flex items-center justify-center bg-gradient-to-br shadow-md",
                                cat.iconBg,
                                cat.glowColor
                            )}>
                                <cat.icon className="h-5 w-5 text-white" />
                            </div>
                            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300 group-hover:text-primary-600 dark:group-hover:text-primary-400 whitespace-nowrap transition-colors">
                                {cat.name}
                            </span>
                        </Link>
                    ))}
                </div>
            </div>
        </section>
    );
}
