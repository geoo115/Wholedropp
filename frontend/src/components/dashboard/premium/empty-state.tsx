/**
 * Premium Empty State Component
 * 
 * Beautiful empty states with:
 * - Illustrated icons or custom graphics
 * - Contextual messaging
 * - Call-to-action buttons
 * - Subtle animations
 */

"use client";

import { LucideIcon } from 'lucide-react';
import { ReactNode } from 'react';
import { Button } from '@/components/ui/button';

interface PremiumEmptyStateProps {
    icon?: LucideIcon;
    title: string;
    description?: string;
    action?: {
        label: string;
        onClick: () => void;
        icon?: LucideIcon;
    };
    secondaryAction?: {
        label: string;
        onClick: () => void;
    };
    children?: ReactNode;
    className?: string;
}

export function PremiumEmptyState({
    icon: Icon,
    title,
    description,
    action,
    secondaryAction,
    children,
    className = '',
}: PremiumEmptyStateProps) {
    return (
        <div
            className={`
        flex flex-col items-center justify-center text-center
        py-12 px-6
        ${className}
      `}
        >
            {/* Icon */}
            {Icon && (
                <div className="mb-6 animate-float">
                    <div className="bg-slate-100 p-6 rounded-2xl inline-block">
                        <Icon className="h-12 w-12 text-slate-400" />
                    </div>
                </div>
            )}

            {/* Title */}
            <h3 className="text-xl font-bold text-slate-900 mb-2">{title}</h3>

            {/* Description */}
            {description && (
                <p className="text-slate-500 max-w-md mb-6">{description}</p>
            )}

            {/* Actions */}
            {(action || secondaryAction) && (
                <div className="flex items-center gap-3">
                    {action && (
                        <Button
                            onClick={action.onClick}
                            className="shadow-lg hover:shadow-xl transition-shadow"
                        >
                            {action.icon && <action.icon className="h-4 w-4 mr-2" />}
                            {action.label}
                        </Button>
                    )}
                    {secondaryAction && (
                        <Button variant="outline" onClick={secondaryAction.onClick}>
                            {secondaryAction.label}
                        </Button>
                    )}
                </div>
            )}

            {/* Custom children */}
            {children && <div className="mt-6">{children}</div>}
        </div>
    );
}
