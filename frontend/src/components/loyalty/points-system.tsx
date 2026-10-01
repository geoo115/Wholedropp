"use client";

import { useState, useEffect } from "react";
import {
    Award,
    Gift,
    Star,
    TrendingUp,
    Zap,
    Crown,
    ChevronRight,
    Sparkles,
    History,
    ArrowRight
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatGBP } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { api } from "@/lib/api";

// Types
interface LoyaltyTier {
    name: string;
    minPoints: number;
    multiplier: number;
    color: string;
    icon: React.ElementType;
    benefits: string[];
}

interface PointTransaction {
    id: number;
    type: "earned" | "redeemed" | "expired" | "bonus";
    points: number;
    description: string;
    date: string;
    orderId?: number;
}

interface Reward {
    id: number;
    name: string;
    description: string;
    pointsCost: number;
    type: "discount" | "shipping" | "product" | "cashback";
    value?: number;
    icon?: string;
}

// Tiers
const tiers: LoyaltyTier[] = [
    { name: "Bronze", minPoints: 0, multiplier: 1, color: "from-amber-600 to-amber-700", icon: Award, benefits: ["1 point per £1 spent", "Member-only deals"] },
    { name: "Silver", minPoints: 5000, multiplier: 1.5, color: "from-slate-400 to-slate-500", icon: Star, benefits: ["1.5x points", "Priority support", "Early access"] },
    { name: "Gold", minPoints: 15000, multiplier: 2, color: "from-yellow-500 to-amber-500", icon: Crown, benefits: ["2x points", "Free shipping", "Exclusive products"] },
    { name: "Platinum", minPoints: 50000, multiplier: 3, color: "from-slate-700 to-slate-900", icon: Sparkles, benefits: ["3x points", "Personal account manager", "VIP events"] },
];

// Get current tier
function getCurrentTier(points: number): LoyaltyTier {
    return [...tiers].reverse().find(t => points >= t.minPoints) || tiers[0];
}

// Get next tier
function getNextTier(points: number): LoyaltyTier | null {
    const current = getCurrentTier(points);
    const currentIndex = tiers.findIndex(t => t.name === current.name);
    return currentIndex < tiers.length - 1 ? tiers[currentIndex + 1] : null;
}

// Points Balance Card
interface PointsBalanceProps {
    className?: string;
}

export function PointsBalanceCard({ className }: PointsBalanceProps) {
    const [balance, setBalance] = useState<{ total: number; lifetime: number }>({ total: 0, lifetime: 0 });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchBalance() {
            try {
                const res = await api.loyalty.getBalance();
                if ((res as any).success !== false) {
                    const data = (res as any).data || res;
                    setBalance({
                        total: data.points,
                        lifetime: data.points // Mapping current points to lifetime for now as backend doesn't track lifetime separately yet
                    });
                }
            } catch (err) {
                console.error("Failed to fetch balance", err);
            } finally {
                setLoading(false);
            }
        }
        fetchBalance();
    }, []);

    const tier = getCurrentTier(balance.lifetime);
    const nextTier = getNextTier(balance.lifetime);
    const progress = nextTier
        ? ((balance.lifetime - tier.minPoints) / (nextTier.minPoints - tier.minPoints)) * 100
        : 100;

    const Icon = tier.icon;

    if (loading) return <Card className={cn("p-6 animate-pulse bg-slate-100", className)} />;

    return (
        <Card className={cn("overflow-hidden", className)}>
            <div className={cn("p-6 text-white bg-gradient-to-br", tier.color)}>
                <div className="flex items-start justify-between mb-4">
                    <div>
                        <p className="text-sm opacity-80">Available Points</p>
                        <p className="text-4xl font-bold">{balance.total.toLocaleString()}</p>
                    </div>
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-white/20 rounded-full">
                        <Icon className="h-4 w-4" />
                        <span className="text-sm font-semibold">{tier.name}</span>
                    </div>
                </div>

                {nextTier && (
                    <div className="space-y-2">
                        <div className="flex justify-between text-sm opacity-80">
                            <span>{nextTier.minPoints - balance.lifetime} points to {nextTier.name}</span>
                            <span>{Math.round(progress)}%</span>
                        </div>
                        <div className="h-2 bg-white/20 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-white rounded-full transition-all"
                                style={{ width: `${Math.min(progress, 100)}%` }}
                            />
                        </div>
                    </div>
                )}
            </div>

            <CardContent className="p-4">
                <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">Earn {tier.multiplier}x points on all purchases</span>
                    <span className="font-medium text-slate-900">{formatGBP(balance.total / 100)} value</span>
                </div>
            </CardContent>
        </Card>
    );
}

