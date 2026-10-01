"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Bell, BellOff } from "lucide-react";
import { toast } from "sonner";

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY as string;

export function PushPermission() {
    const [permission, setPermission] = useState<NotificationPermission>("default");
    const [isSubscribed, setIsSubscribed] = useState(false);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (typeof window !== "undefined" && "Notification" in window) {
            setPermission(Notification.permission);
            checkSubscription();
        }
    }, []);

    const checkSubscription = async () => {
        if ("serviceWorker" in navigator) {
            const registration = await navigator.serviceWorker.ready;
            const subscription = await registration.pushManager.getSubscription();
            setIsSubscribed(!!subscription);
        }
    };

    const urlBase64ToUint8Array = (base64String: string) => {
        const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
        const base64 = (base64String + padding)
            .replace(/\-/g, "+")
            .replace(/_/g, "/");

        const rawData = window.atob(base64);
        const outputArray = new Uint8Array(rawData.length);

        for (let i = 0; i < rawData.length; ++i) {
            outputArray[i] = rawData.charCodeAt(i);
        }
        return outputArray;
    };

    const handleSubscribe = async () => {
        if (!VAPID_PUBLIC_KEY) {
            toast.error("Push notifications are not configured (Missing VAPID Key)");
            return;
        }

        setLoading(true);
        try {
            const result = await Notification.requestPermission();
            setPermission(result);

            if (result === "granted") {
                const registration = await navigator.serviceWorker.ready;

                // Subscribe to push manager
                const subscription = await registration.pushManager.subscribe({
                    userVisibleOnly: true,
                    applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
                });

                // Send to backend
                const response = await fetch("/api/v1/notifications/push/subscribe", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(subscription),
                });

                if (!response.ok) {
                    throw new Error("Failed to save subscription on server");
                }

                setIsSubscribed(true);
                toast.success("Notifications enabled!");
            }
        } catch (error) {
            console.error("Push subscription failed:", error);
            toast.error("Failed to enable notifications");
        } finally {
            setLoading(false);
        }
    };

    const handleUnsubscribe = async () => {
        setLoading(true);
        try {
            const registration = await navigator.serviceWorker.ready;
            const subscription = await registration.pushManager.getSubscription();

            if (subscription) {
                // Unsubscribe from backend
                await fetch("/api/v1/notifications/push/unsubscribe", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ endpoint: subscription.endpoint }),
                });

                // Unsubscribe from browser
                await subscription.unsubscribe();
                setIsSubscribed(false);
                toast.success("Notifications disabled");
            }
        } catch (error) {
            console.error("Unsubscribe failed:", error);
            toast.error("Failed to disable notifications");
        } finally {
            setLoading(false);
        }
    };

    if (permission === "denied") {
        return (
            <div className="text-sm text-muted-foreground flex items-center gap-2">
                <BellOff className="h-4 w-4" />
                <span>Notifications blocked in browser settings</span>
            </div>
        );
    }

    if (isSubscribed) {
        return (
            <Button
                variant="outline"
                size="sm"
                onClick={handleUnsubscribe}
                disabled={loading}
                className="gap-2"
            >
                <BellOff className="h-4 w-4" />
                {loading ? "Disabling..." : "Disable Notifications"}
            </Button>
        );
    }

    return (
        <Button
            size="sm"
            onClick={handleSubscribe}
            disabled={loading}
            className="gap-2"
        >
            <Bell className="h-4 w-4" />
            {loading ? "Enabling..." : "Enable Notifications"}
        </Button>
    );
}
