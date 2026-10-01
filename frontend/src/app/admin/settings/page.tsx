"use client";

import { useEffect, useState } from "react";
import { Save, Settings as SettingsIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { apiUrl } from "@/lib/api-url";

interface PlatformSettings {
    site_name: string;
    site_description: string;
    contact_email: string;
    default_commission_rate: number;
    platform_fee_percent: number;
    stripe_enabled: boolean;
    credit_line_enabled: boolean;
    voice_order_enabled: boolean;
    chat_enabled: boolean;
    referral_enabled: boolean;
    notifications_enabled: boolean;
    email_notifications_enabled: boolean;
}

export default function AdminSettingsPage() {
    const [settings, setSettings] = useState<PlatformSettings | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        loadSettings();
    }, []);

    const loadSettings = async () => {
        try {
            const response = await fetch(apiUrl("/api/v1/admin/settings"), {
                credentials: "include",
            });
            if (response.ok) {
                const data = await response.json();
                setSettings(data.data);
            }
        } catch (error) {
            console.error("Failed to load settings:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            const response = await fetch(apiUrl("/api/v1/admin/settings"), {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify(settings),
            });

            if (response.ok) {
                toast.success("Settings saved successfully");
            } else {
                toast.error("Failed to save settings");
            }
        } catch (error) {
            console.error("Failed to save settings:", error);
            toast.error("Failed to save settings");
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
            </div>
        );
    }

    if (!settings) return null;

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">Platform Settings</h1>
                    <p className="text-slate-500 mt-1">Configure platform-wide settings and preferences</p>
                </div>
                <Button onClick={handleSave} disabled={saving} className="flex items-center gap-2">
                    <Save className="h-4 w-4" />
                    {saving ? "Saving..." : "Save Changes"}
                </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Platform Information */}
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 p-6">
                    <div className="flex items-center gap-3 mb-6">
                        <SettingsIcon className="h-5 w-5 text-emerald-600" />
                        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Platform Information</h2>
                    </div>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Site Name</label>
                            <input
                                type="text"
                                value={settings.site_name || ""}
                                onChange={(e) => setSettings({ ...settings, site_name: e.target.value })}
                                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Site Description</label>
                            <textarea
                                value={settings.site_description || ""}
                                onChange={(e) => setSettings({ ...settings, site_description: e.target.value })}
                                rows={3}
                                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Contact Email</label>
                            <input
                                type="email"
                                value={settings.contact_email || ""}
                                onChange={(e) => setSettings({ ...settings, contact_email: e.target.value })}
                                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                            />
                        </div>
                    </div>
                </div>

                {/* Business Settings */}
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 p-6">
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-6">Business Settings</h2>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Default Commission Rate (%)</label>
                            <input
                                type="number"
                                step="0.1"
                                value={settings.default_commission_rate ?? ""}
                                onChange={(e) => setSettings({ ...settings, default_commission_rate: parseFloat(e.target.value) })}
                                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Platform Fee (%)</label>
                            <input
                                type="number"
                                step="0.1"
                                value={settings.platform_fee_percent ?? ""}
                                onChange={(e) => setSettings({ ...settings, platform_fee_percent: parseFloat(e.target.value) })}
                                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                            />
                        </div>
                    </div>
                </div>

                {/* Payment Methods */}
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 p-6">
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-6">Payment Methods</h2>
                    <div className="space-y-3">
                        <label className="flex items-center gap-3 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={settings.stripe_enabled}
                                onChange={(e) => setSettings({ ...settings, stripe_enabled: e.target.checked })}
                                className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
                            />
                            <span className="text-sm text-slate-700 dark:text-slate-300">Stripe Payments</span>
                        </label>
                        <label className="flex items-center gap-3 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={settings.credit_line_enabled}
                                onChange={(e) => setSettings({ ...settings, credit_line_enabled: e.target.checked })}
                                className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
                            />
                            <span className="text-sm text-slate-700 dark:text-slate-300">Credit Line (BNPL)</span>
                        </label>
                    </div>
                </div>

                {/* Feature Toggles */}
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 p-6">
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-6">Feature Toggles</h2>
                    <div className="space-y-3">
                        <label className="flex items-center gap-3 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={settings.voice_order_enabled}
                                onChange={(e) => setSettings({ ...settings, voice_order_enabled: e.target.checked })}
                                className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
                            />
                            <span className="text-sm text-slate-700 dark:text-slate-300">Voice Orders</span>
                        </label>
                        <label className="flex items-center gap-3 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={settings.chat_enabled}
                                onChange={(e) => setSettings({ ...settings, chat_enabled: e.target.checked })}
                                className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
                            />
                            <span className="text-sm text-slate-700 dark:text-slate-300">Chat System</span>
                        </label>
                        <label className="flex items-center gap-3 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={settings.referral_enabled}
                                onChange={(e) => setSettings({ ...settings, referral_enabled: e.target.checked })}
                                className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
                            />
                            <span className="text-sm text-slate-700 dark:text-slate-300">Referral Program</span>
                        </label>
                        <label className="flex items-center gap-3 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={settings.notifications_enabled}
                                onChange={(e) => setSettings({ ...settings, notifications_enabled: e.target.checked })}
                                className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
                            />
                            <span className="text-sm text-slate-700 dark:text-slate-300">Push Notifications</span>
                        </label>
                        <label className="flex items-center gap-3 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={settings.email_notifications_enabled}
                                onChange={(e) => setSettings({ ...settings, email_notifications_enabled: e.target.checked })}
                                className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
                            />
                            <span className="text-sm text-slate-700 dark:text-slate-300">Email Notifications</span>
                        </label>
                    </div>
                </div>
            </div>
        </div>
    );
}
