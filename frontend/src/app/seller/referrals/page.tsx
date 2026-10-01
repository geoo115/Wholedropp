/**
 * Seller Referrals Page
 * 
 * Vendor referral program with shareable link and stats tracking
 * Now uses real API instead of mock data
 */

"use client";

import { useState, useEffect } from "react";
import { Users, Link2, DollarSign, TrendingUp, Copy, Check, Loader2 } from "lucide-react";
import {
    PremiumStatCard,
    PremiumDataCard,
    PremiumTable,
    TableColumn,
} from "@/components/dashboard/premium";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { api } from "@/lib/api";

interface ReferralStats {
    total_referrals: number;
    successful_referrals: number;
    pending_referrals: number;
    total_earned: number;
    referral_code: string;
}

interface Referral {
    id: number;
    referred_email: string;
    referred_name?: string;
    status: "pending" | "completed" | "expired";
    reward_amount: number;
    created_at: string;
}

export default function SellerReferralsPage() {
    const [copied, setCopied] = useState(false);
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState<ReferralStats | null>(null);
    const [referrals, setReferrals] = useState<Referral[]>([]);

    useEffect(() => {
        loadReferralData();
    }, []);

    const loadReferralData = async () => {
        try {
            setLoading(true);
            const [statsRes, listRes] = await Promise.all([
                api.seller.referrals.getStats(),
                api.referrals.list(),
            ]);

            if (statsRes.success && statsRes.data) {
                // Handle nested data structure
                const rawStats = (statsRes.data as any).data || statsRes.data;
                setStats(rawStats as ReferralStats);
            }
            if (listRes.success && listRes.data) {
                setReferrals((listRes.data as any).data || listRes.data || []);
            }
        } catch (error) {
            console.error("Failed to load referrals:", error);
        } finally {
            setLoading(false);
        }
    };

    const referralLink = stats?.referral_code
        ? `https://wholedropp.com/register/vendor?ref=${stats.referral_code}`
        : "Loading...";

    const handleCopy = () => {
        navigator.clipboard.writeText(referralLink);
        setCopied(true);
        toast.success("Referral link copied!");
        setTimeout(() => setCopied(false), 2000);
    };

    const columns: TableColumn<Referral>[] = [
        {
            key: "referred_email",
            label: "Business/Email",
            sortable: true,
            render: (val, row) => (
                <div>
                    <p className="font-medium text-slate-900">{row.referred_name || "Unknown"}</p>
                    <p className="text-xs text-slate-500">{val}</p>
                </div>
            ),
        },
        {
            key: "created_at",
            label: "Referred Date",
            sortable: true,
            render: (val) => new Date(val).toLocaleDateString("en-GB"),
        },
        {
            key: "status",
            label: "Status",
            align: "center",
            render: (val) => (
                <span
                    className={`px-2 py-1 rounded-full text-xs font-semibold ${val === "completed"
                        ? "bg-emerald-100 text-emerald-700"
                        : val === "pending"
                            ? "bg-amber-100 text-amber-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                >
                    {val.charAt(0).toUpperCase() + val.slice(1)}
                </span>
            ),
        },
        {
            key: "reward_amount",
            label: "Reward",
            align: "right",
            sortable: true,
            render: (val) => `£${val}`,
        },
    ];

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <Loader2 className="h-10 w-10 animate-spin text-primary-600" />
            </div>
        );
    }

    return (
        <div className="space-y-6 pb-10">
            <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                    Vendor Referral Program
                </h1>
                <p className="text-slate-500 dark:text-slate-400 mt-1">
                    Earn £50 for every vendor you refer who makes their first sale
                </p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <PremiumStatCard
                    title="Total Referrals"
                    value={stats?.total_referrals || 0}
                    icon={Users}
                    iconColor="text-blue-600"
                    variant="gradient"
                />
                <PremiumStatCard
                    title="Successful"
                    value={stats?.successful_referrals || 0}
                    icon={TrendingUp}
                    iconColor="text-emerald-600"
                />
                <PremiumStatCard
                    title="Pending"
                    value={stats?.pending_referrals || 0}
                    icon={Users}
                    iconColor="text-amber-600"
                />
                <PremiumStatCard
                    title="Total Earned"
                    value={stats?.total_earned || 0}
                    prefix="£"
                    icon={DollarSign}
                    iconColor="text-purple-600"
                />
            </div>

            {/* Referral Link */}
            <PremiumDataCard title="Your Referral Link" icon={Link2}>
                <div className="space-y-4">
                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={referralLink}
                            readOnly
                            className="flex-1 px-4 py-3 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 font-mono text-sm text-slate-900 dark:text-white"
                        />
                        <Button onClick={handleCopy} disabled={!stats?.referral_code}>
                            {copied ? <Check className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
                            {copied ? "Copied!" : "Copy"}
                        </Button>
                    </div>

                    <div className="p-4 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-xl">
                        <h4 className="font-semibold text-blue-900 dark:text-blue-100 mb-2">How it works:</h4>
                        <ol className="text-sm text-blue-800 dark:text-blue-200 space-y-1">
                            <li>1. Share your unique referral link with other vendors</li>
                            <li>2. They sign up and get approved on the platform</li>
                            <li>3. They make their first sale</li>
                            <li>4. You both earn £50 commission</li>
                        </ol>
                    </div>
                </div>
            </PremiumDataCard>

            {/* Referrals Table */}
            <PremiumDataCard
                title="Your Referrals"
                subtitle={`${referrals.length} total referrals`}
                icon={Users}
                padding="none"
            >
                <div className="p-6 pt-0">
                    {referrals.length > 0 ? (
                        <PremiumTable columns={columns} data={referrals} rowKey="id" />
                    ) : (
                        <div className="text-center py-12">
                            <Users className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                            <p className="text-slate-500">No referrals yet</p>
                            <p className="text-sm text-slate-400 mt-1">Share your link to start earning!</p>
                        </div>
                    )}
                </div>
            </PremiumDataCard>
        </div>
    );
}
