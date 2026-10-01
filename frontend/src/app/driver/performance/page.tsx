"use client";

import { useState, useEffect } from "react";
import { TrendingUp, Star, Award, Target, Clock, CheckCircle } from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/api";

interface PerformanceData {
    average_rating: number;
    total_ratings: number;
    total_deliveries: number;
    on_time_rate: number;
    completion_rate: number;
    average_delivery_time_minutes: number;
    this_month_deliveries: number;
    ranking: string;
}

export default function PerformancePage() {
    const [performance, setPerformance] = useState<PerformanceData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchPerformance();
    }, []);

    const fetchPerformance = async () => {
        try {
            const result = await api.driver.getPerformance();
            if (result.success && result.data) {
                const data = result.data;
                const total = data.total_deliveries || 0;
                const completed = data.completed_deliveries || 0;
                const completionRate = total > 0 ? (completed / total) * 100 : 0;

                setPerformance({
                    average_rating: data.average_rating || 0,
                    total_ratings: 0, // Not available
                    total_deliveries: total,
                    on_time_rate: data.on_time_percentage || 0,
                    completion_rate: completionRate,
                    average_delivery_time_minutes: 0, // Not available
                    this_month_deliveries: data.this_month_deliveries || 0,
                    ranking: "Silver" // Mock/Default
                });
            } else {
                console.error("Failed to fetch performance:", result.error);
            }
        } catch (error) {
            console.error("Failed to fetch performance:", error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
            </div>
        );
    }

    if (!performance) {
        return (
            <div className="text-center py-12">
                <p className="text-slate-600 dark:text-slate-400">Failed to load performance data</p>
            </div>
        );
    }

    const renderStars = (rating: number) => {
        return Array.from({ length: 5 }, (_, i) => (
            <Star
                key={i}
                className={`h-6 w-6 ${i < Math.floor(rating) ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`}
            />
        ));
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Performance</h1>
                <p className="text-slate-500 mt-2">Track your ratings and performance metrics</p>
            </div>

            {/* Rating Overview */}
            <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl border-2 border-amber-200 p-8 text-center">
                <div className="inline-flex items-center justify-center w-20 h-20 bg-amber-100 rounded-full mb-4">
                    <Award className="h-10 w-10 text-amber-600" />
                </div>
                <h2 className="text-5xl font-bold text-amber-900 mb-2">
                    {(performance.average_rating || 0).toFixed(1)}
                </h2>
                <div className="flex items-center justify-center gap-1 mb-2">
                    {renderStars(performance.average_rating)}
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                    Based on {performance.total_ratings} {performance.total_ratings === 1 ? 'rating' : 'ratings'}
                </p>
                <div className="mt-4 inline-block px-4 py-2 bg-purple-600 text-white rounded-full font-semibold text-sm">
                    {performance.ranking}
                </div>
            </div>

            {/* Performance Metrics */}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="bg-white dark:bg-slate-900 rounded-xl border-2 border-slate-200 dark:border-slate-800 p-6">
                    <div className="flex items-center gap-2 text-emerald-600 mb-3">
                        <CheckCircle className="h-5 w-5" />
                        <span className="text-sm font-semibold">On-Time Rate</span>
                    </div>
                    <div className="text-4xl font-bold text-slate-900 dark:text-white">
                        {(performance.on_time_rate || 0).toFixed(0)}%
                    </div>
                    <div className="mt-2 w-full bg-slate-200 rounded-full h-2">
                        <div
                            className="bg-emerald-600 h-2 rounded-full transition-all duration-500"
                            style={{ width: `${performance.on_time_rate}%` }}
                        />
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-xl border-2 border-slate-200 dark:border-slate-800 p-6">
                    <div className="flex items-center gap-2 text-blue-600 mb-3">
                        <Target className="h-5 w-5" />
                        <span className="text-sm font-semibold">Completion Rate</span>
                    </div>
                    <div className="text-4xl font-bold text-slate-900 dark:text-white">
                        {(performance.completion_rate || 0).toFixed(0)}%
                    </div>
                    <div className="mt-2 w-full bg-slate-200 rounded-full h-2">
                        <div
                            className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                            style={{ width: `${performance.completion_rate}%` }}
                        />
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-xl border-2 border-slate-200 dark:border-slate-800 p-6">
                    <div className="flex items-center gap-2 text-purple-600 mb-3">
                        <Clock className="h-5 w-5" />
                        <span className="text-sm font-semibold">Avg. Delivery Time</span>
                    </div>
                    <div className="text-4xl font-bold text-slate-900 dark:text-white">
                        {performance.average_delivery_time_minutes || '—'}
                    </div>
                    <p className="text-sm text-slate-500 mt-1">minutes</p>
                </div>
            </div>

            {/* Delivery Stats */}
            <div className="bg-white dark:bg-slate-900 rounded-xl border p-6">
                <h2 className="text-lg font-semibold mb-4">Delivery Statistics</h2>
                <div className="grid md:grid-cols-3 gap-6">
                    <div>
                        <div className="text-sm text-slate-500 mb-1">Total Deliveries</div>
                        <div className="text-3xl font-bold text-slate-900 dark:text-white">{performance.total_deliveries}</div>
                    </div>
                    <div>
                        <div className="text-sm text-slate-500 mb-1">This Month</div>
                        <div className="text-3xl font-bold text-emerald-600">{performance.this_month_deliveries}</div>
                    </div>
                    <div>
                        <div className="text-sm text-slate-500 mb-1">Success Rate</div>
                        <div className="text-3xl font-bold text-blue-600">{(performance.completion_rate || 0).toFixed(0)}%</div>
                    </div>
                </div>
            </div>

            {/* Tips to Improve */}
            <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl border-2 border-blue-200 p-6">
                <h2 className="font-semibold text-lg mb-3 flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-blue-600" />
                    Tips to Improve Your Rating
                </h2>
                <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                    <li className="flex items-start gap-2">
                        <CheckCircle className="h-4 w-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                        <span>Communicate with customers if you're running late</span>
                    </li>
                    <li className="flex items-start gap-2">
                        <CheckCircle className="h-4 w-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                        <span>Handle packages carefully and follow delivery instructions</span>
                    </li>
                    <li className="flex items-start gap-2">
                        <CheckCircle className="h-4 w-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                        <span>Be professional and friendly with every interaction</span>
                    </li>
                    <li className="flex items-start gap-2">
                        <CheckCircle className="h-4 w-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                        <span>Take clear photos of delivered packages</span>
                    </li>
                </ul>
            </div>
        </div>
    );
}
