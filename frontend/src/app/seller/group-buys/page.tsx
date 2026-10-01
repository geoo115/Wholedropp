"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { formatGBP } from "@/lib/utils";
import Link from "next/link";
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Plus, Users, Clock, AlertCircle } from "lucide-react";
import { useAuth } from "@/context/auth-context";

interface GroupBuy {
    id: number;
    product_id: number;
    name: string;
    group_price: number;
    current_quantity: number;
    min_quantity: number;
    status: string;
    ends_at: string;
    product_name: string;
    product_image: string;
}

export default function SellerGroupBuysPage() {
    const { user, isAuthReady } = useAuth();
    const [loading, setLoading] = useState(true);
    const [groupBuys, setGroupBuys] = useState<GroupBuy[]>([]);

    useEffect(() => {
        if (!isAuthReady || !user) {
            return;
        }

        const fetchGroupBuys = async () => {
            try {
                setLoading(true);
                const res = await api.groupBuys.getMyGroupBuys();
                if (res.success && res.data) {
                    setGroupBuys(res.data);
                }
            } catch (error) {
                console.error("Failed to fetch group buys:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchGroupBuys();
    }, [isAuthReady, user]);

    // Show loading while auth is initializing
    if (!isAuthReady) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    // Redirect handled by auth context if no user
    if (!user) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Group Buys</h1>
                    <p className="text-slate-500 dark:text-slate-400">Manage your volume discount offers.</p>
                </div>
                <Link href="/seller/products">
                    <Button className="bg-primary-600 hover:bg-primary-700">
                        <Plus className="mr-2 h-4 w-4" />
                        Create Group Buy
                    </Button>
                </Link>
            </div>

            {groupBuys.length === 0 ? (
                <Card className="bg-slate-50 dark:bg-slate-800 border-dashed">
                    <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                        <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-4">
                            <Users className="h-8 w-8 text-slate-400" />
                        </div>
                        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                            No Group Buys Active
                        </h3>
                        <p className="text-slate-500 max-w-sm mt-2 mb-6">
                            Create a group buy to offer volume discounts and increase sales specific products.
                        </p>
                        <Link href="/seller/products">
                            <Button variant="outline">Browse Products to Create Offer</Button>
                        </Link>
                    </CardContent>
                </Card>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {groupBuys.map((gb) => {
                        const progress = Math.min(
                            (gb.current_quantity / gb.min_quantity) * 100,
                            100
                        );
                        const isEnded = new Date(gb.ends_at) < new Date();
                        const daysLeft = Math.ceil(
                            (new Date(gb.ends_at).getTime() - new Date().getTime()) /
                            (1000 * 60 * 60 * 24)
                        );

                        return (
                            <Card key={gb.id} className="overflow-hidden flex flex-col">
                                <div className="aspect-video w-full bg-slate-100 relative">
                                    {gb.product_image ? (
                                        <img
                                            src={gb.product_image}
                                            alt={gb.product_name}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="flex items-center justify-center h-full bg-slate-100 dark:bg-slate-800">
                                            <Users className="h-12 w-12 text-slate-300 dark:text-slate-600" />
                                        </div>
                                    )}
                                    <div className="absolute top-2 right-2">
                                        <Badge
                                            className={
                                                gb.status === "active" && !isEnded
                                                    ? "bg-emerald-500"
                                                    : "bg-slate-500"
                                            }
                                        >
                                            {gb.status === "active" && !isEnded ? "Active" : "Example Status"}
                                            {/* logic for status display needs refinement if status is raw string */}
                                            {gb.status.charAt(0).toUpperCase() + gb.status.slice(1)}
                                        </Badge>
                                    </div>
                                </div>
                                <CardHeader>
                                    <CardTitle className="line-clamp-1">{gb.name}</CardTitle>
                                    <CardDescription className="line-clamp-1">
                                        {gb.product_name}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4 flex-1">
                                    <div className="flex items-end justify-between">
                                        <div>
                                            <p className="text-sm text-slate-500 dark:text-slate-400">Group Price</p>
                                            <p className="text-lg font-bold text-primary-600">
                                                {formatGBP(gb.group_price)}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-sm text-slate-500 dark:text-slate-400">Target</p>
                                            <p className="font-medium">
                                                {gb.min_quantity} units
                                            </p>
                                        </div>
                                    </div>

                                    <div className="space-y-1.5">
                                        <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                                            <span>{gb.current_quantity} pledged</span>
                                            <span>{Math.round(progress)}%</span>
                                        </div>
                                        <Progress value={progress} className="h-2" />
                                    </div>

                                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                                        <Clock className="h-3.5 w-3.5" />
                                        <span>
                                            {isEnded
                                                ? "Ended on " + new Date(gb.ends_at).toLocaleDateString()
                                                : `${daysLeft} days remaining`}
                                        </span>
                                    </div>
                                </CardContent>
                                <CardFooter className="bg-slate-50 dark:bg-slate-800 p-4 border-t dark:border-slate-800">
                                    <Link href={`/seller/group-buys/${gb.id}`} className="w-full">
                                        <Button variant="outline" className="w-full">
                                            Manage Details
                                        </Button>
                                    </Link>
                                </CardFooter>
                            </Card>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
