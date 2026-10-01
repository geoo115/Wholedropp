/**
 * Notification Panel Component
 * 
 * Dropdown panel displaying recent notifications
 * Includes mark all as read, filter tabs, and empty states
 * Connected to real-time WebSocket updates
 */

"use client";

import { useState } from "react";
import { CheckCheck, Settings, Trash2 } from "lucide-react";
import { NotificationItem } from "./notification-item";
import { Button } from "@/components/ui/button";
import { useNotifications } from "@/contexts/notification-context";

interface NotificationPanelProps {
    onClose?: () => void;
}

export function NotificationPanel({ onClose }: NotificationPanelProps) {
    const {
        notifications,
        unreadCount,
        markAsRead,
        markAllAsRead,
        dismissNotification,
        clearAll,
    } = useNotifications();

    const [activeTab, setActiveTab] = useState<"all" | "unread">("all");

    const filteredNotifications = activeTab === "unread"
        ? notifications.filter(n => !n.read)
        : notifications;

    const handleClearAll = () => {
        clearAll();
        if (onClose) onClose();
    };

    return (
        <div className="w-[420px] bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden animate-scale-in">
            {/* Header */}
            <div className="p-4 border-b border-slate-200 bg-slate-50">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-slate-900">
                        Notifications
                        {unreadCount > 0 && (
                            <span className="ml-2 text-sm font-semibold text-primary-600">
                                ({unreadCount} new)
                            </span>
                        )}
                    </h3>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={markAllAsRead}
                            className="p-2 hover:bg-slate-200 rounded-lg transition-colors"
                            title="Mark all as read"
                        >
                            <CheckCheck className="h-4 w-4 text-slate-600" />
                        </button>
                        <button className="p-2 hover:bg-slate-200 rounded-lg transition-colors" title="Settings">
                            <Settings className="h-4 w-4 text-slate-600" />
                        </button>
                    </div>
                </div>

                {/* Tabs */}
                <div className="flex gap-2">
                    <button
                        onClick={() => setActiveTab("all")}
                        className={`flex-1 px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${activeTab === "all"
                                ? "bg-white text-slate-900 shadow-sm"
                                : "text-slate-600 hover:bg-slate-100"
                            }`}
                    >
                        All
                    </button>
                    <button
                        onClick={() => setActiveTab("unread")}
                        className={`flex-1 px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${activeTab === "unread"
                                ? "bg-white text-slate-900 shadow-sm"
                                : "text-slate-600 hover:bg-slate-100"
                            }`}
                    >
                        Unread {unreadCount > 0 && `(${unreadCount})`}
                    </button>
                </div>
            </div>

            {/* Notifications List */}
            <div className="max-h-[500px] overflow-y-auto">
                {filteredNotifications.length > 0 ? (
                    filteredNotifications.map((notification) => (
                        <NotificationItem
                            key={notification.id}
                            notification={notification}
                            onRead={markAsRead}
                            onDismiss={dismissNotification}
                        />
                    ))
                ) : (
                    <div className="p-12 text-center">
                        <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <CheckCheck className="h-8 w-8 text-slate-400" />
                        </div>
                        <h4 className="text-sm font-semibold text-slate-900 mb-1">All Caught Up!</h4>
                        <p className="text-sm text-slate-500">
                            {activeTab === "unread" ? "No unread notifications" : "No notifications yet"}
                        </p>
                    </div>
                )}
            </div>

            {/* Footer */}
            {notifications.length > 0 && (
                <div className="p-3 border-t border-slate-200 bg-slate-50">
                    <Button
                        variant="ghost"
                        size="sm"
                        className="w-full text-sm"
                        leftIcon={<Trash2 className="h-4 w-4" />}
                        onClick={handleClearAll}
                    >
                        Clear All Notifications
                    </Button>
                </div>
            )}
        </div>
    );
}
