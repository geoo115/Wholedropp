/**
 * Notification Bell Component
 * 
 * Global notification bell with unread count badge
 * Displays in header across all dashboards
 * Connected to real-time WebSocket updates
 */

"use client";

import { useState } from "react";
import { Bell } from "lucide-react";
import { NotificationPanel } from "./notification-panel";
import { useNotifications } from "@/contexts/notification-context";

interface NotificationBellProps {
    className?: string;
}

export function NotificationBell({ className = "" }: NotificationBellProps) {
    const [isOpen, setIsOpen] = useState(false);
    const { unreadCount } = useNotifications();

    return (
        <div className="relative">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`relative p-2 rounded-lg hover:bg-slate-100 transition-colors ${className}`}
                aria-label="Notifications"
            >
                <Bell className="h-5 w-5 text-slate-600" />
                {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 h-5 w-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center animate-pulse">
                        {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                )}
            </button>

            {isOpen && (
                <>
                    {/* Backdrop */}
                    <div
                        className="fixed inset-0 z-40"
                        onClick={() => setIsOpen(false)}
                    />

                    {/* Notification Panel */}
                    <div className="absolute right-0 top-full mt-2 z-50">
                        <NotificationPanel onClose={() => setIsOpen(false)} />
                    </div>
                </>
            )}
        </div>
    );
}
