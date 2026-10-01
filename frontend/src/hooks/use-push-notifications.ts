"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";

interface PushSubscriptionState {
    isSupported: boolean;
    isSubscribed: boolean;
    subscription: PushSubscription | null;
    permission: NotificationPermission;
    loading: boolean;
    error: string | null;
}

/**
 * Hook for managing push notification subscriptions
 */
export function usePushNotifications() {
    const [state, setState] = useState<PushSubscriptionState>({
        isSupported: false,
        isSubscribed: false,
        subscription: null,
        permission: "default",
        loading: true,
        error: null,
    });

    // Check support and existing subscription on mount
    useEffect(() => {
        checkPushSupport();
    }, []);

    const checkPushSupport = async () => {
        // Check if browser supports push
        const isSupported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

        if (!isSupported) {
            setState(prev => ({ ...prev, isSupported: false, loading: false }));
            return;
        }

        try {
            const permission = Notification.permission;

            // Check for existing subscription
            const registration = await navigator.serviceWorker.ready;
            const subscription = await registration.pushManager.getSubscription();

            setState({
                isSupported: true,
                isSubscribed: !!subscription,
                subscription,
                permission,
                loading: false,
                error: null,
            });
        } catch (err) {
            console.error("Error checking push support:", err);
            setState(prev => ({
                ...prev,
                isSupported,
                loading: false,
                error: "Failed to check notification status",
            }));
        }
    };

    // Request permission and subscribe to push
    const subscribe = useCallback(async () => {
        setState(prev => ({ ...prev, loading: true, error: null }));

        try {
            // Request notification permission
            const permission = await Notification.requestPermission();

            if (permission !== "granted") {
                setState(prev => ({
                    ...prev,
                    permission,
                    loading: false,
                    error: "Notification permission denied",
                }));
                return false;
            }

            // Register service worker if not already
            const registration = await navigator.serviceWorker.ready;

            // Subscribe to push
            // Note: In production, you'd get the VAPID public key from your backend
            const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ||
                "BNbVfS3a9ElYqTWHTq_lSJ2lH-V-RYHAbUQ8KXTN9KzIxyVj7OTLQdLwGJ9HxuTzgpT5hfLxnTHpF-vK1T-kGZk";

            const subscription = await registration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
            });

            // Send subscription to backend
            try {
                await api.notifications.savePushSubscription(subscription);
            } catch (err) {
                console.warn("Failed to save subscription to backend:", err);
                // Continue anyway - subscription is saved locally
            }

            setState({
                isSupported: true,
                isSubscribed: true,
                subscription,
                permission: "granted",
                loading: false,
                error: null,
            });

            return true;
        } catch (err) {
            console.error("Error subscribing to push:", err);
            setState(prev => ({
                ...prev,
                loading: false,
                error: "Failed to subscribe to notifications",
            }));
            return false;
        }
    }, []);

    // Unsubscribe from push
    const unsubscribe = useCallback(async () => {
        setState(prev => ({ ...prev, loading: true, error: null }));

        try {
            if (state.subscription) {
                await state.subscription.unsubscribe();

                // Remove from backend
                try {
                    await api.notifications.removePushSubscription(state.subscription.endpoint);
                } catch (err) {
                    console.warn("Failed to remove subscription from backend:", err);
                }
            }

            setState(prev => ({
                ...prev,
                isSubscribed: false,
                subscription: null,
                loading: false,
                error: null,
            }));

            return true;
        } catch (err) {
            console.error("Error unsubscribing:", err);
            setState(prev => ({
                ...prev,
                loading: false,
                error: "Failed to unsubscribe",
            }));
            return false;
        }
    }, [state.subscription]);

    return {
        ...state,
        subscribe,
        unsubscribe,
        refresh: checkPushSupport,
    };
}

// Helper to convert VAPID key
function urlBase64ToUint8Array(base64String: string): any {
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
        outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray as any;
}
