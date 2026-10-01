/**
 * Premium Progress Component
 * 
 * Animated progress bars with:
 * - Gradient fills
 * - Percentage labels
 * - Multiple variants (linear, circular, semi-circular)
 * - Animated fill on mount
 * - Customizable colors/thresholds
 */

"use client";

import { useProgressAnimation } from '@/lib/animations';
import { useMemo } from 'react';

interface PremiumProgressProps {
    value: number; // 0-100
    max?: number;
    variant?: 'linear' | 'circular' | 'semi-circular';
    size?: 'small' | 'medium' | 'large';
    showLabel?: boolean;
    label?: string;
    color?: 'primary' | 'success' | 'warning' | 'danger' | 'info';
    thickness?: number;
    className?: string;
}

export function PremiumProgress({
    value,
    max = 100,
    variant = 'linear',
    size = 'medium',
    showLabel = true,
    label,
    color = 'primary',
    thickness,
    className = '',
}: PremiumProgressProps) {
    const percentage = Math.min((value / max) * 100, 100);
    const animatedPercentage = useProgressAnimation(percentage, 1000);

    const colorClasses = {
        primary: 'from-primary-600 to-primary-700',
        success: 'from-emerald-600 to-emerald-700',
        warning: 'from-amber-500 to-amber-600',
        danger: 'from-red-600 to-red-700',
        info: 'from-blue-600 to-blue-700',
    };

    if (variant === 'linear') {
        const heights = {
            small: 'h-2',
            medium: 'h-3',
            large: 'h-4',
        };

        return (
            <div className={className}>
                {(showLabel || label) && (
                    <div className="flex items-center justify-between mb-2">
                        {label && (
                            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{label}</span>
                        )}
                        {showLabel && (
                            <span className="text-sm font-bold text-slate-900 dark:text-white">
                                {Math.round(animatedPercentage)}%
                            </span>
                        )}
                    </div>
                )}
                <div className={`w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden ${heights[size]}`}>
                    <div
                        className={`h-full bg-gradient-to-r ${colorClasses[color]} rounded-full transition-all duration-500 ease-out shadow-inner`}
                        style={{ width: `${animatedPercentage}%` }}
                    />
                </div>
            </div>
        );
    }

    if (variant === 'circular') {
        const sizes = {
            small: { size: 80, strokeWidth: 6 },
            medium: { size: 120, strokeWidth: 8 },
            large: { size: 160, strokeWidth: 10 },
        };

        const { size: svgSize, strokeWidth } = sizes[size];
        const radius = (svgSize - strokeWidth) / 2;
        const circumference = 2 * Math.PI * radius;
        const offset = circumference - (animatedPercentage / 100) * circumference;

        return (
            <div className={`relative inline-flex items-center justify-center ${className}`}>
                <svg width={svgSize} height={svgSize} className="transform -rotate-90">
                    {/* Background circle */}
                    <circle
                        cx={svgSize / 2}
                        cy={svgSize / 2}
                        r={radius}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={strokeWidth}
                        className="text-slate-100 dark:text-slate-800"
                    />
                    {/* Progress circle */}
                    <circle
                        cx={svgSize / 2}
                        cy={svgSize / 2}
                        r={radius}
                        fill="none"
                        stroke="url(#gradient)"
                        strokeWidth={strokeWidth}
                        strokeDasharray={circumference}
                        strokeDashoffset={offset}
                        strokeLinecap="round"
                        className="transition-all duration-1000 ease-out"
                    />
                    <defs>
                        <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" className={`text-${color}-600`} stopColor="currentColor" />
                            <stop offset="100%" className={`text-${color}-700`} stopColor="currentColor" />
                        </linearGradient>
                    </defs>
                </svg>
                {showLabel && (
                    <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-2xl font-bold text-slate-900 dark:text-white">
                            {Math.round(animatedPercentage)}%
                        </span>
                    </div>
                )}
            </div>
        );
    }

    // semi-circular variant
    const sizes = {
        small: { size: 100, strokeWidth: 6 },
        medium: { size: 150, strokeWidth: 8 },
        large: { size: 200, strokeWidth: 10 },
    };

    const { size: svgSize, strokeWidth } = sizes[size];
    const radius = (svgSize - strokeWidth) / 2;
    const circumference = Math.PI * radius; // Half circle
    const offset = circumference - (animatedPercentage / 100) * circumference;

    return (
        <div className={`relative inline-flex flex-col items-center ${className}`}>
            <svg width={svgSize} height={svgSize / 2 + 20} className="transform -rotate-180">
                {/* Background arc */}
                <path
                    d={`M ${strokeWidth / 2} ${svgSize / 2} A ${radius} ${radius} 0 0 1 ${svgSize - strokeWidth / 2} ${svgSize / 2}`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={strokeWidth}
                    className="text-slate-100 dark:text-slate-800"
                    strokeLinecap="round"
                />
                {/* Progress arc */}
                <path
                    d={`M ${strokeWidth / 2} ${svgSize / 2} A ${radius} ${radius} 0 0 1 ${svgSize - strokeWidth / 2} ${svgSize / 2}`}
                    fill="none"
                    stroke="url(#gradient-semi)"
                    strokeWidth={strokeWidth}
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    strokeLinecap="round"
                    className="transition-all duration-1000 ease-out"
                />
                <defs>
                    <linearGradient id="gradient-semi" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" className={`text-${color}-600`} stopColor="currentColor" />
                        <stop offset="100%" className={`text-${color}-700`} stopColor="currentColor" />
                    </linearGradient>
                </defs>
            </svg>
            {showLabel && (
                <div className="mt-2">
                    <span className="text-2xl font-bold text-slate-900 dark:text-white">
                        {Math.round(animatedPercentage)}%
                    </span>
                </div>
            )}
        </div>
    );
}
