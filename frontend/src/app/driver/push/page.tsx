/**
 * Push Notifications Settings Page
 * 
 * Manage notification preferences and view notification history
 * Ready for backend FCM/WebSocket integration
 */

"use client";

import { useState } from "react";
import { Bell, BellOff, Smartphone, Check, AlertCircle, Clock } from "lucide-react";
import { PremiumDataCard, PremiumTable, TableColumn } from "@/components/dashboard/premium";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface NotificationPreference {
    id: string;
    label: string;
    description: string;
    enabled: boolean;
}

interface NotificationHistoryItem {
    id: number;
    title: string;
    message: string;
    timestamp: string;
    type: "new_delivery" | "delivery_update" | "system" | "earnings";
    read: boolean;
}

export default function PushNotificationsPage() {
    const [notificationsEnabled, setNotificationsEnabled] = useState(true);
    const [permission, setPermission] = useState<NotificationPermission>("default");
    const [testing, setTesting] = useState(false);

    const [preferences, setPreferences] = useState<NotificationPreference[]>([
        {
            id: "new_deliveries",
            label: "New Delivery Assignments",
            description: "Get notified when new deliveries are available",
            enabled: true,
        },
        {
            id: "delivery_updates",
            label: "Delivery Updates",
            description: "Updates about your active deliveries",
            enabled: true,
        },
        {
            id: "earnings",
            label: "Earnings Alerts",
            description: "Daily earnings summaries and milestones",
            enabled: true,
        },
        {
            id: "system",
            label: "System Notifications",
            description: "Important system updates and announcements",
            enabled: true,
        },
        {
            id: "promotions",
            label: "Promotions & Bonuses",
            description: "Special offers and bonus opportunities",
            enabled: false,
        },
    ]);

    const [history] = useState<NotificationHistoryItem[]>([
        {
            id: 1,
            title: "New Delivery Available",
            message: "Order #12345 ready for pickup at Acme Wholesale",
            timestamp: new Date(Date.now() - 10 * 60000).toISOString(),
            type: "new_delivery",
            read: true,
        },
        {
            id: 2,
            title: "Daily Earnings Update",
            message: "You've earned £145.50 today!",
            timestamp: new Date(Date.now() - 2 * 3600000).toISOString(),
            type: "earnings",
            read: true,
        },
        {
            id: 3,
            title: "System Maintenance",
            message: "Scheduled maintenance tonight at 2AM",
            timestamp: new Date(Date.now() - 24 * 3600000).toISOString(),
            type: "system",
            read: false,
        },
    ]);

    const requestPermission = async () => {
        if ("Notification" in window) {
            const result = await Notification.requestPermission();
            setPermission(result);
            if (result === "granted") {
                toast.success("Push notifications enabled!");
            } else if (result === "denied") {
                toast.error("Notification permission denied");
            }
        } else {
            toast.error("Notifications not supported in this browser");
        }
    };

    const togglePreference = (id: string) => {
        setPreferences(
            preferences.map((pref) =>
                pref.id === id ? { ...pref, enabled: !pref.enabled } : pref
            )
        );
        toast.success("Preference updated");
    };

    const sendTestNotification = async () => {
        setTesting(true);
        await new Promise((resolve) => setTimeout(resolve, 1000));

        if (permission === "granted" && "Notification" in window) {
            new Notification("Test Notification", {
                body: "This is a test push notification from Wholedropp",
                icon: "/icon-192.png",
                badge: "/icon-96.png",
            });
            toast.success("Test notification sent!");
        } else {
            toast.error("Please enable notifications first");
        }
        setTesting(false);
    };

    const historyColumns: TableColumn<NotificationHistoryItem>[] = [
        {
            key: "type",
            label: "Type",
            align: "center",
            render: (val: "new_delivery" | "delivery_update" | "system" | "earnings") => {
                const icons: Record<string, React.ReactElement> = {
                    new_delivery: <Bell className="h-4 w-4 text-blue-600" />,
                    delivery_update: <Clock className="h-4 w-4 text-amber-600" />,
                    system: <AlertCircle className="h-4 w-4 text-red-600" />,
                    earnings: <Check className="h-4 w-4 text-emerald-600" />,
                };
                return <div className="flex justify-center">{icons[val]}</div>;
            },
        },
        {
            key: "title",
            label: "Title",
            sortable: true,
        },
        {
            key: "message",
            label: "Message",
        },
        {
            key: "timestamp",
            label: "Time",
            sortable: true,
            render: (val) => new Date(val).toLocaleString("en-GB"),
        },
        {
            key: "read",
            label: "Status",
            align: "center",
            render: (val) => (
                <span
                    className={`px-2 py-1 text-xs rounded-full ${val
                        ? "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                        : "bg-primary-100 text-primary-700 font-semibold"
                        }`}
                >
                    {val ? "Read" : "Unread"}
                </span>
            ),
        },
    ];

    return (
        <div className="space-y-6 pb-10">
            <div>
                <h1 className="text-4xl font-black text-slate-900 tracking-tight">
                    Push Notifications
                </h1>
                <p className="text-slate-500 mt-2 text-lg">Manage your notification preferences</p>
            </div>

            {/* Permission Status */}
            <div
                className={`p-6 rounded-2xl border-2 ${permission === "granted"
                    ? "bg-emerald-50 border-emerald-200"
                    : permission === "denied"
                        ? "bg-red-50 border-red-200"
                        : "bg-amber-50 border-amber-200"
                    }`}
            >
                <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4">
                        <div
                            className={`w-12 h-12 rounded-xl flex items-center justify-center ${permission === "granted"
                                ? "bg-emerald-600"
                                : permission === "denied"
                                    ? "bg-red-600"
                                    : "bg-amber-600"
                                }`}
                        >
                            {permission === "granted" ? (
                                <Bell className="h-6 w-6 text-white" />
                            ) : (
                                <BellOff className="h-6 w-6 text-white" />
                            )}
                        </div>
                        <div>
                            <h3 className="font-bold text-slate-900 text-lg mb-1">
                                {permission === "granted"
                                    ? "Notifications Enabled"
                                    : permission === "denied"
                                        ? "Notifications Blocked"
                                        : "Notifications Not Enabled"}
                            </h3>
                            <p className="text-sm text-slate-700 dark:text-slate-300">
                                {permission === "granted"
                                    ? "You'll receive push notifications for important updates"
                                    : permission === "denied"
                                        ? "Please enable notifications in your browser settings"
                                        : "Enable notifications to stay updated on delivery assignments"}
                            </p>
                        </div>
                    </div>
                    {permission !== "granted" && (
                        <Button onClick={requestPermission}>Enable Notifications</Button>
                    )}
                </div>
            </div>

            {/* Notification Preferences */}
            <PremiumDataCard
                title="Notification Preferences"
                subtitle="Choose what you want to be notified about"
                icon={Bell}
            >
                <div className="space-y-3">
                    {preferences.map((pref) => (
                        <div
                            key={pref.id}
                            className="flex items-start justify-between p-4 hover:bg-slate-50 dark:hover:bg-slate-800 dark:bg-slate-800 rounded-xl transition-colors"
                        >
                            <div className="flex-1">
                                <h4 className="font-semibold text-slate-900 mb-1">{pref.label}</h4>
                                <p className="text-sm text-slate-600 dark:text-slate-400">{pref.description}</p>
                            </div>
                            <button
                                onClick={() => togglePreference(pref.id)}
                                className={`relative w-12 h-6 rounded-full transition-colors ${pref.enabled ? "bg-emerald-600" : "bg-slate-200"
                                    }`}
                            >
                                <div
                                    className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white dark:bg-slate-900 rounded-full transition-transform ${pref.enabled ? "translate-x-6" : "translate-x-0"
                                        }`}
                                />
                            </button>
                        </div>
                    ))}
                </div>
            </PremiumDataCard>

            {/* Test Notifications */}
            <PremiumDataCard title="Testing" icon={Smartphone}>
                <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800 rounded-xl">
                    <div>
                        <p className="font-semibold text-slate-900 mb-1">Send Test Notification</p>
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                            Verify that notifications are working correctly
                        </p>
                    </div>
                    <Button
                        onClick={sendTestNotification}
                        loading={testing}
                        disabled={permission !== "granted"}
                        variant="outline"
                    >
                        {testing ? "Sending..." : "Send Test"}
                    </Button>
                </div>
            </PremiumDataCard>

            {/* Notification History */}
            <PremiumDataCard
                title="Notification History"
                subtitle="Recent notifications"
                icon={Clock}
                padding="none"
            >
                <div className="p-6 pt-0">
                    <PremiumTable columns={historyColumns} data={history} rowKey="id" />
                </div>
            </PremiumDataCard>

            {/* Info */}
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl">
                <p className="text-sm font-semibold text-blue-900 mb-2">📱 About Push Notifications</p>
                <ul className="text-xs text-blue-800 space-y-1">
                    <li>• Notifications work even when the app is closed</li>
                    <li>• You can customize which notifications you receive</li>
                    <li>• Notification settings can be changed at any time</li>
                    <li>• Battery-friendly technology ensures minimal power usage</li>
                </ul>
            </div>
        </div>
    );
}
