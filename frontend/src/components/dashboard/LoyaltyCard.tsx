"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Star, TrendingUp, Gift, Crown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PremiumDataCard, PremiumProgress } from "./premium";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";

interface LoyaltyData {
    points: number;
    tier: string;
    next_tier: string;
    points_to_next_tier: number;
    progress: number;
}

export function LoyaltyCard() {
    const [data, setData] = useState<LoyaltyData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchLoyalty = async () => {
            try {
                const res = await api.loyalty.getBalance();
                if ((res as any).success === false) {
                    return;
                }
                // Handle direct data return or wrapped
                const loyaltyData = (res as any).data || res; // Flexible handling
                setData(loyaltyData);
            } catch (error) {
                console.error("Failed to fetch loyalty", error);
            } finally {
                setLoading(false);
            }
        };

        fetchLoyalty();
    }, []);

    if (loading) {
        return <Skeleton className="h-64 w-full rounded-2xl" />;
    }

    if (!data) return null;

    const getTierColor = (tier: string) => {
        switch (tier) {
            case "Gold": return "text-yellow-500 from-yellow-400 to-amber-600";
            case "Silver": return "text-slate-400 from-slate-300 to-slate-500";
            default: return "text-amber-700 from-amber-600 to-amber-800"; // Bronze
        }
    };

    const getTierIcon = (tier: string) => {
        switch (tier) {
            case "Gold": return <Crown className="h-6 w-6 text-yellow-500" />;
            case "Silver": return <Star className="h-6 w-6 text-slate-400" />;
            default: return <Star className="h-6 w-6 text-amber-700" />;
        }
    };

    return (
        <PremiumDataCard
            title="Loyalty Rewards"
            subtitle="Earn points on every order"
            icon={Crown}
            variant="default"
            className="bg-gradient-to-br from-slate-900 to-slate-800 text-white border-0"
        >
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-slate-400 text-sm font-medium uppercase tracking-wider">Current Tier</p>
                        <div className={`text-3xl font-black bg-clip-text text-transparent bg-gradient-to-r ${getTierColor(data.tier)}`}>
                            {data.tier} Member
                        </div>
                    </div>
                    <div className="p-3 bg-white/10 rounded-xl backdrop-blur-md border border-white/10">
                        {getTierIcon(data.tier)}
                    </div>
                </div>

                <div>
                    <div className="flex justify-between items-end mb-2">
                        <div>
                            <span className="text-4xl font-bold text-white tracking-tight">{data.points.toLocaleString()}</span>
                            <span className="text-slate-400 ml-2 text-sm">pts</span>
                        </div>
                        <div className="text-right">
                            <span className="text-xs text-slate-400">Next: {data.next_tier}</span>
                        </div>
                    </div>

                    <PremiumProgress
                        value={data.progress}
                        max={100}
                        color="primary"
                        size="medium"
                    />
                    <p className="text-xs text-slate-400 mt-2 text-right">
                        {data.points_to_next_tier.toLocaleString()} pts to {data.next_tier}
                    </p>
                </div>

                <div className="pt-4 border-t border-white/10 grid grid-cols-2 gap-4">
                    <Button variant="outline" className="w-full bg-white/5 border-white/10 text-white hover:bg-white/10 hover:text-white">
                        <TrendingUp className="h-4 w-4 mr-2" />
                        History
                    </Button>
                    <Button className="w-full bg-gradient-to-r from-yellow-500 to-amber-600 hover:from-yellow-600 hover:to-amber-700 text-white border-0">
                        <Gift className="h-4 w-4 mr-2" />
                        Redeem
                    </Button>
                </div>
            </div>
        </PremiumDataCard>
    );
}
