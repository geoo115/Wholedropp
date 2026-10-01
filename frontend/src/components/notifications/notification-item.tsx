/**
 * Notification Item Component
 * 
 * Individual notification item with icon, message, and timestamp
 * Supports different notification types (order, message, system)
 */

"use client";

import { ShoppingCart, MessageSquare, AlertCircle, CheckCircle, Info, X } from "lucide-react";

export interface Notification {
    id: number;
    type: "order" | "message" | "system" | "success" | "info";
    title: string;
    message: string;
    timestamp: string;
    read: boolean;
    link?: string;
}

interface NotificationItemProps {
    notification: Notification;
    onRead?: (id: number) => void;
    onDismiss?: (id: number) => void;
}

const iconMap = {
    order: ShoppingCart,
    message: MessageSquare,
    system: AlertCircle,
    success: CheckCircle,
    info: Info,
};

const colorMap = {
    order: "text-blue-600",
    message: "text-emerald-600",
    system: "text-amber-600",
    success: "text-green-600",
    info: "text-slate-600",
};

export function NotificationItem({ notification, onRead, onDismiss }: NotificationItemProps) {
    const Icon = iconMap[notification.type];
    const iconColor = colorMap[notification.type];

    const handleClick = () => {
        if (!notification.read && onRead) {
            onRead(notification.id);
        }
        if (notification.link) {
            window.location.href = notification.link;
        }
    };

    const formatTimestamp = (timestamp: string) => {
        const date = new Date(timestamp);
        const now = new Date();
        const diff = now.getTime() - date.getTime();
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);

        if (minutes < 1) return "Just now";
        if (minutes < 60) return `${minutes}m ago`;
        if (hours < 24) return `${hours}h ago`;
        if (days < 7) return `${days}d ago`;
        return date.toLocaleDateString();
    };

    return (
        <div
            onClick={handleClick}
            className={`group relative p-4 hover:bg-slate-50 transition-colors cursor-pointer border-b border-slate-100 last:border-b-0 ${!notification.read ? "bg-primary-50/30" : ""
                }`}
        >
            <div className="flex items-start gap-3">
                {/* Icon */}
                <div className={`w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0`}>
                    <Icon className={`h-5 w-5 ${iconColor}`} />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1">
                        <h4 className={`text-sm font-semibold ${!notification.read ? "text-slate-900" : "text-slate-700"}`}>
                            {notification.title}
                        </h4>
                        {!notification.read && (
                            <div className="w-2 h-2 bg-primary-600 rounded-full flex-shrink-0 mt-1" />
                        )}
                    </div>
                    <p className="text-sm text-slate-600 line-clamp-2 mb-2">
                        {notification.message}
                    </p>
                    <span className="text-xs text-slate-400">
                        {formatTimestamp(notification.timestamp)}
                    </span>
                </div>

                {/* Dismiss button */}
                {onDismiss && (
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            onDismiss(notification.id);
                        }}
                        className="opacity-0 group-hover:opacity-100 p-1 hover:bg-slate-200 rounded transition-opacity"
                        aria-label="Dismiss notification"
                    >
                        <X className="h-4 w-4 text-slate-400" />
                    </button>
                )}
            </div>
        </div>
    );
}
