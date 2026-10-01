"use client";

import { useEffect, useState } from "react";
import { Bell, Check, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { apiUrl } from "@/lib/api-url";

interface Notification {
    id: number;
    title: string;
    message: string;
    type: string;
    is_read: boolean;
    created_at: string;
}

export default function NotificationsPage() {
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadNotifications();
    }, []);

    const loadNotifications = async () => {
        try {
            const response = await fetch(apiUrl("/api/v1/notifications"), {
                credentials: "include",
            });
            if (response.ok) {
                const data = await response.json();
                setNotifications(data);
            }
        } catch (error) {
            console.error("Failed to load notifications:", error);
        } finally {
            setLoading(false);
        }
    };

    const markAsRead = async (id: number) => {
        try {
            const response = await fetch(apiUrl(`/api/v1/notifications/${id}/read`), {
                method: "PUT",
                credentials: "include",
            });
            if (response.ok) {
                setNotifications(notifications.map(n =>
                    n.id === id ? { ...n, is_read: true } : n
                ));
                toast.success("Marked as read");
            }
        } catch (error) {
            toast.error("Failed to mark as read");
        }
    };

    const markAllAsRead = async () => {
        try {
            const response = await fetch(apiUrl("/api/v1/notifications/read-all"), {
                method: "PUT",
                credentials: "include",
            });
            if (response.ok) {
                setNotifications(notifications.map(n => ({ ...n, is_read: true })));
                toast.success("All marked as read");
            }
        } catch (error) {
            toast.error("Failed to mark all as read");
        }
    };

    const getNotificationIcon = (type: string) => {
        return <Bell className="h-5 w-5 text-emerald-600" />;
    };

    const unreadCount = notifications.filter(n => !n.is_read).length;

    if (loading) {
        return <div className="flex items-center justify-center min-h-[400px]">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
        </div>;
    }

    return (
        <div className="max-w-4xl mx-auto space-y-6 p-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold font-display text-slate-900">Notifications</h1>
                    <p className="text-slate-500 mt-1">
                        {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount > 1 ? 's' : ''}` : 'All caught up!'}
                    </p>
                </div>
                {unreadCount > 0 && (
                    <Button onClick={markAllAsRead} variant="outline" className="flex items-center gap-2">
                        <Check className="h-4 w-4" />
                        Mark all as read
                    </Button>
                )}
            </div>

            <div className="space-y-3">
                {notifications.length > 0 ? (
                    notifications.map((notification) => (
                        <div
                            key={notification.id}
                            className={`bg-white rounded-xl shadow-sm border p-4 transition-all ${notification.is_read ? 'border-slate-200' : 'border-emerald-200 bg-emerald-50/30'
                                }`}
                        >
                            <div className="flex items-start gap-4">
                                <div className="mt-1">
                                    {getNotificationIcon(notification.type)}
                                </div>
                                <div className="flex-1">
                                    <div className="flex items-start justify-between gap-4">
                                        <div>
                                            <h3 className="font-semibold text-slate-900">{notification.title}</h3>
                                            <p className="text-sm text-slate-600 mt-1">{notification.message}</p>
                                            <p className="text-xs text-slate-400 mt-2">
                                                {new Date(notification.created_at).toLocaleString()}
                                            </p>
                                        </div>
                                        {!notification.is_read && (
                                            <Button
                                                onClick={() => markAsRead(notification.id)}
                                                variant="ghost"
                                                size="sm"
                                                className="flex items-center gap-2"
                                            >
                                                <Check className="h-4 w-4" />
                                                Mark read
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center">
                        <Bell className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                        <h3 className="text-lg font-semibold text-slate-900 mb-2">No notifications</h3>
                        <p className="text-slate-500">You're all caught up!</p>
                    </div>
                )}
            </div>
        </div>
    );
}
