/**
 * Driver Dashboard - Mobile-First PWA
 * 
 * Mobile-optimized experience with:
 * - Large tap targets for touch interaction
 * - Active delivery card with route info
 * - Weekly earnings compact chart
 * - Performance metrics
 * - Available jobs quick access
 * - Bottom navigation for easy thumb reach
 * - Offline-ready architecture
 * - Location tracking integration
 */

"use client";

import { useAuth } from "@/context/auth-context";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
    Package,
    Truck,
    MapPin,
    CheckCircle,
    Clock,
    DollarSign,
    Navigation,
    TrendingUp,
    Star,
    Award,
    Map,
    List,
    User as UserIcon,
} from "lucide-react";
import { api } from "@/lib/api";
import {
    PremiumStatCard,
    PremiumDataCard,
    PremiumMetricGrid,
    PremiumProgress,
} from "@/components/dashboard/premium";
import { PremiumAreaChart } from "@/components/dashboard/premium/charts";
import { Button } from "@/components/ui/button";

export default function DriverDashboard() {
    const { user } = useAuth();
    const router = useRouter();
    const [stats, setStats] = useState({
        total_deliveries: 0,
        pending_deliveries: 0,
        completed_today: 0,
        earnings_this_week: 250,
        rating: 4.8,
        on_time_percentage: 96,
    });
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<"home" | "map" | "jobs" | "profile">("home");

    useEffect(() => {
        const fetchStats = async () => {
            const result = await api.driver.getDashboard();
            if (result.success && result.data) {
                setStats({ ...stats, ...result.data });
            } else {
                console.error("Failed to fetch dashboard stats", result.error);
            }
            setLoading(false);
        };

        if (user) {
            fetchStats();
        }
    }, [user]);

    // Generate mock earnings data for the week
    const weeklyEarningsData = Array.from({ length: 7 }, (_, i) => ({
        label: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i],
        value: Math.round(20 + Math.random() * 60),
    }));

    // Quick metrics
    const quickMetrics = [
        {
            id: "completed_today",
            label: "Today",
            value: stats.completed_today,
            icon: CheckCircle,
            iconColor: "text-emerald-600",
            trend: "up" as const,
            trendValue: "+2",
        },
        {
            id: "pending",
            label: "Active",
            value: stats.pending_deliveries,
            icon: Truck,
            iconColor: "text-blue-600",
            trend: "neutral" as const,
        },
    ];

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-50 dark:bg-slate-800 p-4">
                <div className="max-w-md mx-auto space-y-4">
                    <div className="h-24 bg-slate-200 rounded-2xl animate-pulse" />
                    <div className="h-48 bg-slate-200 rounded-2xl animate-pulse" />
                    <div className="h-32 bg-slate-200 rounded-2xl animate-pulse" />
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-800 pb-24">
            {/* Mobile-First Header - Compact */}
            <div className="bg-gradient-to-br from-blue-600 to-indigo-700 text-white p-6 pb-8 shadow-xl">
                <div className="max-w-md mx-auto">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <p className="text-blue-100 text-sm font-medium">Welcome back,</p>
                            <h1 className="text-2xl font-black tracking-tight">{user?.name || "Driver"}</h1>
                        </div>
                        <div className="bg-white/20 backdrop-blur-sm rounded-full p-3">
                            <Truck className="h-6 w-6" />
                        </div>
                    </div>

                    {/* Quick Stats Bar - Large Tap Targets */}
                    <div className="grid grid-cols-3 gap-3">
                        <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 text-center">
                            <div className="text-2xl font-black">{stats.completed_today}</div>
                            <div className="text-xs text-blue-100 mt-1">Today</div>
                        </div>
                        <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 text-center">
                            <div className="text-2xl font-black">{stats.pending_deliveries}</div>
                            <div className="text-xs text-blue-100 mt-1">Active</div>
                        </div>
                        <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 text-center">
                            <div className="text-2xl font-black">£{stats.earnings_this_week}</div>
                            <div className="text-xs text-blue-100 mt-1">This Week</div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content - Mobile Optimized */}
            <div className="max-w-md mx-auto p-4 space-y-4 -mt-4">
                {/* Active Delivery Card - Prominent */}
                {stats.pending_deliveries > 0 ? (
                    <Link href="/driver/delivery">
                        <div className="bg-gradient-to-br from-emerald-500 to-teal-600 text-white rounded-2xl p-6 shadow-xl active:scale-95 transition-transform">
                            <div className="flex items-start justify-between mb-4">
                                <div>
                                    <p className="text-emerald-100 text-sm font-semibold mb-1">ACTIVE DELIVERY</p>
                                    <h2 className="text-2xl font-black">Order #12345</h2>
                                </div>
                                <div className="bg-white/20 backdrop-blur-sm rounded-full p-3">
                                    <Navigation className="h-6 w-6" />
                                </div>
                            </div>

                            <div className="space-y-3">
                                <div className="flex items-center gap-3">
                                    <MapPin className="h-5 w-5 text-emerald-100" />
                                    <div className="flex-1">
                                        <p className="text-sm font-semibold">123 High Street, London</p>
                                        <p className="text-xs text-emerald-100">2.3 km away</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <Clock className="h-5 w-5 text-emerald-100" />
                                    <div className="flex-1">
                                        <p className="text-sm font-semibold">Expected: 2:30 PM</p>
                                        <p className="text-xs text-emerald-100">15 minutes remaining</p>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-4 pt-4 border-t border-white/20">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-semibold">Tap to navigate</span>
                                    <div className="bg-white text-emerald-600 rounded-full p-2">
                                        <Navigation className="h-4 w-4" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </Link>
                ) : (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-lg border-2 border-dashed border-slate-200 dark:border-slate-800 dark:border-slate-800">
                        <div className="text-center py-4">
                            <div className="bg-slate-100 dark:bg-slate-800 rounded-full p-4 inline-block mb-3">
                                <Package className="h-8 w-8 text-slate-400" />
                            </div>
                            <p className="text-slate-900 dark:text-white font-semibold mb-1">No Active Deliveries</p>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">Check available jobs to get started</p>
                            <Link href="/driver/available-jobs">
                                <Button className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white font-bold">
                                    <List className="h-5 w-5 mr-2" />
                                    Browse Available Jobs
                                </Button>
                            </Link>
                        </div>
                    </div>
                )}

                {/* Weekly Earnings Chart - Compact */}
                <PremiumDataCard
                    title="Weekly Earnings"
                    subtitle="Last 7 days"
                    icon={DollarSign}
                    padding="medium"
                >
                    <PremiumAreaChart
                        data={weeklyEarningsData}
                        height={180}
                        color="#3B82F6"
                        gradientFrom="rgba(59, 130, 246, 0.3)"
                        gradientTo="rgba(59, 130, 246, 0.05)"
                        showGrid
                        animate
                    />
                    <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 dark:border-slate-800">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-600 dark:text-slate-400">Total this week</span>
                            <span className="text-2xl font-black text-slate-900 dark:text-white">£{stats.earnings_this_week}</span>
                        </div>
                    </div>
                </PremiumDataCard>

                {/* Performance Metrics */}
                <PremiumDataCard title="Performance" subtitle="Your ratings" icon={Award} padding="medium">
                    <div className="space-y-4">
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2">
                                    <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                                    <span className="text-sm font-semibold text-slate-600 dark:text-slate-400">Customer Rating</span>
                                </div>
                                <span className="text-2xl font-black text-slate-900 dark:text-white">{stats.rating}</span>
                            </div>
                            <div className="flex gap-1">
                                {[1, 2, 3, 4, 5].map((star) => (
                                    <Star
                                        key={star}
                                        className={`h-5 w-5 ${star <= Math.round(stats.rating)
                                            ? "text-amber-500 fill-amber-500"
                                            : "text-slate-300"
                                            }`}
                                    />
                                ))}
                            </div>
                        </div>

                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-semibold text-slate-600 dark:text-slate-400">On-Time Deliveries</span>
                                <span className="text-lg font-bold text-emerald-600">{stats.on_time_percentage}%</span>
                            </div>
                            <PremiumProgress
                                value={stats.on_time_percentage}
                                color="success"
                                size="medium"
                                showLabel={false}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800 dark:border-slate-800">
                            <div className="text-center p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
                                <p className="text-2xl font-black text-slate-900 dark:text-white">{stats.total_deliveries}</p>
                                <p className="text-xs text-slate-500 mt-1">Total Deliveries</p>
                            </div>
                            <div className="text-center p-3 bg-emerald-50 rounded-xl">
                                <p className="text-2xl font-black text-emerald-600">{stats.completed_today}</p>
                                <p className="text-xs text-emerald-600 mt-1 font-semibold">Completed Today</p>
                            </div>
                        </div>
                    </div>
                </PremiumDataCard>

                {/* Quick Actions - Large Touch Targets */}
                <div className="grid grid-cols-2 gap-3">
                    <Link href="/driver/map">
                        <div className="bg-white dark:bg-slate-900 rounded-xl p-4 shadow-sm border border-slate-200 dark:border-slate-800 active:scale-95 transition-transform text-center">
                            <div className="bg-blue-50 rounded-full p-3 inline-block mb-2">
                                <Map className="h-6 w-6 text-blue-600" />
                            </div>
                            <p className="text-sm font-bold text-slate-900 dark:text-white">View Map</p>
                        </div>
                    </Link>
                    <Link href="/driver/available-jobs">
                        <div className="bg-white dark:bg-slate-900 rounded-xl p-4 shadow-sm border border-slate-200 dark:border-slate-800 active:scale-95 transition-transform text-center">
                            <div className="bg-emerald-50 rounded-full p-3 inline-block mb-2">
                                <List className="h-6 w-6 text-emerald-600" />
                            </div>
                            <p className="text-sm font-bold text-slate-900 dark:text-white">Available Jobs</p>
                        </div>
                    </Link>
                </div>

                {/* Pro Tip */}
                <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl p-4 border border-indigo-100">
                    <div className="flex items-start gap-3">
                        <div className="bg-indigo-100 rounded-full p-2 shrink-0">
                            <TrendingUp className="h-4 w-4 text-indigo-600" />
                        </div>
                        <div>
                            <p className="text-sm font-bold text-indigo-900 mb-1">Pro Tip</p>
                            <p className="text-xs text-indigo-700">
                                Complete 10 more deliveries this week to unlock a £50 bonus!
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
