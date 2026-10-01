/**
 * WebSocket Notification Provider
 * 
 * Provides real-time notification updates via WebSocket connection
 * Integrates with existing notification components
 */

"use client";

import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from "react";
import { type Notification } from "@/components/notifications";
import { useAuth } from "@/context/auth-context";
import { toast } from "sonner";

interface NotificationContextType {
    notifications: Notification[];
    unreadCount: number;
    markAsRead: (id: number) => void;
    markAllAsRead: () => void;
    dismissNotification: (id: number) => void;
    clearAll: () => void;
    isConnected: boolean;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

interface NotificationProviderProps {
    children: ReactNode;
    wsUrl?: string;
    userId?: number;
}

export function NotificationProvider({
    children,
    wsUrl = "ws://localhost:8080/api/v1/ws",
    userId: propUserId,
}: NotificationProviderProps) {
    const { user } = useAuth();
    // Use prop userId if provided, otherwise fallback to auth user id
    const userId = propUserId || user?.id;

    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [isConnected, setIsConnected] = useState(false);
    const [ws, setWs] = useState<WebSocket | null>(null);

    // Calculate unread count
    const unreadCount = notifications.filter((n) => !n.read).length;

    // Connect to WebSocket
    useEffect(() => {
        if (!userId) return;

        const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
        const wsUrl = `${protocol}//${window.location.host}/api/v1/ws`;
        const websocket = new WebSocket(wsUrl);

        websocket.onopen = () => {
            console.log("WebSocket connected");
            setIsConnected(true);
            toast.success("Connected to real-time notifications");
        };

        websocket.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);

                if (data.type === "notification") {
                    const newNotification: Notification = {
                        id: data.id,
                        type: data.notificationType,
                        title: data.title,
                        message: data.message,
                        timestamp: data.timestamp || new Date().toISOString(),
                        read: false,
                        link: data.link,
                    };

                    setNotifications((prev) => [newNotification, ...prev]);

                    // Show browser notification if permitted
                    if ("Notification" in window && Notification.permission === "granted") {
                        new window.Notification(newNotification.title, {
                            body: newNotification.message,
                            icon: "/icon-192.png",
                        });
                    }

                    // Show toast
                    toast.info(newNotification.title, {
                        description: newNotification.message,
                    });
                } else if (data.type === "notification_history") {
                    // Bulk load notifications on connect
                    setNotifications(data.notifications || []);
                }
            } catch (error) {
                console.error("Error parsing WebSocket message:", error);
            }
        };

        websocket.onerror = (error) => {
            console.error("WebSocket error:", error);
            setIsConnected(false);
        };

        websocket.onclose = () => {
            console.log("WebSocket disconnected");
            setIsConnected(false);

            // Attempt reconnection after 5 seconds
            setTimeout(() => {
                console.log("Attempting to reconnect...");
                setWs(null);
            }, 5000);
        };

        setWs(websocket);

        return () => {
            websocket.close();
        };
    }, [wsUrl, userId]);

    // Mark notification as read
    const markAsRead = useCallback((id: number) => {
        setNotifications((prev) =>
            prev.map((n) => (n.id === id ? { ...n, read: true } : n))
        );

        // Send to backend
        if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send(
                JSON.stringify({
                    type: "mark_read",
                    notificationId: id,
                })
            );
        }
    }, [ws]);

    // Mark all as read
    const markAllAsRead = useCallback(() => {
        setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));

        // Send to backend
        if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send(
                JSON.stringify({
                    type: "mark_all_read",
                })
            );
        }
    }, [ws]);

    // Dismiss notification
    const dismissNotification = useCallback((id: number) => {
        setNotifications((prev) => prev.filter((n) => n.id !== id));

        // Send to backend
        if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send(
                JSON.stringify({
                    type: "dismiss",
                    notificationId: id,
                })
            );
        }
    }, [ws]);

    // Clear all notifications
    const clearAll = useCallback(() => {
        setNotifications([]);

        // Send to backend
        if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send(
                JSON.stringify({
                    type: "clear_all",
                })
            );
        }
    }, [ws]);

    const value: NotificationContextType = {
        notifications,
        unreadCount,
        markAsRead,
        markAllAsRead,
        dismissNotification,
        clearAll,
        isConnected,
    };

    return (
        <NotificationContext.Provider value={value}>
            {children}
        </NotificationContext.Provider>
    );
}

// Custom hook to use notifications
export function useNotifications() {
    const context = useContext(NotificationContext);
    if (context === undefined) {
        throw new Error("useNotifications must be used within a NotificationProvider");
    }
    return context;
}
