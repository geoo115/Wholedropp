/**
 * Premium Data Card Component
 * 
 * A versatile content card with:
 * - Glass card styling with backdrop blur
 * - Built-in loading skeleton states
 * - Optional header with actions
 * - Smooth transitions on hover
 */

"use client";

import { ReactNode } from 'react';
import { LucideIcon } from 'lucide-react';
import { PremiumSkeleton } from './skeleton';

interface PremiumDataCardProps {
    title?: string;
    subtitle?: string;
    icon?: LucideIcon;
    action?: ReactNode;
    children: ReactNode;
    loading?: boolean;
    variant?: 'default' | 'glass' | 'bordered';
    padding?: 'none' | 'small' | 'medium' | 'large';
    hover?: boolean;
    className?: string;
}

export function PremiumDataCard({
    title,
    subtitle,
    icon: Icon,
    action,
    children,
    loading = false,
    variant = 'default',
    padding = 'medium',
    hover = true,
    className = '',
}: PremiumDataCardProps) {
    const variantClasses = {
        default: 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800',
        glass: 'glass-card',
        bordered: 'bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800',
    };

    const paddingClasses = {
        none: '',
        small: 'p-4',
        medium: 'p-6',
        large: 'p-8',
    };

    const hoverClasses = hover
        ? 'hover:-translate-y-0.5 hover:shadow-card-hover hover:border-slate-300 dark:hover:border-slate-700'
        : '';

    if (loading) {
        return (
            <div
                className={`
          ${variantClasses[variant]}
          ${paddingClasses[padding]}
          rounded-2xl
          ${className}
        `}
            >
                <PremiumSkeleton variant="card" />
            </div>
        );
    }

    return (
        <div
            className={`
        ${variantClasses[variant]}
        ${paddingClasses[padding]}
        rounded-2xl
        transition-all duration-300 ease-premium
        ${hoverClasses}
        ${className}
      `}
        >
            {/* Header */}
            {(title || subtitle || Icon || action) && (
                <div className="mb-6">
                    <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3 flex-1">
                            {Icon && (
                                <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-xl text-primary-600 dark:text-primary-400 shrink-0">
                                    <Icon className="h-5 w-5" />
                                </div>
                            )}
                            <div className="flex-1">
                                {title && (
                                    <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-tight">
                                        {title}
                                    </h3>
                                )}
                                {subtitle && (
                                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{subtitle}</p>
                                )}
                            </div>
                        </div>
                        {action && <div className="shrink-0 ml-4">{action}</div>}
                    </div>
                </div>
            )}

            {/* Content */}
            <div>{children}</div>
        </div>
    );
}

/**
 * Premium Data Card Section
 * For dividing content within a data card
 */
interface DataCardSectionProps {
    title?: string;
    children: ReactNode;
    className?: string;
}

export function DataCardSection({
    title,
    children,
    className = '',
}: DataCardSectionProps) {
    return (
        <div className={`border-t border-slate-100 dark:border-slate-800 pt-4 mt-4 first:border-t-0 first:pt-0 first:mt-0 ${className}`}>
            {title && (
                <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-3">
                    {title}
                </h4>
            )}
            {children}
        </div>
    );
}