// Compact Points Display (for navbar/header)
export function PointsBadge({ className }: { className?: string }) {
    const [points, setPoints] = useState(0);

    useEffect(() => {
        api.loyalty.getBalance().then(res => {
            const data = (res as any).data || res;
            if ((res as any).success !== false) setPoints(data.points);
        });
    }, []);

    return (
        <div className={cn(
            "flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-amber-100 to-yellow-100 rounded-full",
            className
        )}>
            <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
            <span className="text-sm font-semibold text-amber-700">{points.toLocaleString()}</span>
        </div>
    );
}

// Rewards Catalog
interface RewardsCatalogProps {
    className?: string;
}

export function RewardsCatalog({ className }: RewardsCatalogProps) {
    const [rewards, setRewards] = useState<Reward[]>([]);
    const [userPoints, setUserPoints] = useState(0);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchData() {
            try {
                const [pointsRes, rewardsRes] = await Promise.all([
                    api.loyalty.getBalance(),
                    api.loyalty.getRewards()
                ]);

                const pointsData = (pointsRes as any).data || pointsRes;
                if ((pointsRes as any).success !== false) setUserPoints(pointsData.points);
                if (rewardsRes.success && rewardsRes.data) {
                    setRewards(rewardsRes.data.map((r: any) => ({
                        id: r.id,
                        name: r.name,
                        description: r.description,
                        pointsCost: r.points_cost,
                        type: r.reward_type,
                        value: r.reward_value
                    })));
                }
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        }
        fetchData();
    }, []);

    const handleRedeem = async (reward: Reward) => {
        if (userPoints < reward.pointsCost) {
            toast.error("Not enough points");
            return;
        }
        try {
            const res = await api.loyalty.redeem(reward.id);
            if (res.success) {
                toast.success(`Redeemed ${reward.name}!`);
                setUserPoints(prev => prev - reward.pointsCost);
            } else {
                toast.error(res.message || "Redemption failed");
            }
        } catch (err) {
            toast.error("Failed to redeem reward");
        }
    };

    if (loading) return <div className="p-8 text-center">Loading rewards...</div>;

    return (
        <Card className={className}>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                    <Gift className="h-5 w-5 text-primary-600" />
                    Rewards Catalog
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {rewards.length === 0 ? (
                        <p className="text-slate-500 col-span-2 text-center py-4">No rewards available currently.</p>
                    ) : (
                        rewards.map((reward) => {
                            const canAfford = userPoints >= reward.pointsCost;

                            return (
                                <div
                                    key={reward.id}
                                    className={cn(
                                        "p-4 rounded-xl border-2 transition-all",
                                        canAfford
                                            ? "border-primary-200 bg-primary-50/30 hover:border-primary-300"
                                            : "border-slate-200 bg-slate-50/50"
                                    )}
                                >
                                    <div className="flex items-start justify-between mb-3">
                                        <div>
                                            <p className="font-semibold text-slate-900">{reward.name}</p>
                                            <p className="text-sm text-slate-500">{reward.description}</p>
                                        </div>
                                        <Badge className={canAfford ? "bg-primary-100 text-primary-700" : "bg-slate-100 text-slate-600"}>
                                            {reward.pointsCost.toLocaleString()} pts
                                        </Badge>
                                    </div>

                                    <Button
                                        size="sm"
                                        variant={canAfford ? "primary" : "outline"}
                                        disabled={!canAfford}
                                        onClick={() => handleRedeem(reward)}
                                        className="w-full"
                                    >
                                        {canAfford ? "Redeem" : `Need ${(reward.pointsCost - userPoints).toLocaleString()} more`}
                                    </Button>
                                </div>
                            );
                        })
                    )}
                </div>
            </CardContent>
        </Card>
    );
}

