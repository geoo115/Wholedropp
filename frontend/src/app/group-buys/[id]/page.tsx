"use client";

import { useState, useEffect, use } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/auth-context";
import { Navbar } from "@/components/layout/navbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import Link from "next/link";
import {
    Users,
    Clock,
    TrendingDown,
    Check,
    ShoppingBag,
    Loader2,
    Building2,
    ArrowLeft,
    Share2,
    Zap,
    Minus,
    Plus,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface GroupBuyDetail {
    id: number;
    product_id: number;
    vendor_id: number;
    name: string;
    description: string;
    original_price: number;
    group_price: number;
    discount_percent: number;
    min_quantity: number;
    max_quantity: number | null;
    current_quantity: number;
    status: string;
    starts_at: string;
    ends_at: string;
    product_name: string;
    product_image: string;
    vendor_name: string;
    participant_count: number;
}

interface Participant {
    id: number;
    user_id: number;
    quantity: number;
    status: string;
    user_name: string;
    business_name: string;
    joined_at: string;
}

export default function GroupBuyDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const resolvedParams = use(params);
    const { user } = useAuth();
    const isAuthenticated = !!user;
    const [groupBuy, setGroupBuy] = useState<GroupBuyDetail | null>(null);
    const [participants, setParticipants] = useState<Participant[]>([]);
    const [loading, setLoading] = useState(true);
    const [joining, setJoining] = useState(false);
    const [isParticipating, setIsParticipating] = useState(false);
    const [myQuantity, setMyQuantity] = useState(1);
    const [quantity, setQuantity] = useState(1);

    const groupBuyId = parseInt(resolvedParams.id);

    useEffect(() => {
        const loadData = async () => {
            try {
                const response = await api.groupBuys.get(groupBuyId);
                if (response.success && response.data) {
                    setGroupBuy(response.data.group_buy);
                    setParticipants(response.data.participants || []);
                }

                // Check if user is participating
                if (isAuthenticated) {
                    const partRes = await api.groupBuys.checkParticipation(groupBuyId);
                    if (partRes.success) {
                        setIsParticipating(partRes.data?.participating || false);
                        if (partRes.data?.data?.quantity) {
                            setMyQuantity(partRes.data.data.quantity);
                        }
                    }
                }
            } catch (err) {
                console.error("Failed to load group buy:", err);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [groupBuyId, isAuthenticated]);

    const handleJoin = async () => {
        if (!isAuthenticated) {
            toast.error("Please login to join this group buy");
            return;
        }

        setJoining(true);
        try {
            const response = await api.groupBuys.join(groupBuyId, quantity);
            if (response.success) {
                toast.success("Successfully joined the group buy!");
                setIsParticipating(true);
                setMyQuantity(response.data?.quantity || quantity);
                // Refresh data
                const refreshRes = await api.groupBuys.get(groupBuyId);
                if (refreshRes.success && refreshRes.data) {
                    setGroupBuy(refreshRes.data.group_buy);
                    setParticipants(refreshRes.data.participants || []);
                }
            } else {
                toast.error(response.error || "Failed to join");
            }
        } catch (err) {
            toast.error("Failed to join group buy");
        } finally {
            setJoining(false);
        }
    };

    const handleLeave = async () => {
        setJoining(true);
        try {
            const response = await api.groupBuys.leave(groupBuyId);
            if (response.success) {
                toast.success("Left the group buy");
                setIsParticipating(false);
                // Refresh data
                const refreshRes = await api.groupBuys.get(groupBuyId);
                if (refreshRes.success && refreshRes.data) {
                    setGroupBuy(refreshRes.data.group_buy);
                    setParticipants(refreshRes.data.participants || []);
                }
            }
        } catch (err) {
            toast.error("Failed to leave");
        } finally {
            setJoining(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-50">
                <Navbar />
                <div className="flex items-center justify-center py-32">
                    <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
                </div>
            </div>
        );
    }

    if (!groupBuy) {
        return (
            <div className="min-h-screen bg-slate-50">
                <Navbar />
                <div className="container-width px-4 py-16 text-center">
                    <ShoppingBag className="h-16 w-16 mx-auto text-slate-300 mb-4" />
                    <h1 className="text-2xl font-bold text-slate-900 mb-2">Group Buy Not Found</h1>
                    <Link href="/group-buys">
                        <Button>Browse Group Buys</Button>
                    </Link>
                </div>
            </div>
        );
    }

    const progress = Math.min((groupBuy.current_quantity / groupBuy.min_quantity) * 100, 100);
    const remaining = Math.max(0, groupBuy.min_quantity - groupBuy.current_quantity);
    const isReached = groupBuy.status === "reached" || groupBuy.current_quantity >= groupBuy.min_quantity;
    const savings = groupBuy.original_price - groupBuy.group_price;

    const endsAt = new Date(groupBuy.ends_at);
    const now = new Date();
    const hoursRemaining = Math.max(0, Math.floor((endsAt.getTime() - now.getTime()) / (1000 * 60 * 60)));
    const daysRemaining = Math.floor(hoursRemaining / 24);

    return (
        <div className="min-h-screen bg-slate-50">
            <Navbar />

            {/* Breadcrumb */}
            <div className="container-width px-4 py-4">
                <Link href="/group-buys" className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
                    <ArrowLeft className="h-4 w-4" />
                    Back to Group Buys
                </Link>
            </div>

            <div className="container-width px-4 pb-16">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Left - Image & Info */}
                    <div>
                        <div className="relative rounded-2xl overflow-hidden bg-white shadow-sm mb-6">
                            {groupBuy.product_image ? (
                                <img
                                    src={groupBuy.product_image}
                                    alt={groupBuy.product_name}
                                    className="w-full aspect-square object-cover"
                                />
                            ) : (
                                <div className="w-full aspect-square bg-slate-100 flex items-center justify-center">
                                    <ShoppingBag className="h-24 w-24 text-slate-300" />
                                </div>
                            )}

                            {/* Badges */}
                            <Badge className="absolute top-4 left-4 bg-red-500 text-white text-lg px-3 py-1">
                                <TrendingDown className="h-4 w-4 mr-1" />
                                {groupBuy.discount_percent}% OFF
                            </Badge>

                            {isReached && (
                                <Badge className="absolute top-4 right-4 bg-emerald-500 text-white text-lg px-3 py-1 animate-pulse">
                                    <Zap className="h-4 w-4 mr-1" />
                                    Goal Reached!
                                </Badge>
                            )}
                        </div>

                        {/* Description */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">About This Group Buy</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-slate-600">{groupBuy.description}</p>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Right - Details & Action */}
                    <div className="space-y-6">
                        {/* Title & Vendor */}
                        <div>
                            <div className="flex items-center gap-2 mb-2">
                                <Building2 className="h-4 w-4 text-slate-400" />
                                <span className="text-sm text-slate-500">{groupBuy.vendor_name}</span>
                            </div>
                            <h1 className="text-3xl font-bold text-slate-900 mb-2">{groupBuy.name}</h1>
                            <p className="text-slate-600">{groupBuy.product_name}</p>
                        </div>

                        {/* Pricing */}
                        <Card className="bg-gradient-to-br from-emerald-50 to-white border-emerald-100">
                            <CardContent className="pt-6">
                                <div className="flex items-baseline gap-4 mb-4">
                                    <span className="text-4xl font-bold text-emerald-600">
                                        £{groupBuy.group_price.toFixed(2)}
                                    </span>
                                    <span className="text-xl text-slate-400 line-through">
                                        £{groupBuy.original_price.toFixed(2)}
                                    </span>
                                </div>
                                <div className="flex items-center gap-2 text-emerald-700 bg-emerald-100 rounded-lg px-3 py-2 w-fit">
                                    <Check className="h-5 w-5" />
                                    <span className="font-medium">Save £{savings.toFixed(2)} per unit</span>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Progress */}
                        <Card>
                            <CardContent className="pt-6">
                                <div className="flex items-center justify-between mb-2">
                                    <div className="flex items-center gap-2">
                                        <Users className="h-5 w-5 text-primary-500" />
                                        <span className="font-semibold text-slate-900">
                                            {groupBuy.current_quantity} joined
                                        </span>
                                    </div>
                                    <span className="text-slate-500">
                                        Goal: {groupBuy.min_quantity}
                                    </span>
                                </div>

                                <Progress
                                    value={progress}
                                    className={cn(
                                        "h-4 mb-3",
                                        isReached ? "[&>div]:bg-emerald-500" : "[&>div]:bg-primary-500"
                                    )}
                                />

                                {!isReached && remaining > 0 && (
                                    <p className="text-amber-600 font-medium">
                                        🔥 {remaining} more buyers needed to unlock the deal!
                                    </p>
                                )}
                                {isReached && (
                                    <p className="text-emerald-600 font-medium flex items-center gap-1">
                                        <Zap className="h-4 w-4" />
                                        Goal reached! Join now to lock in this price.
                                    </p>
                                )}
                            </CardContent>
                        </Card>

                        {/* Time Remaining */}
                        <Card>
                            <CardContent className="pt-6">
                                <div className="flex items-center gap-3">
                                    <Clock className="h-6 w-6 text-slate-400" />
                                    <div>
                                        <p className="text-sm text-slate-500">Ends in</p>
                                        <p className="text-xl font-bold text-slate-900">
                                            {daysRemaining > 0
                                                ? `${daysRemaining} days, ${hoursRemaining % 24} hours`
                                                : hoursRemaining > 0
                                                    ? `${hoursRemaining} hours`
                                                    : "Ending soon!"}
                                        </p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Join/Leave Action */}
                        {isParticipating ? (
                            <Card className="border-emerald-200 bg-emerald-50">
                                <CardContent className="pt-6">
                                    <div className="flex items-center gap-2 mb-4">
                                        <Check className="h-5 w-5 text-emerald-600" />
                                        <span className="font-semibold text-emerald-700">
                                            You've joined with {myQuantity} unit{myQuantity > 1 ? "s" : ""}!
                                        </span>
                                    </div>
                                    <Button
                                        variant="outline"
                                        onClick={handleLeave}
                                        disabled={joining}
                                        className="w-full border-red-200 text-red-600 hover:bg-red-50"
                                    >
                                        {joining ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                                        Leave Group Buy
                                    </Button>
                                </CardContent>
                            </Card>
                        ) : (
                            <Card>
                                <CardContent className="pt-6">
                                    <label className="block text-sm font-medium text-slate-700 mb-2">
                                        Quantity
                                    </label>
                                    <div className="flex items-center gap-3 mb-4">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setQuantity(Math.max(1, quantity - 1))}
                                        >
                                            <Minus className="h-4 w-4" />
                                        </Button>
                                        <Input
                                            type="number"
                                            value={quantity}
                                            onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                                            className="w-20 text-center"
                                            min={1}
                                        />
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setQuantity(quantity + 1)}
                                        >
                                            <Plus className="h-4 w-4" />
                                        </Button>
                                        <span className="text-slate-500">
                                            = £{(groupBuy.group_price * quantity).toFixed(2)}
                                        </span>
                                    </div>

                                    <Button
                                        onClick={handleJoin}
                                        disabled={joining}
                                        className="w-full h-12 text-lg"
                                    >
                                        {joining ? (
                                            <Loader2 className="h-5 w-5 animate-spin mr-2" />
                                        ) : (
                                            <Users className="h-5 w-5 mr-2" />
                                        )}
                                        Join Group Buy
                                    </Button>

                                    {!isAuthenticated && (
                                        <p className="text-sm text-slate-500 text-center mt-3">
                                            <Link href="/auth/login" className="text-primary-600 hover:underline">
                                                Login
                                            </Link> to join this group buy
                                        </p>
                                    )}
                                </CardContent>
                            </Card>
                        )}

                        {/* Share */}
                        <Button variant="outline" className="w-full" onClick={() => {
                            navigator.clipboard.writeText(window.location.href);
                            toast.success("Link copied!");
                        }}>
                            <Share2 className="h-4 w-4 mr-2" />
                            Share with others
                        </Button>
                    </div>
                </div>

                {/* Participants */}
                <Card className="mt-8">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Users className="h-5 w-5" />
                            Participants ({participants.length})
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {participants.length === 0 ? (
                            <p className="text-center text-slate-500 py-8">
                                Be the first to join this group buy!
                            </p>
                        ) : (
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                {participants.slice(0, 8).map((p) => (
                                    <div key={p.id} className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                                        <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center">
                                            <span className="text-primary-600 font-semibold">
                                                {p.business_name?.charAt(0) || p.user_name?.charAt(0) || "?"}
                                            </span>
                                        </div>
                                        <div>
                                            <p className="font-medium text-slate-900 text-sm truncate">
                                                {p.business_name || p.user_name}
                                            </p>
                                            <p className="text-xs text-slate-500">{p.quantity} unit{p.quantity > 1 ? "s" : ""}</p>
                                        </div>
                                    </div>
                                ))}
                                {participants.length > 8 && (
                                    <div className="flex items-center justify-center p-3 bg-slate-100 rounded-lg">
                                        <span className="text-slate-500 font-medium">
                                            +{participants.length - 8} more
                                        </span>
                                    </div>
                                )}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
