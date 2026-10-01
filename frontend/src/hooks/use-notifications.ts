import { useState, useEffect, useRef, useCallback } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/auth-context";

export interface Notification {
    id: number;
    user_id: number;
    type: string;
    title: string;
    message: string;
    is_read: boolean;
    link?: string;
    created_at: string;
}

export function useNotifications() {
    const { user } = useAuth();
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const wsRef = useRef<WebSocket | null>(null);

    // Fetch initial notifications
    const fetchNotifications = useCallback(async () => {
        if (!user) return;
        try {
            const res = await api.notifications.list();
            if (res.success && res.data) {
                // api.ts returns { data: Notification[] } structure usually
                const list = (res.data as any).data || [];
                setNotifications(list);
                setUnreadCount(list.filter((n: Notification) => !n.is_read).length);
            }
        } catch (err) {
            console.error("Failed to fetch notifications:", err);
        } finally {
            setLoading(false);
        }
    }, [user]);

    // Mark as read
    const markAsRead = async (id: number) => {
        // Optimistic update
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
        setUnreadCount(prev => Math.max(0, prev - 1));

        try {
            await api.notifications.markRead(id);
        } catch (err) {
            console.error("Failed to mark notification as read", err);
            // Revert on error could go here
        }
    };

    const markAllAsRead = async () => {
        setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
        setUnreadCount(0);
        try {
            await api.notifications.markAllRead();
        } catch (err) {
            console.error("Failed to mark all as read", err);
        }
    };

    // WebSocket Connection
    useEffect(() => {
        if (!user) return;

        fetchNotifications();

        // Connect WS
        const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
        const host = window.location.host;
        // Same-origin WebSocket upgrades carry the HttpOnly session cookie.
        const wsUrl = `${protocol}//${host}/api/v1/ws`;
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onmessage = (event) => {
            try {
                const msg = JSON.parse(event.data);
                if (msg.type === "notification") {
                    const newNotif = msg.payload as Notification;
                    setNotifications(prev => [newNotif, ...prev]);
                    setUnreadCount(prev => prev + 1);

                    // Optional: Play sound?
                }
            } catch (err) {
                // Ignore parsing errors
            }
        };

        ws.onerror = (err) => {
            console.error("Notification WS Error:", err);
        };

        return () => {
            if (wsRef.current) {
                wsRef.current.close();
            }
        };
    }, [user, fetchNotifications]);

    return {
        notifications,
        unreadCount,
        loading,
        markAsRead,
        markAllAsRead,
        refresh: fetchNotifications
    };
}
