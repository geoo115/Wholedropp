"use client";

import { Settings as SettingsIcon, Bell, Shield, Wallet, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function SellerSettingsPage() {
    return (
        <div className="max-w-4xl mx-auto space-y-8 animate-fade-in-up">
            <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Store Settings</h1>
                <p className="text-slate-500 dark:text-slate-400">Manage your store profile, payouts and preferences.</p>
            </div>

            <div className="card divide-y divide-slate-100 dark:divide-slate-800">
                <Link href="/seller/settings/profile" className="block">
                    <div className="p-6 flex items-start gap-4 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer group">
                        <div className="w-10 h-10 rounded-lg bg-primary-100 dark:bg-primary-900/20 flex items-center justify-center text-primary-600 dark:text-primary-400 group-hover:scale-110 transition-transform">
                            <Store className="h-5 w-5" />
                        </div>
                        <div className="flex-1">
                            <h3 className="font-semibold text-slate-900 dark:text-white mb-1">Store Profile</h3>
                            <p className="text-sm text-slate-500 dark:text-slate-400">Update logo, description and contact info.</p>
                        </div>
                        <Button variant="secondary" size="sm">Manage</Button>
                    </div>
                </Link>

                <Link href="/seller/payouts" className="block">
                    <div className="p-6 flex items-start gap-4 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer group">
                        <div className="w-10 h-10 rounded-lg bg-accent-100 dark:bg-accent-900/20 flex items-center justify-center text-accent-600 dark:text-accent-400 group-hover:scale-110 transition-transform">
                            <Wallet className="h-5 w-5" />
                        </div>
                        <div className="flex-1">
                            <h3 className="font-semibold text-slate-900 dark:text-white mb-1">Payout Settings</h3>
                            <p className="text-sm text-slate-500 dark:text-slate-400">Connect bank account and view schedules.</p>
                        </div>
                        <Button variant="secondary" size="sm">Manage</Button>
                    </div>
                </Link>

                <Link href="/seller/settings/notifications" className="block">
                    <div className="p-6 flex items-start gap-4 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer group">
                        <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400 group-hover:scale-110 transition-transform">
                            <Bell className="h-5 w-5" />
                        </div>
                        <div className="flex-1">
                            <h3 className="font-semibold text-slate-900 dark:text-white mb-1">Notifications</h3>
                            <p className="text-sm text-slate-500 dark:text-slate-400">Order alerts and email preferences.</p>
                        </div>
                        <Button variant="secondary" size="sm">Manage</Button>
                    </div>
                </Link>
            </div>
        </div>
    );
}