// Points History
interface PointsHistoryProps {
    className?: string;
}

export function PointsHistory({ className }: PointsHistoryProps) {
    const [transactions, setTransactions] = useState<PointTransaction[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchHistory() {
            try {
                const res = await api.loyalty.getHistory();
                if (res.success && res.data) {
                    setTransactions(res.data.map((t: any) => ({
                        id: t.id,
                        type: t.amount > 0 ? (t.description.includes('Bonus') ? 'bonus' : 'earned') : 'redeemed',
                        points: t.amount,
                        description: t.description,
                        date: t.created_at,
                        orderId: t.reference_id ? parseInt(t.reference_id.replace(/\D/g, '')) : undefined
                    })));
                }
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        }
        fetchHistory();
    }, []);

    const typeConfig: Record<string, { color: string, bg: string, icon: any }> = {
        earned: { color: "text-emerald-600", bg: "bg-emerald-100", icon: TrendingUp },
        redeemed: { color: "text-primary-600", bg: "bg-primary-100", icon: Gift },
        expired: { color: "text-red-600", bg: "bg-red-100", icon: History },
        bonus: { color: "text-amber-600", bg: "bg-amber-100", icon: Zap },
    };

    if (loading) return <div className="p-8 text-center">Loading history...</div>;

    return (
        <Card className={className}>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                    <History className="h-5 w-5 text-slate-600" />
                    Points History
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="space-y-3">
                    {transactions.length === 0 ? (
                        <p className="text-slate-500 text-center py-4">No points history yet.</p>
                    ) : (
                        transactions.map((tx) => {
                            const config = typeConfig[tx.type] || typeConfig.earned;
                            const Icon = config.icon;

                            return (
                                <div key={tx.id} className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                                    <div className={cn("w-10 h-10 rounded-full flex items-center justify-center", config.bg)}>
                                        <Icon className={cn("h-5 w-5", config.color)} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="font-medium text-sm text-slate-900">{tx.description}</p>
                                        <p className="text-xs text-slate-500">
                                            {new Date(tx.date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                                        </p>
                                    </div>
                                    <p className={cn(
                                        "font-bold",
                                        tx.points > 0 ? "text-emerald-600" : "text-slate-600"
                                    )}>
                                        {tx.points > 0 ? "+" : ""}{tx.points.toLocaleString()}
                                    </p>
                                </div>
                            );
                        })
                    )}
                </div>
            </CardContent>
        </Card>
    );
}

// Tier Benefits Display
export function TierBenefits({ currentTier, className }: { currentTier: string; className?: string }) {
    return (
        <Card className={className}>
            <CardHeader>
                <CardTitle className="text-lg">Membership Tiers</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    {tiers.map((tier) => {
                        const Icon = tier.icon;
                        const isCurrent = tier.name === currentTier;

                        return (
                            <div
                                key={tier.name}
                                className={cn(
                                    "p-4 rounded-xl border-2 transition-all",
                                    isCurrent ? "border-primary-300 bg-primary-50" : "border-slate-200"
                                )}
                            >
                                <div className="flex items-center gap-3 mb-2">
                                    <div className={cn("w-10 h-10 rounded-full flex items-center justify-center bg-gradient-to-br text-white", tier.color)}>
                                        <Icon className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <p className="font-bold text-slate-900">{tier.name}</p>
                                        <p className="text-xs text-slate-500">{tier.minPoints.toLocaleString()}+ points</p>
                                    </div>
                                    {isCurrent && (
                                        <Badge className="ml-auto bg-primary-100 text-primary-700">Current</Badge>
                                    )}
                                </div>
                                <ul className="text-sm text-slate-600 space-y-1 ml-13">
                                    {tier.benefits.map((benefit, i) => (
                                        <li key={i} className="flex items-center gap-2">
                                            <div className="w-1.5 h-1.5 rounded-full bg-primary-500" />
                                            {benefit}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        );
                    })}
                </div>
            </CardContent>
        </Card>
    );
}
