"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Bell, Mail, Smartphone, ArrowLeft, Loader2, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/context/auth-context";

export default function NotificationsSettingsPage() {
    const { user } = useAuth();
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);

    // Mock state for now
    const [preferences, setPreferences] = useState({
        marketing_emails: true,
        order_updates: true,
        security_alerts: true,
        push_orders: true,
        push_deals: false,
    });

    const handleSave = async () => {
        setSaving(true);
        // Simulate API call
        await new Promise(resolve => setTimeout(resolve, 800));
        setSaving(false);
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
    };

    const toggle = (key: keyof typeof preferences) => {
        setPreferences(p => ({ ...p, [key]: !p[key] }));
    };

    return (
        <div className="max-w-3xl mx-auto animate-fade-in-up">
            <div className="mb-8">
                <Link href="/dashboard/settings" className="text-sm text-slate-500 hover:text-slate-900 flex items-center gap-1 mb-4">
                    <ArrowLeft className="h-4 w-4" />
                    Back to Settings
                </Link>
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center text-primary-600">
                        <Bell className="h-6 w-6" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Notification Preferences</h1>
                        <p className="text-slate-500 dark:text-slate-400">Choose how you want to be notified.</p>
                    </div>
                </div>
            </div>

            <div className="space-y-6">
                {/* Email Notifications */}
                <div className="card overflow-hidden">
                    <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 flex items-center gap-3">
                        <Mail className="h-5 w-5 text-slate-500 dark:text-slate-400" />
                        <h2 className="font-semibold text-slate-900 dark:text-white">Email Notifications</h2>
                    </div>
                    <div className="divide-y divide-slate-100">
                        <div className="p-4 flex items-center justify-between">
                            <div>
                                <h3 className="font-medium text-slate-900 dark:text-white">Order Updates</h3>
                                <p className="text-sm text-slate-500 dark:text-slate-400">Get emails about your order status, delivery, and refunds.</p>
                            </div>
                            <Toggle checked={preferences.order_updates} onChange={() => toggle('order_updates')} />
                        </div>
                        <div className="p-4 flex items-center justify-between">
                            <div>
                                <h3 className="font-medium text-slate-900 dark:text-white">Security Alerts</h3>
                                <p className="text-sm text-slate-500 dark:text-slate-400">Receive alerts about suspicious activity and password changes.</p>
                            </div>
                            <Toggle checked={preferences.security_alerts} onChange={() => toggle('security_alerts')} />
                        </div>
                        <div className="p-4 flex items-center justify-between">
                            <div>
                                <h3 className="font-medium text-slate-900 dark:text-white">Marketing & Deals</h3>
                                <p className="text-sm text-slate-500 dark:text-slate-400">Receive special offers, newsletters, and promotions.</p>
                            </div>
                            <Toggle checked={preferences.marketing_emails} onChange={() => toggle('marketing_emails')} />
                        </div>
                    </div>
                </div>

                {/* Push Notifications */}
                <div className="card overflow-hidden">
                    <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 flex items-center gap-3">
                        <Smartphone className="h-5 w-5 text-slate-500 dark:text-slate-400" />
                        <h2 className="font-semibold text-slate-900 dark:text-white">Push Notifications</h2>
                    </div>
                    <div className="divide-y divide-slate-100">
                        <div className="p-4 flex items-center justify-between">
                            <div>
                                <h3 className="font-medium text-slate-900 dark:text-white">Order Status</h3>
                                <p className="text-sm text-slate-500 dark:text-slate-400">Get push notifications when your order is out for delivery.</p>
                            </div>
                            <Toggle checked={preferences.push_orders} onChange={() => toggle('push_orders')} />
                        </div>
                        <div className="p-4 flex items-center justify-between">
                            <div>
                                <h3 className="font-medium text-slate-900 dark:text-white">Recommended Deals</h3>
                                <p className="text-sm text-slate-500 dark:text-slate-400">Get notified about flash sales and relevant deals.</p>
                            </div>
                            <Toggle checked={preferences.push_deals} onChange={() => toggle('push_deals')} />
                        </div>
                    </div>
                </div>

                <div className="flex justify-end pt-4">
                    <Button onClick={handleSave} disabled={saving} className="min-w-[120px]">
                        {saving ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Saving...
                            </>
                        ) : saved ? (
                            <>
                                <CheckCircle2 className="mr-2 h-4 w-4" />
                                Saved
                            </>
                        ) : (
                            "Save Changes"
                        )}
                    </Button>
                </div>
            </div>
        </div>
    );
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: () => void }) {
    return (
        <button
            onClick={onChange}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 ${checked ? 'bg-primary-600' : 'bg-slate-200'
                }`}
        >
            <span
                className={`${checked ? 'translate-x-6' : 'translate-x-1'
                    } inline-block h-4 w-4 transform rounded-full bg-white transition-transform`}
            />
        </button>
    );
}
