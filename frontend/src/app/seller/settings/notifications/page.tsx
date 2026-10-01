"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Save, Bell, Mail, Loader2, MessageSquare } from "lucide-react";
import { useRouter } from "next/navigation";

export default function NotificationsPage() {
    const router = useRouter();
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

    const [settings, setSettings] = useState({
        email_new_order: true,
        email_weekly_summary: false,
        email_low_stock: true,
        push_new_order: true,
        push_delivery_updates: true
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, checked } = e.target;
        setSettings(prev => ({ ...prev, [name]: checked }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);

        // Simulate API call
        setTimeout(() => {
            setSaving(false);
            setMessage({ type: 'success', text: "Preferences saved successfully!" });
            setTimeout(() => setMessage(null), 3000);
        }, 800);
    };

    return (
        <div className="max-w-3xl mx-auto space-y-6 animate-fade-in-up">
            <div>
                <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
                <p className="text-slate-500">Manage how you receive alerts and updates.</p>
            </div>

            {message && (
                <div className={`p-4 rounded-lg text-sm font-medium ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
                    }`}>
                    {message.text}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">

                {/* Email Notifications */}
                <div className="card p-6 space-y-4">
                    <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                        <Mail className="h-4 w-4" />
                        Email Alerts
                    </h3>

                    <div className="space-y-3">
                        <label className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer">
                            <div>
                                <span className="block font-medium text-slate-700">New Orders</span>
                                <span className="text-xs text-slate-500">Get notified when a new order is placed</span>
                            </div>
                            <input
                                type="checkbox"
                                name="email_new_order"
                                checked={settings.email_new_order}
                                onChange={handleChange}
                                className="w-5 h-5 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                            />
                        </label>

                        <label className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer">
                            <div>
                                <span className="block font-medium text-slate-700">Low Stock Alerts</span>
                                <span className="text-xs text-slate-500">When product stock falls below threshold</span>
                            </div>
                            <input
                                type="checkbox"
                                name="email_low_stock"
                                checked={settings.email_low_stock}
                                onChange={handleChange}
                                className="w-5 h-5 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                            />
                        </label>

                        <label className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer">
                            <div>
                                <span className="block font-medium text-slate-700">Weekly Summary</span>
                                <span className="text-xs text-slate-500">Weekly report of your sales and performance</span>
                            </div>
                            <input
                                type="checkbox"
                                name="email_weekly_summary"
                                checked={settings.email_weekly_summary}
                                onChange={handleChange}
                                className="w-5 h-5 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                            />
                        </label>
                    </div>
                </div>

                {/* Push Notifications */}
                <div className="card p-6 space-y-4">
                    <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                        <Bell className="h-4 w-4" />
                        Push Notifications
                    </h3>

                    <div className="space-y-3">
                        <label className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer">
                            <div>
                                <span className="block font-medium text-slate-700">New Orders</span>
                                <span className="text-xs text-slate-500">Instant alert (sound) when order arrives</span>
                            </div>
                            <input
                                type="checkbox"
                                name="push_new_order"
                                checked={settings.push_new_order}
                                onChange={handleChange}
                                className="w-5 h-5 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                            />
                        </label>

                        <label className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer">
                            <div>
                                <span className="block font-medium text-slate-700">Delivery Updates</span>
                                <span className="text-xs text-slate-500">When driver picks up or delivers</span>
                            </div>
                            <input
                                type="checkbox"
                                name="push_delivery_updates"
                                checked={settings.push_delivery_updates}
                                onChange={handleChange}
                                className="w-5 h-5 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                            />
                        </label>
                    </div>
                </div>

                <div className="flex items-center justify-end gap-3">
                    <Button type="button" variant="ghost" onClick={() => router.back()}>Cancel</Button>
                    <Button type="submit" disabled={saving}>
                        {saving ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Saving...
                            </>
                        ) : (
                            <>
                                <Save className="mr-2 h-4 w-4" />
                                Save Preferences
                            </>
                        )}
                    </Button>
                </div>
            </form>
        </div>
    );
}
