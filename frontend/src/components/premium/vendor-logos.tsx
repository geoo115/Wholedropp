"use client";

import { cn } from "@/lib/utils";
import { Coffee, Milk, Package, Wheat, Truck, Droplets, Utensils, Award, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { Star } from "lucide-react";

interface VendorLogosProps {
    className?: string;
}

interface Vendor {
    name: string;
    category: string;
    icon: React.ComponentType<{ className?: string }>;
    rating: number;
    reviewCount: number;
    color: string;
    bg: string;
}

const vendors: Vendor[] = [
    {
        name: "Oatly Wholesale",
        category: "Dairy Alternatives",
        icon: Milk,
        rating: 4.9,
        reviewCount: 1240,
        color: "text-blue-600",
        bg: "bg-blue-50"
    },
    {
        name: "Origin Roasters",
        category: "Premium Coffee",
        icon: Coffee,
        rating: 4.8,
        reviewCount: 856,
        color: "text-amber-700",
        bg: "bg-amber-50"
    },
    {
        name: "GreenPack UK",
        category: "Eco Packaging",
        icon: Package,
        rating: 4.9,
        reviewCount: 2100,
        color: "text-emerald-600",
        bg: "bg-emerald-50"
    },
    {
        name: "Metro Foods",
        category: "Wholesale",
        icon: Utensils,
        rating: 4.7,
        reviewCount: 3400,
        color: "text-orange-600",
        bg: "bg-orange-50"
    },
    {
        name: "Britannia Drinks",
        category: "Beverages",
        icon: Droplets,
        rating: 4.6,
        reviewCount: 950,
        color: "text-cyan-600",
        bg: "bg-cyan-50"
    },
    {
        name: "CleanPro Supply",
        category: "Cleaning",
        icon: Award,
        rating: 4.8,
        reviewCount: 620,
        color: "text-purple-600",
        bg: "bg-purple-50"
    },
    {
        name: "Baker's Choice",
        category: "Bakery",
        icon: Wheat,
        rating: 4.9,
        reviewCount: 1500,
        color: "text-yellow-600",
        bg: "bg-yellow-50"
    },
    {
        name: "Fresh Direct",
        category: "Fresh Produce",
        icon: Truck,
        rating: 4.7,
        reviewCount: 2800,
        color: "text-green-600",
        bg: "bg-green-50"
    },
];

export function VendorLogos({ className }: VendorLogosProps) {
    return (
        <section className={cn("py-16 bg-white dark:bg-slate-900 border-y border-slate-100 dark:border-slate-800", className)}>
            <div className="container-width">
                <div className="text-center mb-10">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-4">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                        Verified Partners
                    </span>
                    <p className="text-sm font-medium text-slate-500 uppercase tracking-widest">
                        Trusted by leading UK wholesale suppliers
                    </p>
                </div>

                {/* Scrolling logos container */}
                <div className="relative overflow-hidden group">
                    {/* Gradient fade edges */}
                    <div className="absolute left-0 top-0 bottom-0 w-32 bg-gradient-to-r from-white via-white/80 to-transparent dark:from-slate-900 dark:via-slate-900/80 z-10 pointer-events-none" />
                    <div className="absolute right-0 top-0 bottom-0 w-32 bg-gradient-to-l from-white via-white/80 to-transparent dark:from-slate-900 dark:via-slate-900/80 z-10 pointer-events-none" />

                    {/* Auto-scrolling logos */}
                    <div className="flex animate-marquee gap-8 items-center py-4 hover:[animation-play-state:paused]">
                        {/* Triple the logos for smoother seamless loop on large screens */}
                        {[...vendors, ...vendors, ...vendors].map((vendor, idx) => (
                            <Link
                                key={`${vendor.name}-${idx}`}
                                href={`/vendors/${vendor.name.toLowerCase().replace(/\s+/g, '-')}`}
                                className="flex-shrink-0 relative group/card"
                            >
                                <div className="flex items-center gap-4 px-6 py-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm hover:shadow-xl hover:border-primary-100 dark:hover:border-primary-900 hover:-translate-y-1 transition-all duration-300 min-w-[280px]">
                                    {/* Logo mark */}
                                    <div className={cn(
                                        "w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300",
                                        "bg-gradient-to-br shadow-inner",
                                        "dark:bg-slate-700", // Override specific color bg in dark mode if needed or let it be
                                        vendor.bg,
                                        "group-hover/card:scale-110"
                                    )}>
                                        <vendor.icon className={cn("h-6 w-6 stroke-[2.5]", vendor.color)} />
                                    </div>

                                    <div className="flex-1">
                                        <div className="flex items-center justify-between mb-0.5">
                                            <p className="text-sm font-bold text-slate-800 dark:text-gray-100 group-hover/card:text-primary-700 dark:group-hover/card:text-primary-400 transition-colors">
                                                {vendor.name}
                                            </p>
                                            <div className="flex items-center gap-0.5" title={`${vendor.rating} stars`}>
                                                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                                <span className="text-[10px] font-bold text-slate-600">{vendor.rating}</span>
                                            </div>
                                        </div>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium flex items-center gap-2">
                                            {vendor.category}
                                            <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                            <span className="text-slate-400 dark:text-slate-500">{vendor.reviewCount}+ reviews</span>
                                        </p>
                                    </div>

                                    {/* Verified check */}
                                    <div className="absolute top-3 right-3 opacity-0 group-hover/card:opacity-100 transition-opacity">
                                        <div className="bg-emerald-500 rounded-full p-0.5">
                                            <CheckCircle2 className="h-3 w-3 text-white" />
                                        </div>
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>

                {/* View all vendors link */}
                <div className="text-center mt-12">
                    <Link
                        href="/vendors"
                        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 hover:shadow-md hover:border-primary-200 dark:hover:border-primary-500/50 hover:text-primary-600 dark:hover:text-primary-400 transition-all group"
                    >
                        View all 50+ verified vendors
                        <div className="w-6 h-6 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center group-hover:bg-primary-50 dark:group-hover:bg-primary-900/30 group-hover:border-primary-200 dark:group-hover:border-primary-500/30 transition-colors">
                            <span className="block w-1.5 h-1.5 border-t-2 border-r-2 border-current rotate-45 mr-0.5 group-hover:translate-x-0.5 transition-transform" />
                        </div>
                    </Link>
                </div>
            </div>
        </section>
    );
}

// Grid variant with premium styling
export function VendorLogosGrid({ className }: VendorLogosProps) {
    return (
        <section className={cn("py-20 bg-gradient-to-b from-slate-50 via-white to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950", className)}>
            <div className="container-width">
                <div className="text-center mb-12">
                    <span className="section-badge inline-flex items-center gap-1.5">
                        <Award className="h-3.5 w-3.5" />
                        Verified Partners
                    </span>
                    <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white mt-3 mb-4">
                        Trusted by the UK&apos;s Best
                    </h2>
                    <p className="text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
                        We partner with top-rated wholesale suppliers to ensure quality and reliability for your business.
                    </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 sm:gap-6">
                    {vendors.map((vendor, idx) => (
                        <div
                            key={idx}
                            className="group relative p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 hover:border-primary-100 dark:hover:border-primary-900 hover:shadow-xl transition-all duration-300 text-center hover:-translate-y-1"
                        >
                            {/* Verified badge */}
                            <div className="absolute -top-3 -right-3 w-8 h-8 bg-white dark:bg-slate-800 rounded-full flex items-center justify-center shadow-md border border-slate-100 dark:border-slate-700 group-hover:scale-110 transition-transform z-10">
                                <CheckCircle2 className="w-5 h-5 text-emerald-500 fill-emerald-50" />
                            </div>

                            {/* Background glow on hover */}
                            <div className="absolute inset-0 bg-gradient-to-br from-primary-50/0 to-primary-50/0 group-hover:from-primary-50/30 group-hover:to-transparent rounded-2xl transition-all duration-500" />

                            {/* Logo mark */}
                            <div className={cn(
                                "w-20 h-20 mx-auto rounded-2xl flex items-center justify-center mb-5 transition-all duration-300 shadow-sm group-hover:shadow-md group-hover:scale-110",
                                "bg-gradient-to-br border border-white/50",
                                vendor.bg
                            )}>
                                <vendor.icon className={cn("h-10 w-10 stroke-[2]", vendor.color)} />
                            </div>

                            <h3 className="font-bold text-lg text-slate-900 dark:text-white mb-1 group-hover:text-primary-700 dark:group-hover:text-primary-400 transition-colors">
                                {vendor.name}
                            </h3>
                            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium mb-3">{vendor.category}</p>

                            {/* Rating badge */}
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 group-hover:bg-white dark:group-hover:bg-slate-800 group-hover:shadow-sm transition-all">
                                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{vendor.rating}</span>
                                <span className="text-[10px] text-slate-400">({vendor.reviewCount})</span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
