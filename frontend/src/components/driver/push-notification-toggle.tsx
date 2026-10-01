"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";

export default function PushNotificationToggle() {
    const [permission, setPermission] = useState<NotificationPermission>("default");
    const [isSubscribed, setIsSubscribed] = useState(false);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if ("Notification" in window) {
            setPermission(Notification.permission);
            checkSubscription();
        }
    }, []);

    const checkSubscription = async () => {
        if ("serviceWorker" in navigator && "PushManager" in window) {
            try {
                const registration = await navigator.serviceWorker.ready;
                const subscription = await registration.pushManager.getSubscription();
                setIsSubscribed(!!subscription);
            } catch (error) {
                console.error("Failed to check push subscription:", error);
            }
        }
    };

    const requestPermission = async () => {
        if (!("Notification" in window)) {
            alert("This browser doesn't support notifications");
            return;
        }

        setLoading(true);
        try {
            const perm = await Notification.requestPermission();
            setPermission(perm);

            if (perm === "granted") {
                await subscribeToPush();
            }
        } catch (error) {
            console.error("Failed to request notification permission:", error);
        } finally {
            setLoading(false);
        }
    };

    const subscribeToPush = async () => {
        if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
            return;
        }

        try {
            const registration = await navigator.serviceWorker.ready;

            // Get VAPID public key from server (you'll need to generate this)
            const vapidRes = await api.driver.push.getVapidKey();
            if (!vapidRes.success || !vapidRes.data) {
                throw new Error("Failed to get VAPID key: " + vapidRes.error);
            }
            const { publicKey } = vapidRes.data;

            const subscription = await registration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlBase64ToUint8Array(publicKey)
            });

            // Send subscription to backend
            await api.driver.push.subscribe(subscription);

            setIsSubscribed(true);
        } catch (error) {
            console.error("Failed to subscribe to push:", error);
        }
    };

    const unsubscribe = async () => {
        setLoading(true);
        try {
            const registration = await navigator.serviceWorker.ready;
            const subscription = await registration.pushManager.getSubscription();

            if (subscription) {
                await subscription.unsubscribe();

                // Notify backend
                await api.driver.push.unsubscribe(subscription.endpoint);
            }

            setIsSubscribed(false);
        } catch (error) {
            console.error("Failed to unsubscribe:", error);
        } finally {
            setLoading(false);
        }
    };

    // Helper function to convert VAPID key
    function urlBase64ToUint8Array(base64String: string) {
        const padding = '='.repeat((4 - base64String.length % 4) % 4);
        const base64 = (base64String + padding)
            .replace(/\-/g, '+')
            .replace(/_/g, '/');

        const rawData = window.atob(base64);
        const outputArray = new Uint8Array(rawData.length);

        for (let i = 0; i < rawData.length; ++i) {
            outputArray[i] = rawData.charCodeAt(i);
        }
        return outputArray;
    }

    if (permission === "denied") {
        return (
            <div className="bg-rose-50 border border-rose-200 rounded-lg p-4">
                <div className="flex items-center gap-2 text-rose-700">
                    <BellOff className="h-5 w-5" />
                    <p className="text-sm font-medium">
                        Notifications are blocked. Please enable them in your browser settings.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-lg border p-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-full ${isSubscribed ? 'bg-emerald-100' : 'bg-slate-100'}`}>
                        <Bell className={`h-5 w-5 ${isSubscribed ? 'text-emerald-600' : 'text-slate-600'}`} />
                    </div>
                    <div>
                        <h3 className="font-semibold text-sm">Push Notifications</h3>
                        <p className="text-xs text-slate-500">
                            {isSubscribed ? "Enabled - You'll receive job alerts" : "Get notified about new delivery jobs"}
                        </p>
                    </div>
                </div>
                <Button
                    variant={isSubscribed ? "outline" : "primary"}
                    size="sm"
                    onClick={isSubscribed ? unsubscribe : requestPermission}
                    loading={loading}
                >
                    {isSubscribed ? "Disable" : "Enable"}
                </Button>
            </div>
        </div>
    );
}
