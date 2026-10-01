"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowRight, Clock, Flame, Zap, Users, Sparkles, TrendingUp } from "lucide-react";
import { formatGBP } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { ImageWithFallback } from "@/components/ui/image-with-fallback";
import { cn } from "@/lib/utils";

interface Deal {
    id: number;
    name: string;
    price: number;
    originalPrice: number;
    discount: string;
    image: string;
    vendor: string;
    claimed: number;
    totalStock: number;
    urgencyLevel: "hot" | "warm" | "normal";
}

const deals: Deal[] = [
    {
        id: 101,
        name: "Barista Blend Oat Milk - 6x1L",
        price: 12.99,
        originalPrice: 18.00,
        discount: "28% OFF",
        image: "https://images.unsplash.com/photo-1603569283847-aa295f0d016a?q=80&w=1972&auto=format&fit=crop",
        vendor: "Oatly Wholesale",
        claimed: 78,
        totalStock: 500,
        urgencyLevel: "hot",
    },
    {
        id: 102,
        name: "Ethiopian Yirgacheffe Beans - 1kg",
        price: 18.50,
        originalPrice: 24.00,
        discount: "23% OFF",
        image: "https://images.unsplash.com/photo-1559056199-641a0ac8b55e?q=80&w=2070&auto=format&fit=crop",
        vendor: "Origin Roasters",
        claimed: 45,
        totalStock: 200,
        urgencyLevel: "warm",
    },
    {
        id: 103,
        name: "Compostable Coffee Cups 12oz - Case of 500",
        price: 45.00,
        originalPrice: 55.00,
        discount: "18% OFF",
        image: "https://images.unsplash.com/photo-1577900232427-582cb598df1b?q=80&w=2000&auto=format&fit=crop",
        vendor: "GreenPack UK",
        claimed: 62,
        totalStock: 300,
        urgencyLevel: "warm",
    },
    {
        id: 104,
        name: "San Pelligrino Orange - 24x330ml",
        price: 14.99,
        originalPrice: 19.99,
        discount: "25% OFF",
        image: "https://images.unsplash.com/photo-1603394630850-69b3ca8121ca?q=80&w=1974&auto=format&fit=crop",
        vendor: "Drinks Direct",
        claimed: 89,
        totalStock: 400,
        urgencyLevel: "hot",
    },
];

interface CountdownProps {
    targetHours: number;
}

function FlipCountdown({ targetHours }: CountdownProps) {
    const [timeLeft, setTimeLeft] = useState({
        hours: targetHours,
        minutes: 0,
        seconds: 0,
    });

    useEffect(() => {
        const endTime = new Date();
        endTime.setHours(endTime.getHours() + targetHours);

        const timer = setInterval(() => {
            const now = new Date();
            const diff = endTime.getTime() - now.getTime();

            if (diff <= 0) {
                clearInterval(timer);
                setTimeLeft({ hours: 0, minutes: 0, seconds: 0 });
                return;
            }

            const hours = Math.floor(diff / (1000 * 60 * 60));
            const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((diff % (1000 * 60)) / 1000);

            setTimeLeft({ hours, minutes, seconds });
        }, 1000);

        return () => clearInterval(timer);
    }, [targetHours]);

    const TimeBlock = ({ value, label }: { value: number; label: string }) => (
        <div className="flex flex-col items-center">
            <div className="relative">
                <div className="bg-gradient-to-b from-slate-800 to-slate-900 text-white px-3 py-2 rounded-lg text-xl font-bold min-w-[3rem] text-center shadow-lg relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent h-1/2" />
                    <span className="relative">{String(value).padStart(2, "0")}</span>
                </div>
                {/* Flip line */}
                <div className="absolute left-0 right-0 top-1/2 h-px bg-black/30" />
            </div>
            <span className="text-[10px] text-slate-500 mt-1 font-medium uppercase tracking-wider">{label}</span>
        </div>
    );

    return (
        <div className="flex items-center gap-2">
            <TimeBlock value={timeLeft.hours} label="hrs" />
            <span className="text-2xl font-bold text-red-500 animate-pulse -mt-4">:</span>
            <TimeBlock value={timeLeft.minutes} label="min" />
            <span className="text-2xl font-bold text-red-500 animate-pulse -mt-4">:</span>
            <TimeBlock value={timeLeft.seconds} label="sec" />
        </div>
    );
}

interface DealsRailProps {
    className?: string;
}

