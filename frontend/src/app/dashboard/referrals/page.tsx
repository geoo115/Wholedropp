"use client";

import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Users, Gift, TrendingUp, Copy, CheckCircle2 } from "lucide-react";
import { formatGBP } from "@/lib/utils";

export default function RefferalPage() {
    const { user } = useAuth();
    const [stats, setStats] = useState({ total_referrals: 0, completed: 0, total_earned: 0 });
    const [referrals, setReferrals] = useState<any[]>([]);
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [inviteStatus, setInviteStatus] = useState<"idle" | "success" | "error">("idle");
    const [copied, setCopied] = useState(false);

    // Generate referral link using actual domain and user-specific code
    const getReferralCode = () => {
        if (!user) return "SIGNUP";
        // Generate a simple referral code from user ID
        // In production, this should come from the backend
        const userId = user.id || 0;
        return `REF${userId.toString().padStart(6, '0')}`;
    };

    const getReferralLink = () => {
        if (typeof window === 'undefined') return "";
        const baseUrl = window.location.origin;
        const code = getReferralCode();
        return `${baseUrl}/auth/register?ref=${code}`;
    };

    const referralLink = getReferralLink();

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const statsRes = await api.referrals.getStats();
            if (statsRes.success && statsRes.data) setStats(statsRes.data.data);

            const listRes = await api.referrals.list();
            if (listRes.success && listRes.data) setReferrals(listRes.data.data);
        } catch (err) {
            console.error("Failed to load referral data", err);
        }
    };

    const handleInvite = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await api.referrals.create(email);
            if (res.success) {
                setInviteStatus("success");
                setEmail("");
                loadData(); // Reload list
                setTimeout(() => setInviteStatus("idle"), 3000);
            } else {
                setInviteStatus("error");
            }
        } catch (err) {
            setInviteStatus("error");
        } finally {
            setLoading(false);
        }
    };

    const copyLink = () => {
        navigator.clipboard.writeText(referralLink);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Referrals & Rewards</h1>
                    <p className="text-slate-600 mt-1">Invite friends and earn rewards for your business</p>
                </div>
            </div>

            {/* Stats */}
            <div className="grid md:grid-cols-3 gap-6">
                <Card className="p-6 bg-gradient-to-br from-primary-600 to-primary-700 text-white border-none">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
                            <Gift className="h-6 w-6 text-white" />
                        </div>
                        <div>
                            <p className="text-primary-100 text-sm">Total Earned</p>
                            <p className="text-3xl font-bold">{formatGBP(stats.total_earned)}</p>
                        </div>
                    </div>
                </Card>
                <Card className="p-6">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
                            <Users className="h-6 w-6 text-blue-600" />
                        </div>
                        <div>
                            <p className="text-slate-500 text-sm">Friends Invited</p>
                            <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats.total_referrals}</p>
                        </div>
                    </div>
                </Card>
                <Card className="p-6">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center">
                            <CheckCircle2 className="h-6 w-6 text-green-600" />
                        </div>
                        <div>
                            <p className="text-slate-500 text-sm">Successful Referrals</p>
                            <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats.completed}</p>
                        </div>
                    </div>
                </Card>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
                {/* Invite Form */}
                <Card className="p-6">
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Invite by Email</h2>
                    <form onSubmit={handleInvite} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Email Address</label>
                            <div className="flex gap-2">
                                <Input
                                    type="email"
                                    placeholder="friend@company.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                                <Button type="submit" loading={loading} disabled={inviteStatus === 'success'}>
                                    {inviteStatus === 'success' ? 'Sent!' : 'Send Invite'}
                                </Button>
                            </div>
                        </div>
                        {inviteStatus === 'success' && (
                            <p className="text-green-600 text-sm flex items-center gap-1">
                                <CheckCircle2 className="h-4 w-4" /> Invitation sent successfully
                            </p>
                        )}
                        {inviteStatus === 'error' && (
                            <p className="text-red-600 text-sm">Failed to send invitation. They might already be invited.</p>
                        )}
                    </form>

                    <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800 dark:border-slate-800">
                        <h3 className="text-sm font-medium text-slate-700 mb-2">Share your link</h3>
                        <div className="flex gap-2">
                            <div className="flex-1 bg-slate-50 dark:bg-slate-800 p-2 rounded border border-slate-200 dark:border-slate-800 text-slate-600 text-sm truncate">
                                {referralLink}
                            </div>
                            <Button variant="outline" size="sm" className="px-3" onClick={copyLink}>
                                {copied ? <CheckCircle2 className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
                            </Button>
                        </div>
                    </div>
                </Card>

                {/* Referral List */}
                <Card className="p-6">
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Your Referrals</h2>
                    <div className="space-y-4">
                        {referrals.length === 0 ? (
                            <p className="text-slate-500 text-center py-8">No referrals yet. Invite someone to get started!</p>
                        ) : (
                            referrals.map((ref) => (
                                <div key={ref.id} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                                    <div>
                                        <p className="font-medium text-slate-900 dark:text-white">{ref.referred_email}</p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">Invited {new Date(ref.created_at).toLocaleDateString()}</p>
                                    </div>
                                    <div>
                                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${ref.status === 'completed' ? 'bg-green-100 text-green-700' :
                                            ref.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                                                'bg-slate-100 dark:bg-slate-800 text-slate-700'
                                            }`}>
                                            {ref.status.charAt(0).toUpperCase() + ref.status.slice(1)}
                                        </span>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </Card>
            </div>
        </div>
    );
}
