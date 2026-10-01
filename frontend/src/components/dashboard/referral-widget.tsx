/**
 * Referral Widget Component
 * 
 * Displays referral program with shareable link and rewards tracking
 */

"use client";

import { useState } from "react";
import { Link2, Copy, Check, Gift, Users, DollarSign } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface ReferralWidgetProps {
    className?: string;
}

export function ReferralWidget({ className = "" }: ReferralWidgetProps) {
    const [copied, setCopied] = useState(false);

    const referralData = {
        code: "WHOLEDROPP-JOHN-2024",
        link: `https://wholedropp.com/register?ref=WHOLEDROPP-JOHN-2024`,
        totalReferrals: 12,
        pendingRewards: 250,
        earnedRewards: 750,
        rewardPerReferral: 50,
    };

    const handleCopy = () => {
        navigator.clipboard.writeText(referralData.link);
        setCopied(true);
        toast.success("Referral link copied to clipboard!");
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className={`bg-gradient-to-br from-emerald-50 via-cyan-50 to-blue-50 rounded-2xl border border-emerald-200 shadow-lg overflow-hidden ${className}`}>
            {/* Header */}
            <div className="p-6 border-b border-emerald-200/50">
                <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 bg-emerald-600 rounded-xl flex items-center justify-center">
                        <Gift className="h-6 w-6 text-white" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-slate-900">Referral Program</h3>
                        <p className="text-sm text-slate-600">Earn £{referralData.rewardPerReferral} per referral</p>
                    </div>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-3 gap-4">
                    <div className="text-center p-3 bg-white rounded-xl border border-slate-200">
                        <Users className="h-5 w-5 text-emerald-600 mx-auto mb-1" />
                        <p className="text-2xl font-bold text-slate-900">{referralData.totalReferrals}</p>
                        <p className="text-xs text-slate-600">Referrals</p>
                    </div>
                    <div className="text-center p-3 bg-white rounded-xl border border-slate-200">
                        <DollarSign className="h-5 w-5 text-amber-600 mx-auto mb-1" />
                        <p className="text-2xl font-bold text-slate-900">£{referralData.pendingRewards}</p>
                        <p className="text-xs text-slate-600">Pending</p>
                    </div>
                    <div className="text-center p-3 bg-white rounded-xl border border-slate-200">
                        <Check className="h-5 w-5 text-blue-600 mx-auto mb-1" />
                        <p className="text-2xl font-bold text-slate-900">£{referralData.earnedRewards}</p>
                        <p className="text-xs text-slate-600">Earned</p>
                    </div>
                </div>
            </div>

            {/* Referral Link */}
            <div className="p-6">
                <label className="text-sm font-semibold text-slate-900 mb-2 block">Your Referral Link</label>
                <div className="flex gap-2">
                    <div className="flex-1 px-4 py-3 bg-white border border-slate-200 rounded-lg text-sm text-slate-600 font-mono truncate">
                        {referralData.link}
                    </div>
                    <Button onClick={handleCopy} variant="outline" size="sm" className="flex-shrink-0">
                        {copied ? (
                            <Check className="h-4 w-4 text-emerald-600" />
                        ) : (
                            <Copy className="h-4 w-4" />
                        )}
                    </Button>
                </div>

                {/* How it Works */}
                <div className="mt-6 p-4 bg-white rounded-xl border border-slate-200">
                    <p className="text-sm font-semibold text-slate-900 mb-3">How it works:</p>
                    <ol className="space-y-2 text-sm text-slate-600">
                        <li className="flex items-start gap-2">
                            <span className="w-5 h-5 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">
                                1
                            </span>
                            Share your unique referral link
                        </li>
                        <li className="flex items-start gap-2">
                            <span className="w-5 h-5 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">
                                2
                            </span>
                            They sign up and make their first order
                        </li>
                        <li className="flex items-start gap-2">
                            <span className="w-5 h-5 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">
                                3
                            </span>
                            You both get £{referralData.rewardPerReferral} credit
                        </li>
                    </ol>
                </div>

                {/* CTA */}
                <div className="mt-4 p-4 bg-gradient-to-r from-emerald-600 to-cyan-600 rounded-xl text-white text-center">
                    <p className="font-bold mb-1">Unlimited Rewards!</p>
                    <p className="text-sm text-emerald-50">No cap on how much you can earn</p>
                </div>
            </div>
        </div>
    );
}
