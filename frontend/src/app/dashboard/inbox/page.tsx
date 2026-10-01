"use client";

import { useState } from "react";
import {
    Bell,
    Check,
    CheckCheck,
    Trash2,
    Package,
    Truck,
    CreditCard,
    MessageSquare,
    Tag,
    Settings,
    Filter,
    Inbox
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useNotifications } from "@/contexts/notification-context";
import { cn } from "@/lib/utils";
import Link from "next/link";

const iconMap: Record<string, React.ElementType> = {
    order: Package,
    delivery: Truck,
    payment: CreditCard,
    message: MessageSquare,
    promotion: Tag,
    system: Bell,
};

const colorMap: Record<string, string> = {
    order: "bg-blue-100 text-blue-600",
    delivery: "bg-amber-100 text-amber-600",
    payment: "bg-emerald-100 text-emerald-600",
    message: "bg-purple-100 text-purple-600",
    promotion: "bg-pink-100 text-pink-600",
    system: "bg-slate-100 text-slate-600",
};

export default function NotificationInboxPage() {
    const {
        notifications,
        unreadCount,
        markAsRead,
        markAllAsRead,
        dismissNotification,
        clearAll,
        isConnected
    } = useNotifications();

    const [filter, setFilter] = useState<"all" | "unread">("all");
    const [typeFilter, setTypeFilter] = useState<string | null>(null);

    const filteredNotifications = notifications.filter((n) => {
        if (filter === "unread" && n.read) return false;
        if (typeFilter && n.type !== typeFilter) return false;
        return true;
    });

    const formatTimestamp = (timestamp: string) => {
        const date = new Date(timestamp);
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 1) return "Just now";
        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffHours < 24) return `${diffHours}h ago`;
        if (diffDays < 7) return `${diffDays}d ago`;
        return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
    };

    const notificationTypes = Array.from(new Set(notifications.map(n => n.type)));

    return (
        <div className="max-w-4xl mx-auto">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Inbox className="h-6 w-6" />
                        Notification Inbox
                        {unreadCount > 0 && (
                            <Badge className="bg-primary-500 text-white ml-2">
                                {unreadCount} new
                            </Badge>
                        )}
                    </h1>
                    <p className="text-slate-500 mt-1">
                        Updates on orders, deliveries, and promotions
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    {isConnected ? (
                        <Badge className="bg-emerald-100 text-emerald-700">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 mr-1.5 animate-pulse" />
                            Live
                        </Badge>
                    ) : (
                        <Badge className="bg-slate-100 text-slate-600">Offline</Badge>
                    )}
                    <Link href="/dashboard/notifications">
                        <Button variant="ghost" size="sm" title="Notification Settings">
                            <Settings className="h-4 w-4" />
                        </Button>
                    </Link>
                </div>
            </div>

            {/* Filters & Actions */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div className="flex items-center gap-2">
                    <Button
                        variant={filter === "all" ? "primary" : "outline"}
                        size="sm"
                        onClick={() => setFilter("all")}
                    >
                        All ({notifications.length})
                    </Button>
                    <Button
                        variant={filter === "unread" ? "primary" : "outline"}
                        size="sm"
                        onClick={() => setFilter("unread")}
                    >
                        Unread ({unreadCount})
                    </Button>

                    {notificationTypes.length > 0 && (
                        <div className="flex items-center gap-1 ml-4">
                            <Filter className="h-4 w-4 text-slate-400" />
                            <select
                                value={typeFilter || ""}
                                onChange={(e) => setTypeFilter(e.target.value || null)}
                                className="text-sm border border-slate-200 rounded-lg px-2 py-1"
                            >
                                <option value="">All Types</option>
                                {notificationTypes.map((type) => (
                                    <option key={type} value={type}>{type.charAt(0).toUpperCase() + type.slice(1)}</option>
                                ))}
                            </select>
                        </div>
                    )}
                </div>

                <div className="flex items-center gap-2">
                    {unreadCount > 0 && (
                        <Button variant="outline" size="sm" onClick={markAllAsRead}>
                            <CheckCheck className="h-4 w-4 mr-1" />
                            Mark all read
                        </Button>
                    )}
                    {notifications.length > 0 && (
                        <Button variant="ghost" size="sm" onClick={clearAll} className="text-red-600 hover:text-red-700">
                            <Trash2 className="h-4 w-4 mr-1" />
                            Clear all
                        </Button>
                    )}
                </div>
            </div>

            {/* Notifications List */}
            {filteredNotifications.length === 0 ? (
                <Card className="text-center py-16">
                    <CardContent>
                        <Bell className="h-12 w-12 mx-auto text-slate-300 mb-4" />
                        <h3 className="text-lg font-semibold text-slate-900 mb-2">
                            {filter === "unread" ? "All caught up!" : "No notifications yet"}
                        </h3>
                        <p className="text-slate-500">
                            {filter === "unread"
                                ? "You've read all your notifications"
                                : "Notifications about orders and deliveries will appear here"}
                        </p>
                    </CardContent>
                </Card>
            ) : (
                <Card className="overflow-hidden">
                    <div className="divide-y divide-slate-100">
                        {filteredNotifications.map((notification) => {
                            const Icon = iconMap[notification.type] || Bell;
                            const colorClass = colorMap[notification.type] || colorMap.system;

                            return (
                                <div
                                    key={notification.id}
                                    className={cn(
                                        "group flex items-start gap-4 p-4 hover:bg-slate-50 transition-colors cursor-pointer",
                                        !notification.read && "bg-primary-50/30"
                                    )}
                                    onClick={() => {
                                        if (!notification.read) markAsRead(notification.id);
                                        if (notification.link) window.location.href = notification.link;
                                    }}
                                >
                                    <div className={cn("w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0", colorClass)}>
                                        <Icon className="h-5 w-5" />
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-1">
                                            <h4 className={cn(
                                                "font-semibold text-sm",
                                                !notification.read ? "text-slate-900" : "text-slate-700"
                                            )}>
                                                {notification.title}
                                            </h4>
                                            {!notification.read && (
                                                <span className="w-2 h-2 rounded-full bg-primary-500" />
                                            )}
                                        </div>
                                        <p className="text-sm text-slate-500 line-clamp-2">
                                            {notification.message}
                                        </p>
                                        <p className="text-xs text-slate-400 mt-1">
                                            {formatTimestamp(notification.timestamp)}
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        {!notification.read && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    markAsRead(notification.id);
                                                }}
                                                className="h-8 w-8 p-0"
                                                title="Mark as read"
                                            >
                                                <Check className="h-4 w-4" />
                                            </Button>
                                        )}
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                dismissNotification(notification.id);
                                            }}
                                            className="h-8 w-8 p-0 text-slate-400 hover:text-red-500"
                                            title="Dismiss"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </Card>
            )}

            {/* Quick Stats */}
            {notifications.length > 0 && (
                <div className="grid grid-cols-3 gap-4 mt-6">
                    <Card className="p-4 text-center">
                        <p className="text-2xl font-bold text-slate-900 dark:text-white">{notifications.length}</p>
                        <p className="text-xs text-slate-500">Total</p>
                    </Card>
                    <Card className="p-4 text-center">
                        <p className="text-2xl font-bold text-primary-600">{unreadCount}</p>
                        <p className="text-xs text-slate-500">Unread</p>
                    </Card>
                    <Card className="p-4 text-center">
                        <p className="text-2xl font-bold text-emerald-600">
                            {notifications.filter(n => n.type === "order").length}
                        </p>
                        <p className="text-xs text-slate-500">Orders</p>
                    </Card>
                </div>
            )}
        </div>
    );
}
