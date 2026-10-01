"use client";

import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { Navbar } from "@/components/layout/navbar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import Link from "next/link";
import {
    Users,
    Clock,
    Tag,
    ArrowRight,
    Zap,
    TrendingDown,
    Loader2,
    ShoppingBag,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface GroupBuy {
    id: number;
    product_id: number;
    name: string;
    description: string;
    original_price: number;
    group_price: number;
    discount_percent: number;
    min_quantity: number;
    max_quantity: number | null;
    current_quantity: number;
    status: string;
    ends_at: string;
    product_name: string;
    product_image: string;
    vendor_name: string;
    participant_count: number;
}

function GroupBuyCard({ groupBuy }: { groupBuy: GroupBuy }) {
    const progress = Math.min((groupBuy.current_quantity / groupBuy.min_quantity) * 100, 100);
    const remaining = groupBuy.min_quantity - groupBuy.current_quantity;
    const isReached = groupBuy.status === "reached" || groupBuy.current_quantity >= groupBuy.min_quantity;

    // Calculate time remaining
    const endsAt = new Date(groupBuy.ends_at);
    const now = new Date();
    const hoursRemaining = Math.max(0, Math.floor((endsAt.getTime() - now.getTime()) / (1000 * 60 * 60)));
    const daysRemaining = Math.floor(hoursRemaining / 24);

    return (
        <Link href={`/group-buys/${groupBuy.id}`}>
            <Card className="overflow-hidden hover:shadow-lg transition-all duration-300 group cursor-pointer h-full">
                {/* Image */}
                <div className="relative h-48 bg-gradient-to-br from-slate-100 to-slate-200 overflow-hidden">
                    {groupBuy.product_image ? (
                        <img
                            src={groupBuy.product_image}
                            alt={groupBuy.product_name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center">
                            <ShoppingBag className="h-16 w-16 text-slate-300" />
                        </div>
                    )}

                    {/* Discount Badge */}
                    <Badge className="absolute top-3 left-3 bg-red-500 text-white">
                        <TrendingDown className="h-3 w-3 mr-1" />
                        {groupBuy.discount_percent}% OFF
                    </Badge>

                    {/* Status Badge */}
                    {isReached && (
                        <Badge className="absolute top-3 right-3 bg-emerald-500 text-white animate-pulse">
                            <Zap className="h-3 w-3 mr-1" />
                            Goal Reached!
                        </Badge>
                    )}
                </div>

                <CardContent className="p-4">
                    {/* Vendor */}
                    <p className="text-xs text-slate-500 mb-1">{groupBuy.vendor_name}</p>

                    {/* Product Name */}
                    <h3 className="font-semibold text-slate-900 mb-2 line-clamp-2">
                        {groupBuy.name}
                    </h3>

                    {/* Prices */}
                    <div className="flex items-baseline gap-2 mb-3">
                        <span className="text-2xl font-bold text-emerald-600">
                            £{groupBuy.group_price.toFixed(2)}
                        </span>
                        <span className="text-sm text-slate-400 line-through">
                            £{groupBuy.original_price.toFixed(2)}
                        </span>
                    </div>

                    {/* Progress */}
                    <div className="mb-3">
                        <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                            <span className="flex items-center gap-1">
                                <Users className="h-3 w-3" />
                                {groupBuy.current_quantity} joined
                            </span>
                            <span>Goal: {groupBuy.min_quantity}</span>
                        </div>
                        <Progress
                            value={progress}
                            className={cn(
                                "h-2",
                                isReached ? "[&>div]:bg-emerald-500" : "[&>div]:bg-primary-500"
                            )}
                        />
                        {!isReached && remaining > 0 && (
                            <p className="text-xs text-amber-600 mt-1 font-medium">
                                {remaining} more needed to unlock!
                            </p>
                        )}
                    </div>

                    {/* Time Remaining */}
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1 text-sm text-slate-500">
                            <Clock className="h-4 w-4" />
                            {daysRemaining > 0 ? (
                                <span>{daysRemaining}d {hoursRemaining % 24}h left</span>
                            ) : hoursRemaining > 0 ? (
                                <span className="text-amber-600 font-medium">{hoursRemaining}h left</span>
                            ) : (
                                <span className="text-red-500 font-medium">Ending soon!</span>
                            )}
                        </div>
                        <Button size="sm" variant="ghost" className="text-primary-600">
                            View <ArrowRight className="h-4 w-4 ml-1" />
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </Link>
    );
}

export default function GroupBuysPage() {
    const [groupBuys, setGroupBuys] = useState<GroupBuy[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadGroupBuys = async () => {
            try {
                const response = await api.groupBuys.list({ limit: 20 });
                if (response.success && response.data) {
                    setGroupBuys(response.data);
                }
            } catch (err) {
                console.error("Failed to load group buys:", err);
            } finally {
                setLoading(false);
            }
        };

        loadGroupBuys();
    }, []);

    return (
        <div className="min-h-screen bg-slate-50">
            <Navbar />

            {/* Hero */}
            <section className="bg-gradient-to-r from-primary-600 via-primary-500 to-accent-500 text-white py-16">
                <div className="container-width px-4">
                    <div className="max-w-2xl">
                        <Badge className="bg-white/20 text-white mb-4">
                            <Users className="h-3 w-3 mr-1" />
                            Group Buying Power
                        </Badge>
                        <h1 className="text-4xl font-bold mb-4">
                            Join Forces, Save More
                        </h1>
                        <p className="text-lg text-white/80">
                            When enough buyers join together, everyone unlocks the bulk discount price.
                            No minimum order for you – just join and wait for the goal to be reached!
                        </p>
                    </div>
                </div>
            </section>

            {/* Stats */}
            <section className="container-width px-4 -mt-8">
                <div className="grid grid-cols-3 gap-4">
                    <Card className="text-center p-4">
                        <p className="text-3xl font-bold text-slate-900">{groupBuys.length}</p>
                        <p className="text-sm text-slate-500">Active Campaigns</p>
                    </Card>
                    <Card className="text-center p-4">
                        <p className="text-3xl font-bold text-emerald-600">
                            {groupBuys.filter(g => g.status === "reached").length}
                        </p>
                        <p className="text-sm text-slate-500">Goals Reached</p>
                    </Card>
                    <Card className="text-center p-4">
                        <p className="text-3xl font-bold text-primary-600">
                            {Math.max(...groupBuys.map(g => g.discount_percent), 0).toFixed(0)}%
                        </p>
                        <p className="text-sm text-slate-500">Max Discount</p>
                    </Card>
                </div>
            </section>

            {/* Group Buys Grid */}
            <section className="container-width px-4 py-12">
                <h2 className="text-2xl font-bold text-slate-900 mb-6">Active Group Buys</h2>

                {loading ? (
                    <div className="flex items-center justify-center py-20">
                        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
                    </div>
                ) : groupBuys.length === 0 ? (
                    <div className="text-center py-20">
                        <ShoppingBag className="h-16 w-16 mx-auto text-slate-300 mb-4" />
                        <h3 className="text-xl font-semibold text-slate-900 mb-2">
                            No Active Group Buys
                        </h3>
                        <p className="text-slate-500">
                            Check back soon for new group buying opportunities!
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {groupBuys.map((groupBuy) => (
                            <GroupBuyCard key={groupBuy.id} groupBuy={groupBuy} />
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}
