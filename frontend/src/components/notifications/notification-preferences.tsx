"use client";

import { useState, useEffect } from "react";
import { Bell, BellOff, Smartphone, Mail, Package, Zap, TrendingDown, Truck, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePushNotifications } from "@/hooks/use-push-notifications";
import { toast } from "sonner";

interface NotificationPreference {
    id: string;
    label: string;
    description: string;
    icon: React.ReactNode;
    enabled: boolean;
}

interface NotificationPreferencesProps {
    onClose?: () => void;
}

export function NotificationPreferences({ onClose }: NotificationPreferencesProps) {
    const { isSupported, isSubscribed, permission, loading: pushLoading, subscribe, unsubscribe } = usePushNotifications();

    const [preferences, setPreferences] = useState<NotificationPreference[]>([
        { id: "deals", label: "Deal Alerts", description: "When deals unlock or are about to end", icon: <Zap className="h-5 w-5" />, enabled: true },
        { id: "orders", label: "Order Updates", description: "Order status changes, shipping, delivery", icon: <Truck className="h-5 w-5" />, enabled: true },
        { id: "price_drops", label: "Price Drops", description: "When products in your wishlist drop in price", icon: <TrendingDown className="h-5 w-5" />, enabled: true },
        { id: "stock", label: "Stock Alerts", description: "When low-stock items are restocked", icon: <Package className="h-5 w-5" />, enabled: false },
    ]);
    const [saving, setSaving] = useState(false);

    const handleToggle = (id: string) => {
        setPreferences(prev => prev.map(p =>
            p.id === id ? { ...p, enabled: !p.enabled } : p
        ));
    };

    const handlePushToggle = async () => {
        if (isSubscribed) {
            const success = await unsubscribe();
            if (success) {
                toast.success("Push notifications disabled");
            }
        } else {
            const success = await subscribe();
            if (success) {
                toast.success("Push notifications enabled!");
            }
        }
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            // In production, save to backend
            await new Promise(resolve => setTimeout(resolve, 500));
            toast.success("Preferences saved");
            onClose?.();
        } catch (err) {
            toast.error("Failed to save preferences");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden w-full max-w-md">
            {/* Header */}
            <div className="px-6 py-4 bg-gradient-to-r from-primary-600 to-primary-700 text-white flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Bell className="h-5 w-5" />
                    <h2 className="font-bold">Notification Settings</h2>
                </div>
                {onClose && (
                    <button onClick={onClose} className="p-1 hover:bg-white/10 rounded-lg transition-colors">
                        <X className="h-5 w-5" />
                    </button>
                )}
            </div>

            <div className="p-6 space-y-6">
                {/* Push Notifications Toggle */}
                <div className="p-4 rounded-xl border-2 border-slate-200 bg-slate-50">
                    <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3">
                            <div className={`p-2 rounded-lg ${isSubscribed ? "bg-primary-100 text-primary-600" : "bg-slate-200 text-slate-500"}`}>
                                {isSubscribed ? <Bell className="h-5 w-5" /> : <BellOff className="h-5 w-5" />}
                            </div>
                            <div>
                                <h3 className="font-semibold text-slate-900">Push Notifications</h3>
                                <p className="text-sm text-slate-500 mt-0.5">
                                    {!isSupported
                                        ? "Not supported in this browser"
                                        : permission === "denied"
                                            ? "Blocked by browser settings"
                                            : isSubscribed
                                                ? "You'll receive notifications even when the app is closed"
                                                : "Enable to get notifications on this device"
                                    }
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={handlePushToggle}
                            disabled={pushLoading || !isSupported || permission === "denied"}
                            className={`relative w-12 h-7 rounded-full transition-colors ${isSubscribed ? "bg-primary-500" : "bg-slate-300"
                                } ${pushLoading || !isSupported || permission === "denied" ? "opacity-50 cursor-not-allowed" : ""}`}
                        >
                            <div className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${isSubscribed ? "translate-x-6" : "translate-x-1"
                                }`}>
                                {pushLoading && <Loader2 className="h-5 w-5 animate-spin text-slate-400" />}
                            </div>
                        </button>
                    </div>
                </div>

                {/* Notification Categories */}
                <div>
                    <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-3">
                        Notification Types
                    </h3>
                    <div className="space-y-3">
                        {preferences.map((pref) => (
                            <div
                                key={pref.id}
                                className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 transition-colors"
                            >
                                <div className="flex items-center gap-3">
                                    <div className={`p-2 rounded-lg ${pref.enabled ? "bg-primary-100 text-primary-600" : "bg-slate-100 text-slate-400"}`}>
                                        {pref.icon}
                                    </div>
                                    <div>
                                        <h4 className="font-medium text-slate-900">{pref.label}</h4>
                                        <p className="text-xs text-slate-500">{pref.description}</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => handleToggle(pref.id)}
                                    className={`relative w-11 h-6 rounded-full transition-colors ${pref.enabled ? "bg-primary-500" : "bg-slate-300"
                                        }`}
                                >
                                    <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${pref.enabled ? "translate-x-5" : "translate-x-0.5"
                                        }`} />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Email Preferences */}
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-3">
                    <Mail className="h-5 w-5 text-slate-400" />
                    <div className="flex-1">
                        <p className="text-sm font-medium text-slate-700">Email notifications</p>
                        <p className="text-xs text-slate-500">Daily digest at 9am</p>
                    </div>
                    <Button variant="secondary" size="sm">Configure</Button>
                </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex justify-end gap-3">
                {onClose && (
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                )}
                <Button onClick={handleSave} disabled={saving}>
                    {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                    Save Preferences
                </Button>
            </div>
        </div>
    );
}
