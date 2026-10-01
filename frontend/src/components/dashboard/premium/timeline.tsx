/**
 * Premium Timeline Component
 * 
 * Activity timeline with:
 * - Vertical timeline with connected nodes
 * - Customizable node icons/colors based on activity type
 * - Timestamps with relative time display
 * - Expandable activity details
 * - Smooth stagger animations on load
 */

"use client";

import { LucideIcon } from 'lucide-react';
import { ReactNode } from 'react';
import { getStaggerDelay } from '@/lib/animations';

interface TimelineItem {
    id: string | number;
    title: string;
    description?: string;
    timestamp: Date | string;
    icon?: LucideIcon;
    iconColor?: string;
    iconBg?: string;
    details?: ReactNode;
}

interface PremiumTimelineProps {
    items: TimelineItem[];
    className?: string;
}

export function PremiumTimeline({ items, className = '' }: PremiumTimelineProps) {
    return (
        <div className={`space-y-6 relative ${className}`}>
            {/* Connecting line */}
            <div className="absolute left-[19px] top-2 bottom-2 w-0.5 bg-slate-200 dark:bg-slate-800" />

            {items.map((item, index) => (
                <TimelineNode key={item.id} item={item} index={index} isLast={index === items.length - 1} />
            ))}
        </div>
    );
}

interface TimelineNodeProps {
    item: TimelineItem;
    index: number;
    isLast: boolean;
}

function TimelineNode({ item, index, isLast }: TimelineNodeProps) {
    const Icon = item.icon;

    const iconColorClass = item.iconColor || 'text-primary-600';
    const iconBgClass = item.iconBg || 'bg-primary-100 border-primary-200 dark:bg-primary-900/20 dark:border-primary-800';

    const formatTimestamp = (timestamp: Date | string) => {
        const date = typeof timestamp === 'string' ? new Date(timestamp) : timestamp;
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffHours < 24) return `${diffHours}h ago`;
        if (diffDays < 7) return `${diffDays}d ago`;

        return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    };

    return (
        <div
            className="relative flex gap-4 animate-enter"
            style={{ animationDelay: getStaggerDelay(index) }}
        >
            {/* Icon Node */}
            <div
                className={`
          relative z-10 w-10 h-10 rounded-full border-2 shadow-sm 
          flex items-center justify-center shrink-0
          ${iconBgClass}
        `}
            >
                {Icon && <Icon className={`h-4 w-4 ${iconColorClass}`} />}
            </div>

            {/* Content */}
            <div className="flex-1 pt-1 pb-2">
                <div className="flex items-start justify-between gap-4 mb-1">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{item.title}</p>
                    <span className="text-xs font-medium text-slate-400 whitespace-nowrap">
                        {formatTimestamp(item.timestamp)}
                    </span>
                </div>

                {item.description && (
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{item.description}</p>
                )}

                {item.details && (
                    <div className="mt-3 p-3 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-100 dark:border-slate-700">
                        {item.details}
                    </div>
                )}
            </div>
        </div>
    );
}
