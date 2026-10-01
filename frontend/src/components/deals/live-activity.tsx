"use client";

import { useState, useEffect } from "react";
import { Eye, TrendingUp, User } from "lucide-react";

interface LiveActivityProps {
    dealId: number;
    viewing?: number;
    recentJoins?: { name: string; city: string; time: string }[];
}

// Mock names and cities for social proof
const mockNames = ["Sarah", "James", "Emma", "Oliver", "Sophie", "Alex", "Lucy", "Tom", "Grace", "Ben"];
const mockCities = ["Manchester", "London", "Birmingham", "Leeds", "Liverpool", "Bristol", "Sheffield", "Glasgow", "Edinburgh", "Cardiff"];

function getRandomItem<T>(arr: T[]): T {
    return arr[Math.floor(Math.random() * arr.length)];
}

export function LiveActivity({ dealId, viewing = 0, recentJoins = [] }: LiveActivityProps) {
    const [viewingCount, setViewingCount] = useState(viewing || Math.floor(Math.random() * 30) + 5);
    const [activityFeed, setActivityFeed] = useState<{ name: string; city: string; time: string }[]>(recentJoins);
    const [showFeed, setShowFeed] = useState(false);

    // Simulate live viewing count changes
    useEffect(() => {
        const interval = setInterval(() => {
            setViewingCount(prev => {
                const change = Math.floor(Math.random() * 5) - 2;
                return Math.max(5, prev + change);
            });
        }, 5000);
        return () => clearInterval(interval);
    }, []);

    // Simulate activity feed
    useEffect(() => {
        if (activityFeed.length === 0) {
            // Generate initial mock activity
            const mockActivity = Array.from({ length: 3 }, () => ({
                name: getRandomItem(mockNames),
                city: getRandomItem(mockCities),
                time: `${Math.floor(Math.random() * 30) + 1}m ago`
            }));
            setActivityFeed(mockActivity);
        }

        const interval = setInterval(() => {
            const newActivity = {
                name: getRandomItem(mockNames),
                city: getRandomItem(mockCities),
                time: "Just now"
            };
            setActivityFeed(prev => [newActivity, ...prev.slice(0, 4)]);
            setShowFeed(true);
            setTimeout(() => setShowFeed(false), 3000);
        }, 15000);

        return () => clearInterval(interval);
    }, [dealId]);

    return (
        <div className="space-y-3">
            {/* Viewing Now */}
            <div className="flex items-center gap-2 text-sm">
                <div className="flex items-center gap-1.5 text-emerald-600">
                    <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                    </span>
                    <Eye className="h-3.5 w-3.5" />
                </div>
                <span className="font-medium text-slate-700">
                    <span className="text-emerald-600 font-bold">{viewingCount}</span> viewing now
                </span>
            </div>

            {/* Recent Activity */}
            {activityFeed.length > 0 && (
                <div className={`overflow-hidden transition-all duration-500 ${showFeed ? 'max-h-16' : 'max-h-8'}`}>
                    <div className="flex items-center gap-2 text-xs text-slate-500 bg-slate-50 rounded-lg px-3 py-2">
                        <User className="h-3 w-3 text-primary-500" />
                        <span>
                            <span className="font-semibold text-slate-700">{activityFeed[0]?.name}</span> from {activityFeed[0]?.city} joined
                        </span>
                        <span className="text-slate-400">{activityFeed[0]?.time}</span>
                    </div>
                </div>
            )}

            {/* Stats */}
            <div className="flex items-center gap-2 text-xs text-slate-500">
                <TrendingUp className="h-3 w-3 text-emerald-500" />
                <span>+{Math.floor(Math.random() * 20) + 5} joined in last hour</span>
            </div>
        </div>
    );
}