export function DealsRail({ className }: DealsRailProps) {
    return (
        <section className={cn(
            "py-16 relative overflow-hidden",
            "bg-gradient-to-br from-orange-50/50 via-red-50/30 to-amber-50/50 dark:from-red-950/20 dark:via-orange-950/20 dark:to-amber-950/20",
            className
        )}>
            {/* Animated background particles */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute top-10 left-10 w-32 h-32 bg-gradient-to-br from-red-200/30 to-orange-200/30 rounded-full blur-2xl animate-blob" />
                <div className="absolute bottom-10 right-20 w-40 h-40 bg-gradient-to-br from-amber-200/30 to-yellow-200/30 rounded-full blur-2xl animate-blob animation-delay-2000" />
                <div className="absolute top-1/2 left-1/3 w-24 h-24 bg-gradient-to-br from-orange-200/20 to-red-200/20 rounded-full blur-2xl animate-blob animation-delay-4000" />
            </div>

            <div className="container-width relative">
                {/* Header with premium styling */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 mb-10">
                    <div className="flex items-start sm:items-center gap-6 flex-wrap">
                        <div className="flex items-center gap-4">
                            {/* Animated icon */}
                            <div className="relative">
                                <div className="absolute inset-0 bg-gradient-to-br from-red-500 to-orange-500 rounded-2xl blur-lg opacity-50 animate-pulse" />
                                <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-red-500 via-orange-500 to-amber-500 flex items-center justify-center shadow-xl">
                                    <Zap className="h-7 w-7 text-white" />
                                </div>
                            </div>
                            <div>
                                <div className="flex items-center gap-2">
                                    <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">Flash Deals</h2>
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-gradient-to-r from-red-500 to-orange-500 text-white text-xs font-bold rounded-full animate-pulse">
                                        <Flame className="h-3 w-3" />
                                        HOT
                                    </span>
                                </div>
                                <p className="text-sm text-slate-500">Limited time offers</p>
                            </div>
                        </div>

                        {/* Enhanced Countdown */}
                        <div className="flex items-center gap-4 px-5 py-3 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm rounded-2xl border border-white/50 dark:border-white/10 shadow-lg">
                            <div className="flex items-center gap-2 text-red-500">
                                <Clock className="h-5 w-5 animate-pulse" />
                                <span className="text-sm font-semibold">Ends in</span>
                            </div>
                            <FlipCountdown targetHours={9} />
                        </div>
                    </div>

                    <Link
                        href="/deals"
                        className="inline-flex items-center px-5 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-red-500 to-orange-500 rounded-full hover:from-red-600 hover:to-orange-600 shadow-lg shadow-red-500/25 hover:shadow-xl hover:shadow-red-500/30 transition-all group"
                    >
                        View All Deals
                        <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                    </Link>
                </div>

                {/* Deals grid with glow effect */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {deals.map((deal) => (
                        <Link key={deal.id} href={`/products/${deal.id}`} className="group block">
                            <div className={cn(
                                "relative bg-white dark:bg-slate-900 rounded-2xl border overflow-hidden transition-all duration-500",
                                "hover:shadow-2xl hover:-translate-y-2",
                                deal.urgencyLevel === "hot"
                                    ? "border-red-100 dark:border-red-900/50 hover:border-red-200 dark:hover:border-red-800 shadow-lg shadow-red-100/50 dark:shadow-red-900/20"
                                    : "border-slate-100 dark:border-slate-800 hover:border-primary-100 dark:hover:border-primary-900"
                            )}>
                                {/* Hot deal glow effect */}
                                {deal.urgencyLevel === "hot" && (
                                    <div className="absolute -inset-1 bg-gradient-to-r from-red-500/20 to-orange-500/20 rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 -z-10" />
                                )}

                                {/* Urgency badge */}
                                <div className="absolute top-3 left-3 z-10 flex items-center gap-2">
                                    <Badge
                                        variant="danger"
                                        className={cn(
                                            "font-bold shadow-lg border-0",
                                            deal.urgencyLevel === "hot" && "bg-gradient-to-r from-red-500 to-orange-500 animate-pulse"
                                        )}
                                    >
                                        {deal.urgencyLevel === "hot" && <Flame className="h-3 w-3 mr-1" />}
                                        {deal.discount}
                                    </Badge>
                                </div>

                                {/* Almost gone badge */}
                                {deal.claimed >= 80 && (
                                    <div className="absolute top-3 right-3 z-10">
                                        <span className="inline-flex items-center gap-1 px-2 py-1 bg-black/80 text-white text-xs font-bold rounded-full animate-pulse">
                                            <TrendingUp className="h-3 w-3" />
                                            Almost Gone!
                                        </span>
                                    </div>
                                )}

                                {/* Image */}
                                <div className="aspect-[4/3] relative bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                    <ImageWithFallback
                                        src={deal.image}
                                        alt={deal.name}
                                        fill
                                        className="object-cover group-hover:scale-110 transition-transform duration-700"
                                        fallbackType="product"
                                        fallbackText={deal.name}
                                    />

                                    {/* Hover overlay with quick view */}
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-center pb-6">
                                        <span className="inline-flex items-center gap-2 px-4 py-2 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm text-slate-900 dark:text-white text-sm font-bold rounded-full shadow-lg transform translate-y-4 group-hover:translate-y-0 transition-transform">
                                            <Sparkles className="h-4 w-4 text-amber-500" />
                                            Quick View
                                        </span>
                                    </div>
                                </div>

                                {/* Content */}
                                <div className="p-5">
                                    <h3 className="font-bold text-slate-900 dark:text-white mb-1 line-clamp-2 min-h-[48px] group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                                        {deal.name}
                                    </h3>
                                    <p className="text-xs text-slate-500 mb-4">{deal.vendor}</p>

                                    {/* Price with better styling */}
                                    <div className="flex items-baseline gap-2 mb-4">
                                        <span className="text-2xl font-black bg-gradient-to-r from-slate-900 to-slate-700 dark:from-white dark:to-slate-300 bg-clip-text text-transparent">
                                            {formatGBP(deal.price)}
                                        </span>
                                        <span className="text-sm text-slate-400 line-through decoration-red-400 decoration-2">
                                            {formatGBP(deal.originalPrice)}
                                        </span>
                                    </div>

                                    {/* Progress bar - Stock claimed */}
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                                                <Users className="h-3.5 w-3.5" />
                                                <span className="font-medium">{deal.claimed}% claimed</span>
                                            </span>
                                            <span className={cn(
                                                "font-bold px-2 py-0.5 rounded-full text-[10px]",
                                                deal.claimed >= 75
                                                    ? "bg-red-50 text-red-600"
                                                    : deal.claimed >= 50
                                                        ? "bg-amber-50 text-amber-600"
                                                        : "bg-emerald-50 text-emerald-600"
                                            )}>
                                                {deal.claimed >= 75 ? "Almost Gone!" : deal.claimed >= 50 ? "Selling Fast" : "Available"}
                                            </span>
                                        </div>
                                        <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden shadow-inner">
                                            <div
                                                className={cn(
                                                    "h-full rounded-full transition-all duration-700 relative",
                                                    deal.claimed >= 75
                                                        ? "bg-gradient-to-r from-red-500 via-orange-500 to-amber-500"
                                                        : deal.claimed >= 50
                                                            ? "bg-gradient-to-r from-amber-500 to-yellow-400"
                                                            : "bg-gradient-to-r from-emerald-500 to-teal-400"
                                                )}
                                                style={{ width: `${deal.claimed}%` }}
                                            >
                                                {/* Shimmer effect on progress bar */}
                                                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer" />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>

                {/* Bottom banner with enhanced styling */}
                <div className="mt-12 relative">
                    <div className="absolute inset-0 bg-gradient-to-r from-primary-600 to-indigo-600 rounded-2xl blur-xl opacity-30" />
                    <div className="relative p-8 bg-gradient-to-r from-primary-600 via-indigo-600 to-primary-700 rounded-2xl text-white flex flex-col sm:flex-row items-center justify-between gap-6 overflow-hidden">
                        {/* Background pattern */}
                        <div className="absolute inset-0 opacity-10">
                            <div className="absolute inset-0" style={{
                                backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
                            }} />
                        </div>

                        <div className="flex items-center gap-5 relative">
                            <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                                <Zap className="h-7 w-7" />
                            </div>
                            <div>
                                <h3 className="font-black text-xl">New deals every day!</h3>
                                <p className="text-primary-100 text-sm">Get notified when new flash deals drop</p>
                            </div>
                        </div>
                        <Link
                            href="/auth/register"
                            className="relative inline-flex items-center justify-center px-8 py-4 bg-white text-primary-700 font-bold rounded-xl hover:bg-primary-50 transition-all shadow-xl whitespace-nowrap group overflow-hidden"
                        >
                            <span className="relative z-10">Sign Up for Alerts</span>
                            <ArrowRight className="ml-2 h-5 w-5 relative z-10 group-hover:translate-x-1 transition-transform" />
                            {/* Button shine effect */}
                            <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-primary-100/50 to-transparent" />
                        </Link>
                    </div>
                </div>
            </div>
        </section>
    );
}
